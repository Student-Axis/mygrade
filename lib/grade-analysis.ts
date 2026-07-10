export type NumericInput = number | "";

export type FriendSample = {
  midtermScore: number;
  finalScore: number;
  midtermRank: number;
};

export type GradeScale = "5" | "9";
export type PredictionModel = "rankBayesian" | "scoreBayesian";
export type DifficultyModel = "normalExam" | "easyExam" | "hardExam";

export type GradeInput = {
  subject: string;
  gradeScale: GradeScale;
  predictionModel: PredictionModel;
  difficultyModel: DifficultyModel;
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
  percentile: number;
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
  predictionModel: PredictionModel;
  difficultyModel: DifficultyModel;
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
  bayesianPriorWeight: number;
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
  rankRangeStart: number;
  rankRangeEnd: number;
  rankRangeConfidence: number;
  rankRangeTopPercentStart: number;
  rankRangeTopPercentEnd: number;
  lowerRank: number;
  upperRank: number;
  rankError: number;
  distribution: DistributionPoint[];
  compositeUncertainty: number;
  compositeUncertaintyLower: number;
  compositeUncertaintyUpper: number;
  gradeRows: GradeTargetRow[];
  gradeProbabilities: GradeProbability[];
  likelyGrade: number;
  likelyGradeProbability: number;
  histogramBins: HistogramBin[];
};

type FinalDistributionEstimate = {
  average: number;
  sd: number;
  rankAdjusted: boolean;
  bayesianPriorWeight: number;
};

export const DEFAULT_GRADE_INPUT: GradeInput = {
  subject: "",
  gradeScale: "9",
  predictionModel: "rankBayesian",
  difficultyModel: "normalExam",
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

export const PREDICTION_MODEL_OPTIONS: Array<{
  value: PredictionModel;
  label: string;
  shortLabel: string;
}> = [
  { value: "rankBayesian", label: "점수+등수 고려", shortLabel: "점수+등수 고려" },
  { value: "scoreBayesian", label: "점수만 고려", shortLabel: "점수만 고려" },
];

export const DIFFICULTY_MODEL_OPTIONS: Array<{
  value: DifficultyModel;
  label: string;
  shortLabel: string;
}> = [
  { value: "normalExam", label: "보통 시험", shortLabel: "보통" },
  { value: "easyExam", label: "쉬운 시험", shortLabel: "쉬운시험" },
  { value: "hardExam", label: "어려운 시험", shortLabel: "어려운시험" },
];

export function getPredictionModelLabel(model: PredictionModel) {
  return (
    PREDICTION_MODEL_OPTIONS.find((option) => option.value === model)?.label ??
    PREDICTION_MODEL_OPTIONS[0].label
  );
}

export function normalizePredictionModel(value: unknown): PredictionModel {
  if (value === "rankBayesian" || value === "scoreBayesian") {
    return value;
  }

  return DEFAULT_GRADE_INPUT.predictionModel;
}

export function getDifficultyModelLabel(model: DifficultyModel) {
  return (
    DIFFICULTY_MODEL_OPTIONS.find((option) => option.value === model)?.label ??
    DIFFICULTY_MODEL_OPTIONS[0].label
  );
}

export function normalizeDifficultyModel(value: unknown): DifficultyModel {
  if (value === "easyExam" || value === "hardExam" || value === "normalExam") {
    return value;
  }

  return DEFAULT_GRADE_INPUT.difficultyModel;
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

export function inverseNormalDistribution(
  probability: number,
  average = 0,
  standardDeviation = 1,
) {
  // 표준정규분포 분위수 z를 일반 정규분포 X = mu + z * sigma 로 변환한다.
  // probability는 0~1 사이 누적확률이며, 0.5를 넣으면 평균값이 반환된다.
  if (standardDeviation <= 0 || !Number.isFinite(standardDeviation)) {
    return Number.NaN;
  }

  return average + inverseNormalCdf(probability) * standardDeviation;
}

function normalCdf(value: number, average: number, standardDeviation: number) {
  if (standardDeviation <= 0 || !Number.isFinite(standardDeviation)) return 0;

  const z = (value - average) / Math.max(standardDeviation, 0.1);
  const t = 1 / (1 + 0.2316419 * Math.abs(z));
  const density = Math.exp(-(z ** 2) / 2) / Math.sqrt(2 * Math.PI);
  const probability =
    1 -
    density *
      (0.31938153 * t -
        0.356563782 * t ** 2 +
        1.781477937 * t ** 3 -
        1.821255978 * t ** 4 +
        1.330274429 * t ** 5);

  return z >= 0 ? probability : 1 - probability;
}

function estimateRank(score: number, average: number, sd: number, courseStudentCount: number) {
  const safeTotal = Math.max(Math.round(courseStudentCount), 1);

  if (!Number.isFinite(score)) return safeTotal;

  let low = 1;
  let high = safeTotal;

  while (low < high) {
    const mid = Math.floor((low + high) / 2);
    const cutoffScore = scoreAtRankCutoff(mid, average, sd, safeTotal);

    if (score >= cutoffScore) {
      high = mid;
    } else {
      low = mid + 1;
    }
  }

  return clamp(low, 1, safeTotal);
}

function scoreAtRankCutoff(
  rank: number,
  average: number,
  sd: number,
  courseStudentCount: number,
) {
  const safeTotal = Math.max(Math.round(courseStudentCount), 1);
  const safeSd = Math.max(sd, 0.1);
  const topRatio = clamp(rank / safeTotal, 0.0001, 0.9999);
  const percentileBelow = 1 - topRatio;

  return inverseNormalDistribution(percentileBelow, average, safeSd);
}

function getRankPredictionSamples({
  myCompositeScore,
  compositeAverage,
  compositeSd,
  scoreUncertaintySd,
  downsideScale,
  courseStudentCount,
  observedRankFloor,
}: {
  myCompositeScore: number;
  compositeAverage: number;
  compositeSd: number;
  scoreUncertaintySd: number;
  downsideScale: number;
  courseStudentCount: number;
  observedRankFloor: number;
}) {
  const sampleCount = 401;
  const ranks = Array.from({ length: sampleCount }, (_, index) => {
    const percentile = (index + 0.5) / sampleCount;
    const zScore = inverseNormalCdf(percentile);
    const adjustedZScore = zScore < 0 ? zScore * downsideScale : zScore;
    const sampledScore = myCompositeScore + adjustedZScore * scoreUncertaintySd;

    return Math.max(
      estimateRank(sampledScore, compositeAverage, compositeSd, courseStudentCount),
      observedRankFloor,
    );
  });

  return ranks.sort((a, b) => a - b);
}

function rankSampleQuantile(ranks: number[], probability: number) {
  if (ranks.length === 0) return 1;

  const index = Math.round(clamp(probability, 0, 1) * (ranks.length - 1));

  return ranks[index];
}

function getGradeProbabilities(
  bands: GradeRankBand[],
  rankSamples: number[],
  courseStudentCount: number,
  smoothingWidth: number,
): GradeProbability[] {
  const gradeWeights = new Map<number, number>();

  rankSamples.forEach((rank) => {
    let previousCutoffRank = 0;

    bands.forEach((band) => {
      const lowerBoundaryWeight = getSmoothedRankCutoffWeight(
        rank,
        previousCutoffRank,
        courseStudentCount,
        smoothingWidth,
      );
      const upperBoundaryWeight = getSmoothedRankCutoffWeight(
        rank,
        band.cutoffRank,
        courseStudentCount,
        smoothingWidth,
      );
      const bandWeight = clamp(
        upperBoundaryWeight - lowerBoundaryWeight,
        0,
        1,
      );

      gradeWeights.set(band.grade, (gradeWeights.get(band.grade) ?? 0) + bandWeight);
      previousCutoffRank = band.cutoffRank;
    });
  });

  const totalWeight = Array.from(gradeWeights.values()).reduce(
    (sum, value) => sum + value,
    0,
  );

  return bands.map((band) => ({
    ...band,
    probability:
      totalWeight > 0
        ? ((gradeWeights.get(band.grade) ?? 0) / totalWeight) * 100
        : 0,
  }));
}

function getSmoothedRankCutoffWeight(
  rank: number,
  cutoffRank: number,
  courseStudentCount: number,
  smoothingWidth: number,
) {
  if (cutoffRank <= 0) return 0;
  if (cutoffRank >= courseStudentCount) return 1;

  const exponent = clamp(
    (rank - cutoffRank) / Math.max(smoothingWidth, 0.1),
    -30,
    30,
  );

  return 1 / (1 + Math.exp(exponent));
}

function getMostLikelyGrade(probabilities: GradeProbability[]) {
  return probabilities.reduce((best, row) =>
    row.probability > best.probability ? row : best,
  );
}

function countObservedHigherSamples(samples: FriendSample[], myCompositeScore: number) {
  // 친구 표본은 실제로 관측된 학생들이다.
  // 분위수 모델이 내 등수를 너무 좋게 예측해도, 표본 안에 나보다 합산점수가 높은 학생이 있으면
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

function getOneLineLowScoreVisualWeight(
  samples: FriendSample[],
  bayesianPriorWeight: number,
) {
  if (samples.length === 0) return 0;

  const lowScoreSampleCount = samples.filter(
    (sample) => sample.finalScore >= 15 && sample.finalScore < 35,
  ).length;
  const lowScoreRatio = lowScoreSampleCount / samples.length;

  return clamp(
    0.15 + bayesianPriorWeight * 0.4 + lowScoreRatio * 0.35,
    0.15,
    0.9,
  );
}

function getDownsideRankExpansionScale({
  buckets,
  sampleSize,
  bayesianPriorWeight,
}: {
  buckets: SampleRankBuckets;
  sampleSize: number;
  bayesianPriorWeight: number;
}) {
  if (sampleSize <= 0) return 1.7;

  const topRatio = buckets.top / sampleSize;
  const lowerRatio = buckets.lower / sampleSize;
  const missingLowerPenalty = clamp(0.36 - lowerRatio, 0, 0.36) * 1.1;
  const topHeavyPenalty = Math.max(0, topRatio - 0.45) * 0.75;
  const uncertaintyPenalty = bayesianPriorWeight * 0.45;

  return clamp(
    1.08 + missingLowerPenalty + topHeavyPenalty + uncertaintyPenalty,
    1.12,
    2,
  );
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

  return inverseNormalDistribution(percentileBelow);
}

function getBayesianSampleWeight(samples: FriendSample[], courseStudentCount: number) {
  const buckets = getSampleRankBuckets(samples, courseStudentCount);
  const coveredBucketCount = [buckets.top, buckets.middle, buckets.lower].filter(
    (count) => count > 0,
  ).length;

  return samples.length + Math.max(0, coveredBucketCount - 1) * 0.75;
}

function getModelPriorSampleStrength(model: PredictionModel) {
  if (model === "rankBayesian") return 2.5;
  if (model === "scoreBayesian") return 4.5;

  return 3.5;
}

function getBayesianFinalPrior(
  samples: FriendSample[],
  midtermAverage: number,
  midtermSd: number,
) {
  const priorChangeStrength = 4;
  const averageScoreChange =
    samples.length > 0
      ? mean(samples.map((sample) => sample.finalScore - sample.midtermScore))
      : 0;
  const changeWeight = samples.length / (samples.length + priorChangeStrength);

  return {
    average: clamp(midtermAverage + averageScoreChange * changeWeight, 0, 100),
    sd: clamp(midtermSd, 3, 40),
  };
}

function applyBayesianCurveSmoothing({
  estimate,
  samples,
  courseStudentCount,
  midtermAverage,
  midtermSd,
  model,
}: {
  estimate: Omit<FinalDistributionEstimate, "bayesianPriorWeight">;
  samples: FriendSample[];
  courseStudentCount: number;
  midtermAverage: number;
  midtermSd: number;
  model: PredictionModel;
}): FinalDistributionEstimate {
  const priorSampleStrength = getModelPriorSampleStrength(model);
  const sampleWeight = getBayesianSampleWeight(samples, courseStudentCount);
  const bayesianPriorWeight =
    samples.length === 0
      ? 1
      : priorSampleStrength / (priorSampleStrength + sampleWeight);
  const sampleCurveWeight = 1 - bayesianPriorWeight;
  const prior = getBayesianFinalPrior(samples, midtermAverage, midtermSd);
  const average =
    prior.average * bayesianPriorWeight + estimate.average * sampleCurveWeight;
  const variance =
    bayesianPriorWeight *
      (prior.sd ** 2 + (prior.average - average) ** 2) +
    sampleCurveWeight *
      (estimate.sd ** 2 + (estimate.average - average) ** 2);

  return {
    average: clamp(average, 0, 100),
    sd: clamp(Math.sqrt(variance), 3, 40),
    rankAdjusted: estimate.rankAdjusted,
    bayesianPriorWeight,
  };
}

function applyRankScoreAnchors({
  estimate,
  samples,
  courseStudentCount,
  model,
}: {
  estimate: FinalDistributionEstimate;
  samples: FriendSample[];
  courseStudentCount: number;
  model: PredictionModel;
}): FinalDistributionEstimate {
  if (samples.length === 0 || model === "scoreBayesian") return estimate;

  const sampleWeight = getBayesianSampleWeight(samples, courseStudentCount);
  const modelBoost = model === "rankBayesian" ? 0.18 : 0.1;
  const anchorWeight = clamp(
    0.42 +
      (sampleWeight / (sampleWeight + 4)) * 0.26 +
      (1 - estimate.bayesianPriorWeight) * 0.16 +
      modelBoost,
    0.5,
    0.9,
  );
  const rankZScores = samples.map((sample) =>
    rankToZScore(sample.midtermRank, courseStudentCount),
  );
  const anchoredAverage = mean(
    samples.map(
      (sample) =>
        sample.finalScore -
        rankToZScore(sample.midtermRank, courseStudentCount) * estimate.sd,
    ),
  );
  const average = clamp(
    estimate.average * (1 - anchorWeight) + anchoredAverage * anchorWeight,
    0,
    100,
  );
  const sdFromRankSlope = getRankScoreSlopeSd(rankZScores, samples);
  const sampleResidualSd = Math.sqrt(
    mean(
      samples.map((sample, index) => {
        const predictedScore = average + rankZScores[index] * estimate.sd;

        return (sample.finalScore - predictedScore) ** 2;
      }),
    ),
  );
  const sdAnchor =
    sdFromRankSlope ??
    clamp(estimate.sd + sampleResidualSd * (model === "rankBayesian" ? 0.36 : 0.24), 3, 40);
  const sd = clamp(estimate.sd * (1 - anchorWeight) + sdAnchor * anchorWeight, 3, 40);

  return {
    ...estimate,
    average,
    sd,
    rankAdjusted: true,
  };
}

function getRankScoreSlopeSd(rankZScores: number[], samples: FriendSample[]) {
  if (samples.length < 2) return null;

  const zMean = mean(rankZScores);
  const finalScores = samples.map((sample) => sample.finalScore);
  const finalMean = mean(finalScores);
  const zVariance =
    rankZScores.reduce((sum, zScore) => sum + (zScore - zMean) ** 2, 0) /
    rankZScores.length;

  if (zVariance < 0.0001) return null;

  const covariance =
    rankZScores.reduce(
      (sum, zScore, index) =>
        sum + (zScore - zMean) * (finalScores[index] - finalMean),
      0,
    ) / rankZScores.length;
  const slope = covariance / zVariance;

  return slope > 0.5 ? clamp(slope, 3, 40) : null;
}

function applyPredictionModelCurve(
  estimate: FinalDistributionEstimate,
  difficultyModel: DifficultyModel,
  samples: FriendSample[],
) {
  if (difficultyModel === "easyExam") {
    return {
      ...estimate,
      average: clamp(estimate.average + 2.5, 0, 100),
      sd: clamp(estimate.sd * 0.84, 3, 40),
    };
  }

  if (difficultyModel === "hardExam") {
    const lowScoreRatio =
      samples.length > 0
        ? samples.filter((sample) => sample.finalScore < 40).length / samples.length
        : 0;

    return {
      ...estimate,
      average: clamp(estimate.average - 2.5 - lowScoreRatio * 1.5, 0, 100),
      sd: clamp(estimate.sd * (1.16 + lowScoreRatio * 0.18), 3, 40),
    };
  }

  return estimate;
}

function estimateFinalDistributionFromFriends(
  samples: FriendSample[],
  courseStudentCount: number,
  midtermAverage: number,
  midtermSd: number,
  model: PredictionModel,
  difficultyModel: DifficultyModel,
) {
  const finalScores = samples.map((sample) => sample.finalScore);
  const rawFinalMean = finalScores.length > 0 ? mean(finalScores) : midtermAverage;
  const rawFinalSd =
    finalScores.length >= 2
      ? Math.max(sampleStandardDeviation(finalScores), 3)
      : Math.max(midtermSd, 10);

  if (samples.length < 2) {
    return applyPredictionModelCurve(
      applyRankScoreAnchors({
        estimate: applyBayesianCurveSmoothing({
          estimate: {
            average: clamp(rawFinalMean, 0, 100),
            sd: rawFinalSd,
            rankAdjusted: false,
          },
          samples,
          courseStudentCount,
          midtermAverage,
          midtermSd,
          model,
        }),
        samples,
        courseStudentCount,
        model,
      }),
      difficultyModel,
      samples,
    );
  }

  if (model === "scoreBayesian") {
    return applyPredictionModelCurve(
      applyBayesianCurveSmoothing({
        estimate: {
          average: clamp(rawFinalMean, 0, 100),
          sd: rawFinalSd,
          rankAdjusted: false,
        },
        samples,
        courseStudentCount,
        midtermAverage,
        midtermSd,
        model,
      }),
      difficultyModel,
      samples,
    );
  }

  const rankZScores = samples.map((sample) =>
    rankToZScore(sample.midtermRank, courseStudentCount),
  );
  const zMean = mean(rankZScores);
  const zVariance =
    rankZScores.reduce((sum, zScore) => sum + (zScore - zMean) ** 2, 0) /
    rankZScores.length;

  if (zVariance < 0.0001) {
    return applyPredictionModelCurve(
      applyRankScoreAnchors({
        estimate: applyBayesianCurveSmoothing({
          estimate: {
            average: clamp(rawFinalMean, 0, 100),
            sd: rawFinalSd,
            rankAdjusted: false,
          },
          samples,
          courseStudentCount,
          midtermAverage,
          midtermSd,
          model,
        }),
        samples,
        courseStudentCount,
        model,
      }),
      difficultyModel,
      samples,
    );
  }

  const slopeSd = getRankScoreSlopeSd(rankZScores, samples);

  if (slopeSd === null) {
    return applyPredictionModelCurve(
      applyRankScoreAnchors({
        estimate: applyBayesianCurveSmoothing({
          estimate: {
            average: clamp(rawFinalMean, 0, 100),
            sd: rawFinalSd,
            rankAdjusted: false,
          },
          samples,
          courseStudentCount,
          midtermAverage,
          midtermSd,
          model,
        }),
        samples,
        courseStudentCount,
        model,
      }),
      difficultyModel,
      samples,
    );
  }

  const intercept = mean(
    samples.map(
      (sample, index) => sample.finalScore - rankZScores[index] * slopeSd,
    ),
  );

  return applyPredictionModelCurve(
    applyRankScoreAnchors({
      estimate: applyBayesianCurveSmoothing({
        estimate: {
          average: clamp(intercept, 0, 100),
          sd: slopeSd,
          rankAdjusted: true,
        },
        samples,
        courseStudentCount,
        midtermAverage,
        midtermSd,
        model,
      }),
      samples,
      courseStudentCount,
      model,
    }),
    difficultyModel,
    samples,
  );
}

export function analyzeGradeInput(input: GradeInput): GradeAnalysis {
  const gradeScale = input.gradeScale;
  const predictionModel = normalizePredictionModel(input.predictionModel);
  const difficultyModel = normalizeDifficultyModel(input.difficultyModel);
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
    predictionModel,
    difficultyModel,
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
  // 기말 평균과 표준편차를 역산할 수 있다. 이후 베이지안 사전 곡선과 섞어 작은 표본의 흔들림을 줄인다.
  const estimatedFinalAverage = finalDistribution.average;
  const estimatedFinalSd = finalDistribution.sd;
  const estimatedDifficultyShift = estimatedFinalAverage - midtermAverage;
  const se = standardError(estimatedFinalSd, Math.max(sampleSize, 1));

  // 95% 신뢰구간은 inverse normal의 97.5% 분위수 z로 잡는다.
  // 이 값이 작아질수록 "친구 표본으로 추정한 기말 평균"에 대한 불확실성이 작아진다.
  const confidenceZ95 = inverseNormalCdf(0.975);
  const confidence95Score = confidenceZ95 * se;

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

  // 평균 추정 오차와 베이지안 사전 의존도를 함께 반영해 등수 샘플을 넓힌다.
  // 표본이 적을수록 bayesianPriorWeight가 커지고, 그만큼 등수 범위와 등급 확률도 더 퍼진다.
  const meanScoreUncertaintySd = se / 2;
  const bayesianCurveUncertaintySd =
    finalDistribution.bayesianPriorWeight * estimatedFinalSd * 0.35;
  const rankScoreUncertaintySd = Math.max(
    Math.sqrt(meanScoreUncertaintySd ** 2 + bayesianCurveUncertaintySd ** 2),
    0.35,
  );
  const downsideRankExpansionScale = getDownsideRankExpansionScale({
    buckets: sampleRankBuckets,
    sampleSize,
    bayesianPriorWeight: finalDistribution.bayesianPriorWeight,
  });
  const rankRangeGoodTail = 0.05;
  const rankRangeBadTail = 0.03;
  const rankRangeConfidence = Math.round(
    (1 - rankRangeGoodTail - rankRangeBadTail) * 100,
  );
  const compositeUncertaintyUpper =
    rankScoreUncertaintySd * inverseNormalCdf(1 - rankRangeGoodTail);
  const compositeUncertaintyLower =
    rankScoreUncertaintySd *
    Math.abs(inverseNormalCdf(rankRangeBadTail)) *
    downsideRankExpansionScale;
  const compositeUncertainty = Math.max(
    compositeUncertaintyLower,
    compositeUncertaintyUpper,
  );
  const rankSamples = getRankPredictionSamples({
    myCompositeScore,
    compositeAverage,
    compositeSd,
    scoreUncertaintySd: rankScoreUncertaintySd,
    downsideScale: downsideRankExpansionScale,
    courseStudentCount,
    observedRankFloor,
  });
  const rankRangeStart = rankSampleQuantile(rankSamples, rankRangeGoodTail);
  const rankRangeEnd = rankSampleQuantile(rankSamples, 1 - rankRangeBadTail);
  const rankRangeTopPercentStart = clamp(
    (rankRangeStart / courseStudentCount) * 100,
    0,
    100,
  );
  const rankRangeTopPercentEnd = clamp(
    (rankRangeEnd / courseStudentCount) * 100,
    0,
    100,
  );
  const upperRank = rankRangeStart;
  const lowerRank = rankRangeEnd;
  const rankError = Math.max(1, Math.ceil((rankRangeEnd - rankRangeStart) / 2));

  const confidencePercent = clamp(
    18 + (sampleSize / (sampleSize + 8)) * 82 - confidence95Score * 0.45,
    8,
    96,
  );

  const distribution: DistributionPoint[] = Array.from({ length: 201 }, (_, index) => {
    const score = index / 2;
    const percentile = normalCdf(score, compositeAverage, compositeSd);

    return {
      score: round(clamp(score, 0, 100), 2),
      percentile: round(percentile * 100, 2),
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
    const cutoffCompositeScore = inverseNormalDistribution(
      percentileBelowCutoff,
      conservativeCompositeAverage,
      compositeSd,
    );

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

  const gradeProbabilitySmoothingWidth = clamp(
    Math.max(
      1.25,
      courseStudentCount * 0.012,
      (rankRangeEnd - rankRangeStart) * 0.06,
    ),
    0.75,
    Math.max(1, courseStudentCount * 0.06),
  );
  const gradeProbabilities = getGradeProbabilities(
    gradeBands,
    rankSamples,
    courseStudentCount,
    gradeProbabilitySmoothingWidth,
  );
  const mostLikelyGrade = getMostLikelyGrade(gradeProbabilities);
  const likelyGrade = mostLikelyGrade.grade;
  const likelyGradeProbability = mostLikelyGrade.probability;

  const oneLineLowScoreVisualWeight = getOneLineLowScoreVisualWeight(
    friendSamples,
    finalDistribution.bayesianPriorWeight,
  );

  const histogramBins = Array.from({ length: 10 }, (_, index) => {
    const from = index * 10;
    const to = from + 10;
    const observedCount = sampleScores.filter(
      (score) => score >= from && (index === 9 ? score <= to : score < to),
    ).length;
    const count =
      from === 20
        ? round(observedCount + oneLineLowScoreVisualWeight, 1)
        : observedCount;

    return {
      range: `${from}`,
      count,
    };
  });

  return {
    isReady,
    missingFields,
    gradeScale,
    predictionModel,
    difficultyModel,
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
    bayesianPriorWeight: finalDistribution.bayesianPriorWeight,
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
    rankRangeStart,
    rankRangeEnd,
    rankRangeConfidence,
    rankRangeTopPercentStart,
    rankRangeTopPercentEnd,
    lowerRank,
    upperRank,
    rankError,
    distribution,
    compositeUncertainty,
    compositeUncertaintyLower,
    compositeUncertaintyUpper,
    gradeRows,
    gradeProbabilities,
    likelyGrade,
    likelyGradeProbability,
    histogramBins,
  };
}

export function formatScore(value: number) {
  if (!Number.isFinite(value)) return "-";
  if (value > 100) return "100점 초과";
  if (value <= 0) return "0점으로 충분";

  return `${round(value, 1)}점`;
}
