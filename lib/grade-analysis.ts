export type NumericInput = number | "";

export type FriendSample = {
  midtermScore: number;
  finalScore: number;
  midtermRank: number;
};

export type GradeScale = "5" | "9";

export type GradeInput = {
  subject: string;
  gradeScale: GradeScale;
  courseStudentCount: NumericInput;
  myMidtermScore: NumericInput;
  midtermAverage: NumericInput;
  midtermSd: NumericInput;
  midtermRank: string;
  friendSamples: FriendSample[];
  myFinalScore: NumericInput;
};

export type GradeBoundary = {
  grade: number;
  cumulativeTopPercent: number;
};

export type GradeRankBand = GradeBoundary & {
  fromRank: number;
  cutoffRank: number;
};

export type GradeProbability = GradeRankBand & {
  probability: number;
};

export type DistributionPoint = {
  score: number;
  density: number;
};

export type GradeTargetRow = GradeBoundary & {
  fromRank: number;
  cutoffRank: number;
  cutoffCompositeScore: number;
  requiredFinalScore: number;
  status: "현재 예상 충족" | "추가 필요" | "어려움" | "도달 가능";
};

export type HistogramBin = {
  range: string;
  count: number;
};

export type SampleRankBuckets = {
  top: number;
  middle: number;
  lower: number;
};

export type SampleConsistencyWarning = {
  sampleIndex: number;
  midtermScore: number;
  actualRank: number;
  expectedRank: number;
  rankGap: number;
  message: string;
};

export type GradeAnalysis = {
  isReady: boolean;
  missingFields: string[];
  gradeScale: GradeScale;
  sampleScores: number[];
  sampleSize: number;
  sampleMean: number;
  sampleSd: number;
  sampleRankBuckets: SampleRankBuckets;
  sampleBiasWarning: string | null;
  sampleConsistencyWarnings: SampleConsistencyWarning[];
  averageScoreChange: number;
  estimatedDifficultyShift: number;
  rankAdjusted: boolean;
  standardError: number;
  confidence95Score: number;
  confidencePercent: number;
  compositeAverage: number;
  compositeSd: number;
  myCompositeScore: number;
  zScore: number;
  topPercent: number;
  statisticalRank: number;
  observedHigherCount: number;
  rank: number;
  lowerRank: number;
  upperRank: number;
  rankError: number;
  distribution: DistributionPoint[];
  compositeUncertainty: number;
  gradeRows: GradeTargetRow[];
  gradeProbabilities: GradeProbability[];
  likelyGrade: number;
  histogramBins: HistogramBin[];
};

export const DEFAULT_GRADE_INPUT: GradeInput = {
  subject: "",
  gradeScale: "9",
  courseStudentCount: "",
  myMidtermScore: "",
  midtermAverage: "",
  midtermSd: "",
  midtermRank: "",
  friendSamples: [],
  myFinalScore: "",
};

export const NINE_GRADE_BOUNDARIES: GradeBoundary[] = [
  { grade: 1, cumulativeTopPercent: 4 },
  { grade: 2, cumulativeTopPercent: 11 },
  { grade: 3, cumulativeTopPercent: 23 },
  { grade: 4, cumulativeTopPercent: 40 },
  { grade: 5, cumulativeTopPercent: 60 },
  { grade: 6, cumulativeTopPercent: 77 },
  { grade: 7, cumulativeTopPercent: 89 },
  { grade: 8, cumulativeTopPercent: 96 },
  { grade: 9, cumulativeTopPercent: 100 },
];

export const FIVE_GRADE_BOUNDARIES: GradeBoundary[] = [
  { grade: 1, cumulativeTopPercent: 10 },
  { grade: 2, cumulativeTopPercent: 34 },
  { grade: 3, cumulativeTopPercent: 66 },
  { grade: 4, cumulativeTopPercent: 90 },
  { grade: 5, cumulativeTopPercent: 100 },
];

export function getGradeBoundaries(gradeScale: GradeScale) {
  return gradeScale === "5" ? FIVE_GRADE_BOUNDARIES : NINE_GRADE_BOUNDARIES;
}

function getRoundedGradeBands(
  boundaries: GradeBoundary[],
  courseStudentCount: number,
): GradeRankBand[] {
  let previousCutoffRank = 0;

  return boundaries.map((boundary) => {
    const rawCutoffRank =
      boundary.cumulativeTopPercent === 100
        ? courseStudentCount
        : Math.round((courseStudentCount * boundary.cumulativeTopPercent) / 100);
    const cutoffRank = clamp(rawCutoffRank, previousCutoffRank, courseStudentCount);
    const band = {
      ...boundary,
      fromRank: Math.min(previousCutoffRank + 1, courseStudentCount),
      cutoffRank,
    };

    previousCutoffRank = cutoffRank;

    return band;
  });
}

export function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max);
}

export function round(value: number, digits = 1) {
  const unit = 10 ** digits;

  return Math.round(value * unit) / unit;
}

export function mean(values: number[]) {
  if (values.length === 0) return 0;

  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

export function sampleStandardDeviation(values: number[]) {
  if (values.length < 2) return 0;

  // 표본 표준편차는 모집단 전체가 아니라 "관측된 친구 점수 일부"만 있다는 전제에서 계산한다.
  // 그래서 분모에 n이 아닌 n - 1을 사용한다. 이 베셀 보정은 표본 분산이 작게 잡히는 편향을 줄인다.
  const sampleMean = mean(values);
  const variance =
    values.reduce((sum, value) => sum + (value - sampleMean) ** 2, 0) /
    (values.length - 1);

  return Math.sqrt(variance);
}

export function standardError(sampleSd: number, sampleSize: number) {
  if (sampleSize <= 0) return Number.POSITIVE_INFINITY;

  // 표준오차(SE)는 "표본 평균이 실제 기말 평균에서 얼마나 흔들릴 수 있는가"를 뜻한다.
  // 공식은 sigma / sqrt(n)이므로, 표본 수 n이 늘어날수록 오차가 루트 속도로 줄어든다.
  return sampleSd / Math.sqrt(sampleSize);
}

export function parseScores(raw: string) {
  return raw
    .split(/[\s,]+/g)
    .map((token) => Number(token.trim()))
    .filter((value) => Number.isFinite(value))
    .map((value) => clamp(value, 0, 100));
}

function sanitizeScores(scores: number[]) {
  return scores
    .filter((value) => Number.isFinite(value))
    .map((value) => clamp(value, 0, 100));
}

function sanitizeFriendSamples(samples: FriendSample[], courseStudentCount: number) {
  return samples
    .filter(
      (sample) =>
        Number.isFinite(sample.midtermScore) &&
        Number.isFinite(sample.finalScore) &&
        Number.isFinite(sample.midtermRank),
    )
    .map((sample) => ({
      midtermScore: clamp(sample.midtermScore, 0, 100),
      finalScore: clamp(sample.finalScore, 0, 100),
      midtermRank: Math.round(clamp(sample.midtermRank, 1, courseStudentCount)),
    }));
}

function toNumberOrNull(value: NumericInput) {
  if (value === "") return null;

  return Number.isFinite(value) ? value : null;
}

function fallbackNumber(value: NumericInput, fallback: number) {
  return toNumberOrNull(value) ?? fallback;
}

function erf(value: number) {
  // 정규분포 CDF 계산에 필요한 error function이다.
  // 브라우저 표준 API에는 erf가 없어서 Abramowitz and Stegun 근사식을 직접 구현했다.
  const sign = value < 0 ? -1 : 1;
  const x = Math.abs(value);
  const a1 = 0.254829592;
  const a2 = -0.284496736;
  const a3 = 1.421413741;
  const a4 = -1.453152027;
  const a5 = 1.061405429;
  const p = 0.3275911;
  const t = 1 / (1 + p * x);
  const y =
    1 -
    (((((a5 * t + a4) * t + a3) * t + a2) * t + a1) *
      t *
      Math.exp(-x * x));

  return sign * y;
}

export function normalCdf(z: number) {
  // CDF는 특정 z-score 이하에 전체 학생이 얼마나 누적되어 있는지를 뜻한다.
  // 내 위에 있는 학생 비율은 1 - CDF(z)이므로, 이것을 과목 수강자 수에 곱해 예상 등수를 만든다.
  return 0.5 * (1 + erf(z / Math.SQRT2));
}

export function inverseNormalCdf(probability: number) {
  // 등급 누적 퍼센트에서 필요한 z-score를 역산하기 위한 Peter J. Acklam 근사식이다.
  // 예를 들어 1등급은 상위 4%이므로, 아래쪽 누적확률 96%에 해당하는 z 값을 찾는다.
  if (probability <= 0) return Number.NEGATIVE_INFINITY;
  if (probability >= 1) return Number.POSITIVE_INFINITY;

  const a = [
    -3.969683028665376e1, 2.209460984245205e2, -2.759285104469687e2,
    1.38357751867269e2, -3.066479806614716e1, 2.506628277459239,
  ];
  const b = [
    -5.447609879822406e1, 1.615858368580409e2, -1.556989798598866e2,
    6.680131188771972e1, -1.328068155288572e1,
  ];
  const c = [
    -7.784894002430293e-3, -3.223964580411365e-1, -2.400758277161838,
    -2.549732539343734, 4.374664141464968, 2.938163982698783,
  ];
  const d = [
    7.784695709041462e-3, 3.224671290700398e-1, 2.445134137142996,
    3.754408661907416,
  ];
  const low = 0.02425;
  const high = 1 - low;

  if (probability < low) {
    const q = Math.sqrt(-2 * Math.log(probability));

    return (
      (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q +
        c[5]) /
      ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1)
    );
  }

  if (probability > high) {
    const q = Math.sqrt(-2 * Math.log(1 - probability));

    return -(
      (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q +
        c[5]) /
      ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1)
    );
  }

  const q = probability - 0.5;
  const r = q * q;

  return (
    (((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r +
      a[5]) *
    q /
    (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1)
  );
}

function normalDensity(x: number, average: number, sd: number) {
  const safeSd = Math.max(sd, 0.1);
  const z = (x - average) / safeSd;

  return Math.exp(-0.5 * z * z) / (safeSd * Math.sqrt(2 * Math.PI));
}

function estimateRank(score: number, average: number, sd: number, courseStudentCount: number) {
  const safeTotal = Math.max(courseStudentCount, 1);
  const safeSd = Math.max(sd, 0.1);
  const percentileBelow = normalCdf((score - average) / safeSd);
  const topRatio = clamp(1 - percentileBelow, 0, 1);

  return clamp(Math.ceil(safeTotal * topRatio), 1, safeTotal);
}

function scoreAtRankCutoff(
  rank: number,
  average: number,
  sd: number,
  courseStudentCount: number,
) {
  const topRatio = clamp(rank / courseStudentCount, 0.0001, 0.9999);
  const percentileBelow = 1 - topRatio;

  return average + inverseNormalCdf(percentileBelow) * Math.max(sd, 0.1);
}

function getGradeByRoundedRank(bands: GradeRankBand[], rank: number) {
  return bands.find((band) => rank <= band.cutoffRank)?.grade ?? bands[bands.length - 1].grade;
}

function getGradeProbabilities({
  bands,
  myCompositeScore,
  compositeAverage,
  compositeSd,
  compositeUncertainty,
  courseStudentCount,
  observedRankFloor,
}: {
  bands: GradeRankBand[];
  myCompositeScore: number;
  compositeAverage: number;
  compositeSd: number;
  compositeUncertainty: number;
  courseStudentCount: number;
  observedRankFloor: number;
}): GradeProbability[] {
  const uncertaintySd = Math.max(compositeUncertainty / 1.96, 0.35);

  const rawProbabilities = bands.map((band, index) => {
    const previousCutoffRank = index === 0 ? 0 : bands[index - 1].cutoffRank;

    if (band.cutoffRank < observedRankFloor || band.cutoffRank < band.fromRank) {
      return {
        ...band,
        probability: 0,
      };
    }

    const lowerScore =
      band.cutoffRank >= courseStudentCount
        ? Number.NEGATIVE_INFINITY
        : scoreAtRankCutoff(
            band.cutoffRank,
            compositeAverage,
            compositeSd,
            courseStudentCount,
          );
    const upperScore =
      previousCutoffRank <= 0
        ? Number.POSITIVE_INFINITY
        : scoreAtRankCutoff(
            previousCutoffRank,
            compositeAverage,
            compositeSd,
            courseStudentCount,
          );
    const lowerProbability = Number.isFinite(lowerScore)
      ? normalCdf((lowerScore - myCompositeScore) / uncertaintySd)
      : 0;
    const upperProbability = Number.isFinite(upperScore)
      ? normalCdf((upperScore - myCompositeScore) / uncertaintySd)
      : 1;

    return {
      ...band,
      probability: Math.max(0, upperProbability - lowerProbability),
    };
  });
  const totalProbability = rawProbabilities.reduce(
    (sum, band) => sum + band.probability,
    0,
  );

  if (totalProbability <= 0) {
    const likelyBand =
      rawProbabilities.find(
        (band) =>
          observedRankFloor >= band.fromRank && observedRankFloor <= band.cutoffRank,
      ) ?? rawProbabilities[rawProbabilities.length - 1];

    return rawProbabilities.map((band) => ({
      ...band,
      probability: band.grade === likelyBand.grade ? 100 : 0,
    }));
  }

  return rawProbabilities.map((band) => ({
    ...band,
    probability: (band.probability / totalProbability) * 100,
  }));
}

function countObservedHigherSamples(samples: FriendSample[], myCompositeScore: number) {
  // 친구 표본은 실제로 관측된 학생들이다.
  // 정규분포 모델이 내 등수를 너무 좋게 예측해도, 표본 안에 나보다 합산점수가 높은 학생이 있으면
  // 내 등수는 최소 "그 학생 수 + 1"로 내려가야 한다. 이는 통계 추정보다 강한 관측 하한이다.
  return samples.filter((sample) => {
    const friendCompositeScore = (sample.midtermScore + sample.finalScore) / 2;

    return friendCompositeScore > myCompositeScore;
  }).length;
}

function getSampleRankBuckets(
  samples: FriendSample[],
  courseStudentCount: number,
): SampleRankBuckets {
  return samples.reduce(
    (buckets, sample) => {
      const topPercent = (sample.midtermRank / courseStudentCount) * 100;

      if (topPercent <= 34) {
        buckets.top += 1;
      } else if (topPercent <= 66) {
        buckets.middle += 1;
      } else {
        buckets.lower += 1;
      }

      return buckets;
    },
    { top: 0, middle: 0, lower: 0 },
  );
}

function getSampleBiasWarning(
  buckets: SampleRankBuckets,
  sampleSize: number,
) {
  if (sampleSize < 3) return null;

  const topRatio = buckets.top / sampleSize;
  const middleRatio = buckets.middle / sampleSize;
  const lowerRatio = buckets.lower / sampleSize;

  if (topRatio >= 0.7) {
    return "현재 표본이 상위권에 치우쳐 있어요. 중위권/하위권 친구도 추가하면 평균 추정이 안정됩니다.";
  }

  if (lowerRatio >= 0.7) {
    return "현재 표본이 하위권에 치우쳐 있어요. 상위권/중위권 친구도 추가하면 상위권 컷 추정이 좋아집니다.";
  }

  if (middleRatio >= 0.8) {
    return "현재 표본이 중위권에 몰려 있어요. 상위권과 하위권 표본이 있으면 표준편차 추정이 좋아집니다.";
  }

  return null;
}

function getSampleConsistencyWarnings(
  samples: FriendSample[],
  midtermAverage: number,
  midtermSd: number,
  courseStudentCount: number,
  canCheckConsistency: boolean,
) {
  if (!canCheckConsistency) return [];

  const minimumRankGap = Math.max(15, Math.round(courseStudentCount * 0.12));

  return samples
    .map((sample, index) => {
      const expectedRank = estimateRank(
        sample.midtermScore,
        midtermAverage,
        midtermSd,
        courseStudentCount,
      );
      const rankGap = Math.abs(expectedRank - sample.midtermRank);
      const percentileGap = rankGap / courseStudentCount;

      if (rankGap < minimumRankGap || percentileGap < 0.18) return null;

      return {
        sampleIndex: index,
        midtermScore: sample.midtermScore,
        actualRank: sample.midtermRank,
        expectedRank,
        rankGap,
        message:
          expectedRank < sample.midtermRank
            ? "중간 점수에 비해 등수가 낮게 입력됐을 수 있어요."
            : "중간 점수에 비해 등수가 높게 입력됐을 수 있어요.",
      };
    })
    .filter((warning): warning is SampleConsistencyWarning => warning !== null);
}

function rankToZScore(rank: number, courseStudentCount: number) {
  // 1등은 최상위 꼬리, 마지막 등수는 최하위 꼬리에 위치한다.
  // rank - 0.5를 쓰면 1등과 꼴등이 무한대 z-score로 튀는 일을 막을 수 있다.
  const topRatio = clamp((rank - 0.5) / courseStudentCount, 0.0001, 0.9999);
  const percentileBelow = 1 - topRatio;

  return inverseNormalCdf(percentileBelow);
}

function estimateFinalDistributionFromFriends(
  samples: FriendSample[],
  courseStudentCount: number,
  midtermAverage: number,
  midtermSd: number,
) {
  const finalScores = samples.map((sample) => sample.finalScore);
  const rawFinalMean = finalScores.length > 0 ? mean(finalScores) : midtermAverage;
  const rawFinalSd =
    finalScores.length >= 2
      ? Math.max(sampleStandardDeviation(finalScores), 3)
      : Math.max(midtermSd, 10);

  if (samples.length < 2) {
    return {
      average: clamp(rawFinalMean, 0, 100),
      sd: rawFinalSd,
      rankAdjusted: false,
    };
  }

  const rankZScores = samples.map((sample) =>
    rankToZScore(sample.midtermRank, courseStudentCount),
  );
  const zMean = mean(rankZScores);
  const finalMean = mean(finalScores);
  const zVariance =
    rankZScores.reduce((sum, zScore) => sum + (zScore - zMean) ** 2, 0) /
    rankZScores.length;

  if (zVariance < 0.0001) {
    return {
      average: clamp(rawFinalMean, 0, 100),
      sd: rawFinalSd,
      rankAdjusted: false,
    };
  }

  const covariance =
    rankZScores.reduce(
      (sum, zScore, index) =>
        sum + (zScore - zMean) * (finalScores[index] - finalMean),
      0,
    ) / rankZScores.length;
  const slope = covariance / zVariance;
  const intercept = finalMean - slope * zMean;

  // 중간 등수가 높을수록 기말 점수도 높은 방향이어야 랭크 보정 모델이 의미 있다.
  // 표본이 너무 noisy해서 기울기가 음수면 단순 표본 평균/표준편차로 되돌린다.
  if (slope <= 0.5) {
    return {
      average: clamp(rawFinalMean, 0, 100),
      sd: rawFinalSd,
      rankAdjusted: false,
    };
  }

  return {
    average: clamp(intercept, 0, 100),
    sd: clamp(slope, 3, 40),
    rankAdjusted: true,
  };
}

export function analyzeGradeInput(input: GradeInput): GradeAnalysis {
  const gradeScale = input.gradeScale;
  const gradeBoundaries = getGradeBoundaries(gradeScale);
  const courseStudentCount = Math.max(fallbackNumber(input.courseStudentCount, 1), 1);
  const gradeBands = getRoundedGradeBands(gradeBoundaries, courseStudentCount);
  const friendSamples = sanitizeFriendSamples(input.friendSamples, courseStudentCount);
  const sampleScores = sanitizeScores(friendSamples.map((sample) => sample.finalScore));
  const sampleSize = friendSamples.length;
  const missingFields = [
    input.subject.trim() ? "" : "과목",
    toNumberOrNull(input.courseStudentCount) === null ? "수강자 수" : "",
    toNumberOrNull(input.myMidtermScore) === null ? "내 중간 점수" : "",
    toNumberOrNull(input.midtermAverage) === null ? "중간 평균" : "",
    toNumberOrNull(input.midtermSd) === null ? "중간 표준편차" : "",
    sampleSize === 0 ? "친구 추적 표본" : "",
    toNumberOrNull(input.myFinalScore) === null ? "내 예상 기말" : "",
  ].filter(Boolean);
  const isReady = missingFields.length === 0;
  const myMidtermScore = fallbackNumber(input.myMidtermScore, 0);
  const midtermAverage = fallbackNumber(input.midtermAverage, 0);
  const midtermSd = fallbackNumber(input.midtermSd, 10);
  const myFinalScore = fallbackNumber(input.myFinalScore, 0);
  const canCheckConsistency =
    toNumberOrNull(input.courseStudentCount) !== null &&
    toNumberOrNull(input.midtermAverage) !== null &&
    toNumberOrNull(input.midtermSd) !== null;
  const sampleRankBuckets = getSampleRankBuckets(friendSamples, courseStudentCount);
  const sampleBiasWarning = getSampleBiasWarning(sampleRankBuckets, sampleSize);
  const sampleConsistencyWarnings = getSampleConsistencyWarnings(
    friendSamples,
    midtermAverage,
    midtermSd,
    courseStudentCount,
    canCheckConsistency,
  );
  const finalDistribution = estimateFinalDistributionFromFriends(
    friendSamples,
    courseStudentCount,
    midtermAverage,
    midtermSd,
  );
  const averageScoreChange =
    sampleSize > 0
      ? mean(
          friendSamples.map(
            (sample) => sample.finalScore - sample.midtermScore,
          ),
        )
      : 0;

  // 친구의 중간 등수를 z-score로 바꾼 뒤 기말 점수와 회귀시키면,
  // 표본이 상위권 친구에게 몰려 있어도 "그 친구들이 원래 어느 위치였는지"를 기준으로
  // 기말 평균과 표준편차를 역산할 수 있다. 랭크 보정이 불안정하면 단순 표본 추정으로 후퇴한다.
  const estimatedFinalAverage = finalDistribution.average;
  const estimatedFinalSd = finalDistribution.sd;
  const estimatedDifficultyShift = estimatedFinalAverage - midtermAverage;
  const se = standardError(estimatedFinalSd, Math.max(sampleSize, 1));

  // 95% 신뢰구간은 정규근사에서 평균 ± 1.96 * SE로 잡는다.
  // 이 값이 작아질수록 "친구 표본으로 추정한 기말 평균"에 대한 불확실성이 작아진다.
  const confidence95Score = 1.96 * se;

  // 중간과 기말 반영비가 같다고 단순 가정한다.
  // 합산 평균은 두 평균의 산술평균이고, 독립 시험이라 보면
  // Var((M + F) / 2) = (Var(M) + Var(F)) / 4 이므로 표준편차는 아래처럼 결합된다.
  const compositeAverage = (midtermAverage + estimatedFinalAverage) / 2;
  const compositeSd = Math.sqrt(midtermSd ** 2 + estimatedFinalSd ** 2) / 2;
  const myCompositeScore = (myMidtermScore + myFinalScore) / 2;
  const zScore =
    (myCompositeScore - compositeAverage) / Math.max(compositeSd, 0.1);
  const statisticalRank = estimateRank(
    myCompositeScore,
    compositeAverage,
    compositeSd,
    courseStudentCount,
  );
  const observedHigherCount = countObservedHigherSamples(
    friendSamples,
    myCompositeScore,
  );
  const observedRankFloor = clamp(observedHigherCount + 1, 1, courseStudentCount);
  const rank = Math.max(statisticalRank, observedRankFloor);
  const topPercent = clamp((rank / courseStudentCount) * 100, 0, 100);

  // 기말 평균 추정치의 95% 오차 절반을 합산 점수 공간으로 옮겨서 내 위치 주변의 오차 폭을 만든다.
  // 표본 수가 많아지면 SE가 줄고, 아래 ReferenceArea로 표현되는 밴드도 자연스럽게 좁아진다.
  const compositeUncertainty = confidence95Score / 2;
  const lowerRank = estimateRank(
    myCompositeScore - compositeUncertainty,
    compositeAverage,
    compositeSd,
    courseStudentCount,
  );
  const upperRank = estimateRank(
    myCompositeScore + compositeUncertainty,
    compositeAverage,
    compositeSd,
    courseStudentCount,
  );
  const rankError = Math.max(1, Math.ceil(Math.abs(lowerRank - upperRank) / 2));

  const confidencePercent = clamp(
    18 + (sampleSize / (sampleSize + 8)) * 82 - confidence95Score * 0.45,
    8,
    96,
  );

  const minScore = Math.max(0, Math.floor(compositeAverage - compositeSd * 3.4));
  const maxScore = Math.min(100, Math.ceil(compositeAverage + compositeSd * 3.4));
  const distribution: DistributionPoint[] = Array.from({ length: 120 }, (_, index) => {
    const score = minScore + ((maxScore - minScore) / 119) * index;

    return {
      score: round(score, 2),
      density: normalDensity(score, compositeAverage, compositeSd),
    };
  });

  // 등급 목표점수는 보수적으로 계산한다.
  // "실제 기말 평균이 현재 표본 평균보다 95% 신뢰구간만큼 높게 나올 수도 있다"고 보고,
  // 그 어려운 조건에서도 해당 등급 안에 들어가기 위한 내 기말 점수를 역산한다.
  const conservativeCompositeAverage =
    (midtermAverage + clamp(estimatedFinalAverage + confidence95Score, 0, 100)) / 2;

  const gradeRows = gradeBands.map((boundary) => {
    if (boundary.cumulativeTopPercent === 100) {
      return {
        ...boundary,
        cutoffCompositeScore: 0,
        requiredFinalScore: 0,
        status: "도달 가능" as const,
      };
    }

    const percentileBelowCutoff = 1 - boundary.cumulativeTopPercent / 100;
    const cutoffZ = inverseNormalCdf(percentileBelowCutoff);
    const cutoffCompositeScore = conservativeCompositeAverage + cutoffZ * compositeSd;

    // 합산점수 = (내 중간 + 내 기말) / 2 이므로
    // 필요한 기말 = 2 * 목표 합산점수 - 내 중간점수 로 직접 역산할 수 있다.
    const requiredFinalScore = 2 * cutoffCompositeScore - myMidtermScore;

    return {
      ...boundary,
      cutoffCompositeScore,
      requiredFinalScore,
      status:
        requiredFinalScore > 100
          ? ("어려움" as const)
          : requiredFinalScore <= myFinalScore
            ? ("현재 예상 충족" as const)
            : ("추가 필요" as const),
    };
  });

  const gradeProbabilities = getGradeProbabilities({
    bands: gradeBands,
    myCompositeScore,
    compositeAverage,
    compositeSd,
    compositeUncertainty,
    courseStudentCount,
    observedRankFloor,
  });
  const likelyGrade = getGradeByRoundedRank(gradeBands, rank);

  const histogramBins = Array.from({ length: 10 }, (_, index) => {
    const from = index * 10;
    const to = from + 10;
    const count = sampleScores.filter(
      (score) => score >= from && (index === 9 ? score <= to : score < to),
    ).length;

    return {
      range: `${from}`,
      count,
    };
  });

  return {
    isReady,
    missingFields,
    gradeScale,
    sampleScores,
    sampleSize,
    sampleMean: estimatedFinalAverage,
    sampleSd: estimatedFinalSd,
    sampleRankBuckets,
    sampleBiasWarning,
    sampleConsistencyWarnings,
    averageScoreChange,
    estimatedDifficultyShift,
    rankAdjusted: finalDistribution.rankAdjusted,
    standardError: se,
    confidence95Score,
    confidencePercent,
    compositeAverage,
    compositeSd,
    myCompositeScore,
    zScore,
    topPercent,
    statisticalRank,
    observedHigherCount,
    rank,
    lowerRank,
    upperRank,
    rankError,
    distribution,
    compositeUncertainty,
    gradeRows,
    gradeProbabilities,
    likelyGrade,
    histogramBins,
  };
}

export function formatScore(value: number) {
  if (!Number.isFinite(value)) return "-";
  if (value > 100) return "100점 초과";
  if (value <= 0) return "0점으로 충분";

  return `${round(value, 1)}점`;
}
