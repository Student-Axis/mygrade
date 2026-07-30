export type NumericInput = number | "";

export type FriendSample = {
  midtermScore: number;
  finalScore: number;
  midtermRank?: number;
  predictionTarget?: PredictionTarget;
};

export type GradeScale = "5";
export type PredictionModel = "normal" | "inverseNormal" | "hybrid";
export type PredictionTarget = "midterm" | "final" | "semester";

export type GradeInput = {
  subject: string;
  gradeScale: GradeScale;
  predictionTarget: PredictionTarget;
  predictionModel: PredictionModel;
  courseStudentCount: NumericInput;
  myMidtermScore: NumericInput;
  midtermAverage: NumericInput;
  midtermSd: NumericInput;
  friendSamples: FriendSample[];
  myFinalScore: NumericInput;
};

export type GradeBoundary = {
  grade: number;
  ratioPercent: number;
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
  status: "충족" | "어려움" | "불가능";
};

export type HistogramBin = {
  range: string;
  count: number;
};

export type GradeAnalysis = {
  isReady: boolean;
  missingFields: string[];
  gradeScale: GradeScale;
  predictionTarget: PredictionTarget;
  predictionModel: PredictionModel;
  sampleScores: number[];
  sampleSize: number;
  sampleMean: number;
  sampleSd: number;
  averageScoreChange: number;
  estimatedDifficultyShift: number;
  rankAdjusted: boolean;
  bayesianPriorWeight: number;
  standardError: number;
  confidence95Score: number;
  confidencePercent: number;
  compositeAverage: number;
  cumulative50Cutoff: number;
  estimatedFinalAverageFromCumulative50Cutoff: number | null;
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
  cutoffScoreError: number;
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

type PercentileAnchor = {
  score: number;
  percentile: number;
  weight: number;
};

export const DEFAULT_GRADE_INPUT: GradeInput = {
  subject: "",
  gradeScale: "5",
  predictionTarget: "semester",
  predictionModel: "inverseNormal",
  courseStudentCount: "",
  myMidtermScore: "",
  midtermAverage: "",
  midtermSd: "",
  friendSamples: [],
  myFinalScore: "",
};

// 5등급제 배정 비율은 가운데 등급이 가장 넓은 이산 정규분포 형태다.
// 컷을 직접 고정하지 않고 비율에서 누적 컷을 계산해 모든 등급 계산이 같은 기준을 쓴다.
export const FIVE_GRADE_RATIOS = [10, 24, 32, 24, 10] as const;

export const FIVE_GRADE_BOUNDARIES: GradeBoundary[] = FIVE_GRADE_RATIOS.map(
  (ratioPercent, index) => ({
    grade: index + 1,
    ratioPercent,
    cumulativeTopPercent: FIVE_GRADE_RATIOS.slice(0, index + 1).reduce(
      (sum, ratio) => sum + ratio,
      0,
    ),
  }),
);

export function getGradeBoundaries(gradeScale: GradeScale) {
  void gradeScale;

  return FIVE_GRADE_BOUNDARIES;
}

export const PREDICTION_MODEL_OPTIONS: Array<{
  value: PredictionModel;
  label: string;
  shortLabel: string;
  description: string;
}> = [
  {
    value: "normal",
    label: "표준 모델",
    shortLabel: "표준",
    description: "정규분포 · 평균과 표준편차 사용",
  },
  {
    value: "inverseNormal",
    label: "쌍봉형 모델",
    shortLabel: "쌍봉형",
    description: "쌍봉형 분포 · 평균과 표준편차 없이 계산",
  },
  {
    value: "hybrid",
    label: "표준+쌍봉형 모델",
    shortLabel: "혼합",
    description: "정규분포 + 쌍봉형 분포 결합",
  },
];

export function getPredictionModelLabel(model: PredictionModel) {
  return (
    PREDICTION_MODEL_OPTIONS.find((option) => option.value === model)?.label ??
    PREDICTION_MODEL_OPTIONS[0].label
  );
}

export function normalizePredictionModel(value: unknown): PredictionModel {
  if (value === "normal" || value === "inverseNormal" || value === "hybrid") {
    return value;
  }

  // 기존 저장값과 공유 링크는 새 모델로 안전하게 옮긴다.
  if (value === "scoreBayesian") return "normal";
  if (value === "rankBayesian") return "hybrid";

  return DEFAULT_GRADE_INPUT.predictionModel;
}

export function normalizePredictionTarget(value: unknown): PredictionTarget {
  if (value === "midterm" || value === "final" || value === "semester") {
    return value;
  }

  return DEFAULT_GRADE_INPUT.predictionTarget;
}

export function getPredictionTargetLabel(target: PredictionTarget) {
  if (target === "midterm") return "중간고사";
  if (target === "final") return "기말고사";

  return "학기말";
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

/**
 * 짝지어진 중간·기말 표본의 피어슨 상관계수다.
 *
 * 합산 점수 S=(M+F)/2의 분산은 두 시험이 독립일 때만
 * Var(S)=(Var(M)+Var(F))/4가 된다. 같은 학생의 두 시험 점수는 보통 양의
 * 상관을 가지므로, 표본이 3개 이상일 때 관측 상관을 0쪽으로 수축해 사용한다.
 * 표본이 적을수록 상관계수 자체의 오차가 크기 때문에 수축을 적용한다.
 */
function estimateShrunkScoreCorrelation(samples: FriendSample[]) {
  if (samples.length < 3) return 0;

  const midtermScores = samples.map((sample) => sample.midtermScore);
  const finalScores = samples.map((sample) => sample.finalScore);
  const midtermMean = mean(midtermScores);
  const finalMean = mean(finalScores);
  const covariance =
    samples.reduce(
      (sum, sample) =>
        sum +
        (sample.midtermScore - midtermMean) *
          (sample.finalScore - finalMean),
      0,
    ) /
    (samples.length - 1);
  const midtermSampleSd = sampleStandardDeviation(midtermScores);
  const finalSampleSd = sampleStandardDeviation(finalScores);

  if (midtermSampleSd === 0 || finalSampleSd === 0) return 0;

  const rawCorrelation = clamp(
    covariance / (midtermSampleSd * finalSampleSd),
    -1,
    1,
  );
  // n/(n+6)은 작은 표본의 ±1 상관계수가 합산 분산을 과도하게 흔드는 것을 막는다.
  const shrinkage = samples.length / (samples.length + 6);

  return rawCorrelation * shrinkage;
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

function sanitizeFriendSamples(
  samples: FriendSample[],
  predictionTarget: PredictionTarget,
) {
  return samples
    .filter(
      (sample) =>
        Number.isFinite(sample.midtermScore) &&
        Number.isFinite(sample.finalScore) &&
        (!sample.predictionTarget ||
          sample.predictionTarget === "semester" ||
          sample.predictionTarget === predictionTarget),
    )
    .map((sample) => ({
      midtermScore: clamp(sample.midtermScore, 0, 100),
      finalScore: clamp(sample.finalScore, 0, 100),
      predictionTarget: sample.predictionTarget,
    }));
}

function normalizePercentileAnchors(anchors: PercentileAnchor[]) {
  const groupedAnchors = new Map<
    number,
    { score: number; weightedPercentileSum: number; weightSum: number }
  >();

  anchors
    .filter(
      (anchor) =>
        Number.isFinite(anchor.score) &&
        Number.isFinite(anchor.percentile) &&
        Number.isFinite(anchor.weight) &&
        anchor.weight > 0,
    )
    .forEach((anchor) => {
      const score = round(clamp(anchor.score, 0, 100), 2);
      const percentile = clamp(anchor.percentile, 0, 100);
      const previous = groupedAnchors.get(score);

      if (previous) {
        previous.weightedPercentileSum += percentile * anchor.weight;
        previous.weightSum += anchor.weight;
      } else {
        groupedAnchors.set(score, {
          score,
          weightedPercentileSum: percentile * anchor.weight,
          weightSum: anchor.weight,
        });
      }
    });

  const normalized = Array.from(groupedAnchors.values())
    .map((anchor) => ({
      score: anchor.score,
      percentile: anchor.weightedPercentileSum / anchor.weightSum,
      weight: anchor.weightSum,
    }))
    .sort((a, b) => a.score - b.score);

  const hasLowEndpoint = normalized.some((anchor) => anchor.score === 0);
  const hasHighEndpoint = normalized.some((anchor) => anchor.score === 100);

  if (!hasLowEndpoint) {
    normalized.unshift({ score: 0, percentile: 0, weight: 0.35 });
  }

  if (!hasHighEndpoint) {
    normalized.push({ score: 100, percentile: 100, weight: 0.35 });
  }

  let runningPercentile = 0;

  return normalized.map((anchor, index) => {
    const endpointPercentile =
      anchor.score === 0 && index === 0
        ? 0
        : anchor.score === 100 && index === normalized.length - 1
          ? 100
          : anchor.percentile;

    runningPercentile = Math.max(runningPercentile, endpointPercentile);

    return {
      ...anchor,
      percentile: clamp(runningPercentile, 0, 100),
    };
  });
}

function getEmpiricalSamplePercentile(score: number, sortedScores: number[]) {
  if (sortedScores.length === 0) return 50;

  const lowerCount = sortedScores.filter((sampleScore) => sampleScore < score).length;
  const equalCount = sortedScores.filter((sampleScore) => sampleScore === score).length;
  const centeredPosition = lowerCount + Math.max(equalCount, 1) / 2;

  return clamp((centeredPosition / sortedScores.length) * 100, 0, 100);
}


function bimodalDensity(score: number, center: number, spread: number) {
  const safeCenter = clamp(center, 35, 65);
  const centerOffset = clamp((safeCenter - 50) * 0.25, -5, 5);
  const leftPeak = 20 + centerOffset;
  const rightPeak = 70 + centerOffset;
  const peakWidth = clamp(spread * 0.85 + 4, 9, 16);
  const leftDensity = Math.exp(-((score - leftPeak) ** 2) / (2 * peakWidth ** 2));
  const rightDensity = Math.exp(-((score - rightPeak) ** 2) / (2 * peakWidth ** 2));

  // 쌍봉형 모델은 [0, 100] 구간에서 두 개의 가우스 봉우리와 작은 균등 바닥값을
  // 더한 쌍봉형 혼합 사전분포다. 양 끝으로 단조 증가하는 U자형보다 100점 부근
  // 확률질량을 과장하지 않으며, 이후 친구 표본 앵커로 보정된다.
  return 0.08 + leftDensity * 0.88 + rightDensity;
}

function getBimodalPriorAnchors(center: number, spread: number) {
  const step = 1;
  const points = Array.from({ length: Math.floor(100 / step) + 1 }, (_, index) => {
    const score = index * step;

    return {
      score,
      density: bimodalDensity(score, center, spread),
      cumulative: 0,
    };
  });

  let cumulative = 0;

  // 사다리꼴 적분으로 비정규 밀도 f(x)를 누적분포 F(x)=∫f/∫f 로 바꾼다.
  // 점수는 0~100의 유한 구간이므로 이 구간 안에서 다시 정규화한다.
  for (let index = 1; index < points.length; index += 1) {
    const previous = points[index - 1];
    const current = points[index];

    cumulative += ((previous.density + current.density) / 2) * (current.score - previous.score);
    current.cumulative = cumulative;
  }

  const total = Math.max(cumulative, 0.0001);

  return points.map((point) => ({
    score: point.score,
    percentile: (point.cumulative / total) * 100,
    weight: point.score === 0 || point.score === 100 ? 0.8 : 1.25,
  }));
}

function erf(value: number) {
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

/**
 * 표준정규분포의 역 CDF Φ⁻¹(p) 근사(Acklam rational approximation)다.
 * 등수 범위를 만들 때 균등한 점수 간격이 아니라 확률질량이 동일한 분위수를
 * 사용하기 위해 필요하다. 중앙부와 양 꼬리를 나눈 유리함수 근사이며, UI 정밀도보다
 * 훨씬 작은 오차를 가진다.
 */
function inverseStandardNormal(probability: number) {
  const p = clamp(probability, 1e-12, 1 - 1e-12);
  const lowerTail = 0.02425;
  const upperTail = 1 - lowerTail;
  const a = [
    -39.6968302866538,
    220.946098424521,
    -275.928510446969,
    138.357751867269,
    -30.6647980661472,
    2.50662827745924,
  ];
  const b = [
    -54.4760987982241,
    161.585836858041,
    -155.698979859887,
    66.8013118877197,
    -13.2806815528857,
  ];
  const c = [
    -0.00778489400243029,
    -0.322396458041136,
    -2.40075827716184,
    -2.54973253934373,
    4.37466414146497,
    2.93816398269878,
  ];
  const d = [
    0.00778469570904146,
    0.32246712907004,
    2.445134137143,
    3.75440866190742,
  ];

  if (p < lowerTail) {
    const q = Math.sqrt(-2 * Math.log(p));

    return (
      (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) /
      ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1)
    );
  }

  if (p > upperTail) {
    const q = Math.sqrt(-2 * Math.log(1 - p));

    return -(
      (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) /
      ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1)
    );
  }

  const q = p - 0.5;
  const r = q * q;

  return (
    (((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q /
    (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1)
  );
}

function getNormalPercentileAnchors(average: number, sd: number) {
  const safeAverage = clamp(average, 0, 100);
  // 입력 UI가 허용하는 최소 표준편차(1점)를 그대로 보존한다. 임의로 3점 이상으로
  // 올리면 실제로 좁은 분포의 백분위와 목표 점수를 체계적으로 왜곡하게 된다.
  const safeSd = clamp(sd, 1, 40);
  const normalCdf = (score: number) =>
    0.5 * (1 + erf((score - safeAverage) / (safeSd * Math.SQRT2)));
  const lowerCdf = normalCdf(0);
  const upperCdf = normalCdf(100);
  const visibleMass = Math.max(upperCdf - lowerCdf, 1e-9);

  // Φ((x-μ)/σ) = 0.5 × {1 + erf((x-μ)/(σ√2))}.
  // 점수는 0~100으로 절단되므로 단순 Φ(x)를 쓰면 F(100)가 100%보다 작아진다.
  // 이를 뒤에서 강제로 100%로 바꾸면 그래프 끝이 수직으로 튄다. 따라서 절단정규 CDF
  // [Φ(x)-Φ(0)] / [Φ(100)-Φ(0)]로 재정규화해 양 끝을 연속적으로 0%·100%에 맞춘다.
  return Array.from({ length: 101 }, (_, score) => ({
    score,
    percentile: clamp(
      ((normalCdf(score) - lowerCdf) / visibleMass) * 100,
      0,
      100,
    ),
    weight: score === 0 || score === 100 ? 0.8 : 1.4,
  }));
}

function blendPercentileCurves(
  bimodalCurve: PercentileAnchor[],
  normalCurve: PercentileAnchor[],
) {
  // 혼합 CDF = 0.72×F_bimodal + 0.28×F_normal.
  // 두 CDF의 볼록결합은 다시 단조 CDF가 되므로 역분위수(목표 점수) 계산이 가능하다.
  return normalizePercentileAnchors(
    bimodalCurve.map((anchor) => ({
      ...anchor,
      percentile:
        anchor.percentile * 0.72 +
        percentileAtScore(anchor.score, normalCurve) * 0.28,
      weight: anchor.weight + 1,
    })),
  );
}

function smoothPercentileCurveWithAnchors({
  priorAnchors,
  sampleAnchors,
  spread,
  uniformFloorWeight,
}: {
  priorAnchors: PercentileAnchor[];
  sampleAnchors: PercentileAnchor[];
  spread: number;
  uniformFloorWeight: number;
}) {
  if (sampleAnchors.length === 0) {
    return applyUniformDensityFloor(
      normalizePercentileAnchors(priorAnchors),
      uniformFloorWeight,
    );
  }

  // Gaussian-kernel regression: 가까운 표본 앵커일수록 exp(-d²/2) 가중치를 크게 둔다.
  // 이 단계는 비모수 보정이며, 이후 누적 최대값으로 단조화해 유효한 CDF 조건
  // F(x₂) ≥ F(x₁)를 보장한다.
  const bandwidth = clamp(spread * 0.85, 10, 24);
  const sampleInfluence = clamp(
    sampleAnchors.length / (sampleAnchors.length + 7),
    0.12,
    0.68,
  );
  const adjustedAnchors = priorAnchors.map((anchor) => {
    let weightedDeltaSum = 0;
    let localWeightSum = 0;

    sampleAnchors.forEach((sampleAnchor) => {
      const expectedPercentile = percentileAtScore(sampleAnchor.score, priorAnchors);
      const delta = sampleAnchor.percentile - expectedPercentile;
      const distance = (anchor.score - sampleAnchor.score) / bandwidth;
      const localWeight =
        sampleAnchor.weight * Math.exp(-(distance ** 2) / 2);

      weightedDeltaSum += delta * localWeight;
      localWeightSum += localWeight;
    });

    const localStrength =
      sampleInfluence * clamp(localWeightSum / (localWeightSum + 2.5), 0, 1);
    const adjustment =
      localWeightSum > 0 ? (weightedDeltaSum / localWeightSum) * localStrength : 0;
    // CDF의 양 끝 F(0)=0, F(100)=1은 고정한다. 끝점에서 가까울수록 보정량을
    // 감쇠시켜 99점대와 100점 사이에 인위적인 수직 밀도 봉우리가 생기지 않게 한다.
    const endpointTaper = Math.sin((Math.PI * anchor.score) / 100);

    return {
      ...anchor,
      percentile: clamp(anchor.percentile + adjustment * endpointTaper, 0, 100),
    };
  });

  return applyUniformDensityFloor(
    normalizePercentileAnchors(adjustedAnchors),
    uniformFloorWeight,
  );
}

/**
 * Fε(x)=(1-ε)F(x)+ε·x/100.
 *
 * 친구 표본 보정 후에도 연속 점수분포의 어느 구간도 정확히 0명 밀도로 붕괴하지
 * 않게 하는 Laplace식 균등 질량 정규화다. ε>0이면 도함수 fε(x)는 최소 ε/100으로
 * 양수라서 쌍봉 사이의 골짜기는 낮아도 끊기지 않는다.
 */
function applyUniformDensityFloor(
  curve: PercentileAnchor[],
  uniformFloorWeight: number,
) {
  const weight = clamp(uniformFloorWeight, 0, 0.1);

  return curve.map((anchor) => ({
    ...anchor,
    percentile: (1 - weight) * anchor.percentile + weight * anchor.score,
  }));
}

function buildPercentileCurve({
  sampleScores,
  compositeAverage,
  compositeSd,
  predictionModel,
}: {
  sampleScores: number[];
  compositeAverage: number;
  compositeSd: number;
  predictionModel: PredictionModel;
}) {
  const spread = clamp(Math.max(compositeSd, 6), 4, 26);
  const bimodalPriorAnchors = getBimodalPriorAnchors(compositeAverage, spread);
  const normalPriorAnchors = getNormalPercentileAnchors(compositeAverage, compositeSd);
  const sampleAnchors: PercentileAnchor[] = [
    { score: compositeAverage, percentile: 50, weight: 2.25 },
  ];
  const sortedSampleScores = sampleScores
    .filter(Number.isFinite)
    .sort((a, b) => a - b);

  sortedSampleScores.forEach((score) => {
    const percentile = getEmpiricalSamplePercentile(score, sortedSampleScores);

    sampleAnchors.push({
      score,
      percentile,
      weight: 1.65,
    });
  });

  const bimodalCurve = smoothPercentileCurveWithAnchors({
    priorAnchors: bimodalPriorAnchors,
    sampleAnchors,
    spread,
    // 쌍봉형은 두 봉우리 사이가 낮을 뿐 비어 있지는 않도록 1.5% 균등 질량을 둔다.
    uniformFloorWeight: 0.015,
  });
  const normalCurve = smoothPercentileCurveWithAnchors({
    priorAnchors: normalPriorAnchors,
    sampleAnchors,
    spread,
    // 정규 모델은 표본 보정으로 생길 수 있는 수치적 평탄부만 막는 작은 바닥값이다.
    uniformFloorWeight: 0.002,
  });

  if (predictionModel === "normal") return normalCurve;
  if (predictionModel === "inverseNormal") return bimodalCurve;

  return blendPercentileCurves(bimodalCurve, normalCurve);
}

function percentileAtScore(score: number, curve: PercentileAnchor[]) {
  const safeScore = clamp(score, 0, 100);

  if (curve.length === 0) return safeScore;

  const first = curve[0];
  const last = curve[curve.length - 1];

  if (safeScore <= first.score) return first.percentile;
  if (safeScore >= last.score) return last.percentile;

  for (let index = 1; index < curve.length; index += 1) {
    const current = curve[index];
    const previous = curve[index - 1];

    if (safeScore <= current.score) {
      const span = Math.max(current.score - previous.score, 0.0001);
      const ratio = (safeScore - previous.score) / span;

      // 인접 CDF 앵커 사이의 선형 보간. 단조화된 곡선이므로 보간 뒤에도 CDF 범위가 유지된다.
      return clamp(
        previous.percentile +
          (current.percentile - previous.percentile) * ratio,
        0,
        100,
      );
    }
  }

  return last.percentile;
}

function scoreAtPercentile(percentile: number, curve: PercentileAnchor[]) {
  const safePercentile = clamp(percentile, 0, 100);

  if (curve.length === 0) return safePercentile;

  const first = curve[0];
  const last = curve[curve.length - 1];

  if (safePercentile <= first.percentile) return first.score;
  if (safePercentile >= last.percentile) return last.score;

  for (let index = 1; index < curve.length; index += 1) {
    const current = curve[index];
    const previous = curve[index - 1];

    if (safePercentile <= current.percentile) {
      const span = Math.max(current.percentile - previous.percentile, 0.0001);
      const ratio = (safePercentile - previous.percentile) / span;

      // 단조 CDF의 일반화 역함수(quantile function)를 선형 보간한다.
      return clamp(previous.score + (current.score - previous.score) * ratio, 0, 100);
    }
  }

  return last.score;
}

function estimateRankFromCurve(
  score: number,
  curve: PercentileAnchor[],
  courseStudentCount: number,
) {
  const safeTotal = Math.max(Math.round(courseStudentCount), 1);
  const percentileBelow = percentileAtScore(score, curve);
  const topRatio = clamp((100 - percentileBelow) / 100, 0, 1);

  // F(x)는 x점 이하 비율이므로 상위 비율은 1-F(x). 동점 규칙을 모르는 상황에서
  // 보수적으로 ceil을 써 정수 등수로 올림한다.
  return clamp(Math.ceil(topRatio * safeTotal), 1, safeTotal);
}

function toNumberOrNull(value: NumericInput) {
  if (value === "") return null;

  return Number.isFinite(value) ? value : null;
}

function fallbackNumber(value: NumericInput, fallback: number) {
  return toNumberOrNull(value) ?? fallback;
}

function getRankPredictionSamplesFromCurve({
  myCompositeScore,
  percentileCurve,
  scoreUncertaintyLower,
  scoreUncertaintyUpper,
  courseStudentCount,
  observedRankFloor,
}: {
  myCompositeScore: number;
  percentileCurve: PercentileAnchor[];
  scoreUncertaintyLower: number;
  scoreUncertaintyUpper: number;
  courseStudentCount: number;
  observedRankFloor: number;
}) {
  const sampleCount = 401;
  const ranks = Array.from({ length: sampleCount }, (_, index) => {
    // Q(p)=Φ⁻¹(p)를 등간격 확률 p에 적용한 결정론적 Monte Carlo(분위수 표본)다.
    // 음·양의 z에 다른 표준편차를 적용한 split-normal 오차모형으로, 낮은 점수 쪽
    // 불확실성을 더 크게 둘 수 있다. 기존의 균등 점수 간격보다 분위수와 신뢰구간의
    // 확률 해석이 일관된다.
    const probability = (index + 0.5) / sampleCount;
    const z = inverseStandardNormal(probability);
    const sampledScore =
      myCompositeScore +
      (z < 0 ? z * scoreUncertaintyLower : z * scoreUncertaintyUpper);

    return Math.max(
      estimateRankFromCurve(sampledScore, percentileCurve, courseStudentCount),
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

  // 각 등수 표본의 등급 소속 확률을 평균낸 posterior predictive probability다.
  // 밴드 가중치는 모든 등급에서 합이 1이므로, 추가적인 근접도 재가중치 없이도
  // 최종 등급 확률의 합은 100%가 된다.
  return bands.map((band) => ({
    ...band,
    probability:
      rankSamples.length > 0
        ? ((gradeWeights.get(band.grade) ?? 0) / rankSamples.length) * 100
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

  // logistic CDF: 등수가 컷 근처일 때 동점·반올림 불확실성을 연속적으로 분배한다.
  // 상·하 경계의 차이를 쓰면 한 표본의 모든 등급 가중치 합은 정확히 1이다.
  return 1 / (1 + Math.exp(exponent));
}

function getMostLikelyGrade(probabilities: GradeProbability[]) {
  return probabilities.reduce((best, row) =>
    row.probability > best.probability ? row : best,
  );
}

function countObservedHigherSamples(sampleScores: number[], myCompositeScore: number) {
  // 친구 표본은 실제로 관측된 학생들이다.
  // 분위수 모델이 내 등수를 너무 좋게 추정해도, 표본 안에 나보다 합산점수가 높은 학생이 있으면
  // 내 등수는 최소 "그 학생 수 + 1"로 내려가야 한다. 이는 통계 추정보다 강한 관측 하한이다.
  return sampleScores.filter((score) => score > myCompositeScore).length;
}

function getOneLineLowScoreVisualWeight(
  sampleScores: number[],
  bayesianPriorWeight: number,
) {
  if (sampleScores.length === 0) return 0;

  const lowScoreSampleCount = sampleScores.filter(
    (score) => score >= 15 && score < 35,
  ).length;
  const lowScoreRatio = lowScoreSampleCount / sampleScores.length;

  return clamp(
    0.15 + bayesianPriorWeight * 0.4 + lowScoreRatio * 0.35,
    0.15,
    0.9,
  );
}

function getBayesianSampleWeight(samples: FriendSample[]) {
  return samples.length;
}

function getModelPriorSampleStrength(model: PredictionModel) {
  if (model === "normal") return 3.5;
  if (model === "inverseNormal") return 4.5;

  return 4;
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
    sd: clamp(midtermSd, 1, 40),
  };
}

function applyBayesianCurveSmoothing({
  estimate,
  samples,
  midtermAverage,
  midtermSd,
  model,
}: {
  estimate: Omit<FinalDistributionEstimate, "bayesianPriorWeight">;
  samples: FriendSample[];
  midtermAverage: number;
  midtermSd: number;
  model: PredictionModel;
}): FinalDistributionEstimate {
  // 공액사후분포를 닫힌형으로 계산하는 엄밀 베이지안 추론은 아니다.
  // 모델별 가상 표본 수를 둔 empirical-Bayes shrinkage로, 작은 친구 표본의 평균·분산이
  // 과도하게 요동치는 것을 줄인다. 분산은 두 분포 혼합의 전체분산법칙을 사용한다.
  const priorSampleStrength = getModelPriorSampleStrength(model);
  const sampleWeight = getBayesianSampleWeight(samples);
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
    sd: clamp(Math.sqrt(variance), 1, 40),
    rankAdjusted: estimate.rankAdjusted,
    bayesianPriorWeight,
  };
}

function estimateFinalDistributionFromFriends(
  samples: FriendSample[],
  midtermAverage: number,
  midtermSd: number,
  model: PredictionModel,
) {
  const finalScores = samples.map((sample) => sample.finalScore);
  const rawFinalMean = finalScores.length > 0 ? mean(finalScores) : midtermAverage;
  const rawFinalSd =
    finalScores.length >= 2
      ? Math.max(sampleStandardDeviation(finalScores), 1)
      : Math.max(midtermSd, 1);

  return applyBayesianCurveSmoothing({
    estimate: {
      average: clamp(rawFinalMean, 0, 100),
      sd: rawFinalSd,
      rankAdjusted: false,
    },
    samples,
    midtermAverage,
    midtermSd,
    model,
  });
}

export function analyzeGradeInput(input: GradeInput): GradeAnalysis {
  const gradeScale = input.gradeScale;
  const predictionTarget = normalizePredictionTarget(input.predictionTarget);
  const predictionModel =
    predictionTarget === "semester"
      ? normalizePredictionModel(input.predictionModel)
      : "inverseNormal";
  const usesStandardStats =
    predictionTarget === "semester" && predictionModel !== "inverseNormal";
  const gradeBoundaries = getGradeBoundaries(gradeScale);
  // 학생 수는 이산 등수의 분모이므로 공유 링크 등에서 소수가 들어와도 정수로 정규화한다.
  const courseStudentCount = Math.max(
    Math.round(fallbackNumber(input.courseStudentCount, 1)),
    1,
  );
  const gradeBands = getRoundedGradeBands(gradeBoundaries, courseStudentCount);
  const friendSamples = sanitizeFriendSamples(
    input.friendSamples,
    predictionTarget,
  );
  const sampleSize = friendSamples.length;
  const midtermAverageInput = toNumberOrNull(input.midtermAverage);
  const midtermSdInput = toNumberOrNull(input.midtermSd);
  const sampleMidtermScores = sanitizeScores(
    friendSamples.map((sample) => sample.midtermScore),
  );
  const derivedMidtermAverage =
    sampleMidtermScores.length > 0 ? mean(sampleMidtermScores) : 50;
  const derivedMidtermSd =
    sampleMidtermScores.length >= 2
      ? Math.max(sampleStandardDeviation(sampleMidtermScores), 6)
      : 15;
  const needsMidtermScore =
    predictionTarget === "midterm" || predictionTarget === "semester";
  const needsFinalScore =
    predictionTarget === "final" || predictionTarget === "semester";
  const missingFields = [
    input.subject.trim() ? "" : "과목",
    toNumberOrNull(input.courseStudentCount) === null ? "수강자 수" : "",
    needsMidtermScore && toNumberOrNull(input.myMidtermScore) === null
      ? "내 중간 점수"
      : "",
    usesStandardStats && midtermAverageInput === null ? "중간 평균" : "",
    usesStandardStats && midtermSdInput === null ? "중간 표준편차" : "",
    sampleSize === 0 ? "친구 추적 표본" : "",
    needsFinalScore && toNumberOrNull(input.myFinalScore) === null
      ? "내 기말 점수"
      : "",
  ].filter(Boolean);
  const isReady = missingFields.length === 0;
  const myMidtermScore = clamp(fallbackNumber(input.myMidtermScore, 0), 0, 100);
  const midtermAverage =
    predictionModel === "inverseNormal"
      ? derivedMidtermAverage
      : clamp(midtermAverageInput ?? derivedMidtermAverage, 0, 100);
  const midtermSd =
    predictionModel === "inverseNormal"
      ? derivedMidtermSd
      : clamp(midtermSdInput ?? derivedMidtermSd, 1, 40);
  const myFinalScore = clamp(fallbackNumber(input.myFinalScore, 0), 0, 100);
  const finalDistribution = estimateFinalDistributionFromFriends(
    friendSamples,
    midtermAverage,
    midtermSd,
    predictionModel,
  );
  const averageScoreChange =
    sampleSize > 0
      ? mean(
          friendSamples.map(
            (sample) => sample.finalScore - sample.midtermScore,
          ),
        )
      : 0;

  // 모델별 사전분포 위에 친구 표본 점수 앵커를 반영해 백분위 곡선을 만든다.
  const estimatedFinalAverage = finalDistribution.average;
  const estimatedFinalSd = finalDistribution.sd;
  const estimatedDifficultyShift = estimatedFinalAverage - midtermAverage;

  // 중간과 기말 반영비가 같다고 가정해 S=(M+F)/2로 계산한다.
  // Var(S)={Var(M)+Var(F)+2Cov(M,F)}/4 이다. 친구의 짝지어진 점수에서 얻은
  // 수축 상관계수를 쓰면 독립 가정(공분산 0)보다 합산 분포의 폭을 덜 왜곡한다.
  const compositeAverage = (midtermAverage + estimatedFinalAverage) / 2;
  const scoreCorrelation = estimateShrunkScoreCorrelation(friendSamples);
  const compositeVariance = Math.max(
    (midtermSd ** 2 +
      estimatedFinalSd ** 2 +
      2 * scoreCorrelation * midtermSd * estimatedFinalSd) /
      4,
    0,
  );
  const compositeSd = Math.sqrt(compositeVariance);
  const semesterCompositeScore = (myMidtermScore + myFinalScore) / 2;
  const semesterSampleScores = friendSamples.map(
    (sample) => (sample.midtermScore + sample.finalScore) / 2,
  );
  const midtermDistribution: FinalDistributionEstimate = {
    average: derivedMidtermAverage,
    sd: derivedMidtermSd,
    rankAdjusted: false,
    bayesianPriorWeight:
      sampleSize === 0 ? 1 : 4.5 / (4.5 + sampleSize),
  };
  const targetDistribution =
    predictionTarget === "midterm"
      ? midtermDistribution
      : predictionTarget === "final"
        ? finalDistribution
        : {
            average: compositeAverage,
            sd: compositeSd,
            rankAdjusted: finalDistribution.rankAdjusted,
            bayesianPriorWeight: finalDistribution.bayesianPriorWeight,
          };
  const sampleScores = sanitizeScores(
    predictionTarget === "midterm"
      ? sampleMidtermScores
      : predictionTarget === "final"
        ? friendSamples.map((sample) => sample.finalScore)
        : semesterSampleScores,
  );
  const myCompositeScore =
    predictionTarget === "midterm"
      ? myMidtermScore
      : predictionTarget === "final"
        ? myFinalScore
        : semesterCompositeScore;
  const targetAverage = targetDistribution.average;
  const targetSd = targetDistribution.sd;
  const se = standardError(targetSd, Math.max(sampleSize, 1));

  // iid 무작위 표본·정규 근사라는 조건부에서의 목표 시험 평균 95% 반폭이다.
  // 친구 표본이 편향되어 있으면 이 값은 엄밀한 신뢰구간 보장은 아니다.
  const confidenceSpreadMultiplier = 1.96;
  const confidence95Score = confidenceSpreadMultiplier * se;

  const percentileCurve = buildPercentileCurve({
    sampleScores,
    compositeAverage: targetAverage,
    compositeSd: targetSd,
    predictionModel,
  });
  const cumulative50Cutoff = scoreAtPercentile(50, percentileCurve);
  const estimatedFinalAverageFromCumulative50Cutoff =
    predictionTarget !== "semester" || midtermAverageInput === null
      ? null
      : 2 * cumulative50Cutoff - clamp(midtermAverageInput, 0, 100);
  const myPercentileBelow = percentileAtScore(myCompositeScore, percentileCurve);
  // 모델별 CDF에서 p=F(x)를 얻은 뒤 z=Φ⁻¹(p)로 바꾼 normal-equivalent z-score다.
  // 쌍봉형 모델에서도 분위수의 상대적 위치를 공통 척도로 표시할 수 있다.
  const zScore = inverseStandardNormal(myPercentileBelow / 100);
  const statisticalRank = estimateRankFromCurve(
    myCompositeScore,
    percentileCurve,
    courseStudentCount,
  );
  const observedHigherCount = countObservedHigherSamples(
    sampleScores,
    myCompositeScore,
  );
  const observedRankFloor = clamp(observedHigherCount + 1, 1, courseStudentCount);
  const rank = Math.max(statisticalRank, observedRankFloor);
  const topPercent = clamp((rank / courseStudentCount) * 100, 0, 100);

  // 평균 추정 오차와 사전분포 의존도를 함께 반영해 등수 분포를 넓힌다.
  // 표본이 적을수록 bayesianPriorWeight가 커지고, 그만큼 등수 범위와 등급 확률도 더 퍼진다.
  // 아래 0.35 및 비대칭 배율은 표본추출 설계로 보정된 값이 아닌 보수적 모델 가정이다.
  // 따라서 rankRangeConfidence는 "이 모델 하의 포함 확률"이지, 실제 학교 데이터에서
  // 검증된 빈도주의 보장값은 아니다.
  const meanScoreUncertaintySd = se / 2;
  const bayesianCurveUncertaintySd =
    targetDistribution.bayesianPriorWeight * targetSd * 0.35;
  const rankScoreUncertaintySd = Math.max(
    Math.sqrt(meanScoreUncertaintySd ** 2 + bayesianCurveUncertaintySd ** 2),
    0.35,
  );
  const downsideRankExpansionScale = 1.25;
  const rankRangeGoodTail = 0.125;
  const rankRangeBadTail = 0.125;
  const rankRangeConfidence = Math.round((1 - rankRangeGoodTail - rankRangeBadTail) * 100);
  const cutoffScoreError =
    rankScoreUncertaintySd *
    inverseStandardNormal((1 + rankRangeConfidence / 100) / 2);
  const compositeUncertaintyUpper =
    rankScoreUncertaintySd * 1.55;
  const compositeUncertaintyLower =
    rankScoreUncertaintySd *
    1.7 *
    downsideRankExpansionScale;
  const compositeUncertainty = Math.max(
    compositeUncertaintyLower,
    compositeUncertaintyUpper,
  );
  const rankSamples = getRankPredictionSamplesFromCurve({
    myCompositeScore,
    percentileCurve,
    scoreUncertaintyLower: compositeUncertaintyLower,
    scoreUncertaintyUpper: compositeUncertaintyUpper,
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
  // UI의 신뢰도 바는 표본 수 증가와 평균 추정오차 감소를 합친 근거 점수다.
  // 82% 등수 구간의 실제 포함확률이나 정답률로 해석하지 않는다.

  const distribution: DistributionPoint[] = Array.from({ length: 201 }, (_, index) => {
    const score = index / 2;
    const percentile = percentileAtScore(score, percentileCurve);

    return {
      score: round(clamp(score, 0, 100), 2),
      // 그래프는 인접 CDF 차분으로 밀도를 구한다. 여기서 분위수를 0.01% 단위로
      // 반올림하면 쌍봉 사이의 작은 양의 밀도까지 0으로 사라져 가짜 골짜기가 생긴다.
      // 계산값은 원정밀도로 보존하고, 화면 텍스트에서만 반올림한다.
      percentile: clamp(percentile, 0, 100),
    };
  });

  const gradeRows = gradeBands.map((boundary) => {
    if (boundary.cumulativeTopPercent === 100) {
      return {
        ...boundary,
        cutoffCompositeScore: 0,
        requiredFinalScore: 0,
        status: "충족" as const,
      };
    }

    const percentileBelowCutoff = 1 - boundary.cumulativeTopPercent / 100;
    const cutoffCompositeScore = clamp(
      scoreAtPercentile(percentileBelowCutoff * 100, percentileCurve),
      0,
      100,
    );

    // 학기말은 합산점수에서 필요한 기말을 역산하고, 개별 시험은 컷 점수 자체를 쓴다.
    const requiredFinalScore =
      predictionTarget === "semester"
        ? 2 * cutoffCompositeScore - myMidtermScore
        : cutoffCompositeScore;

    return {
      ...boundary,
      cutoffCompositeScore,
      requiredFinalScore,
      status:
        rank <= boundary.cutoffRank
          ? ("충족" as const)
          : requiredFinalScore > 100
          ? ("불가능" as const)
          : ("어려움" as const),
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
    sampleScores,
    targetDistribution.bayesianPriorWeight,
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
    predictionTarget,
    predictionModel,
    sampleScores,
    sampleSize,
    sampleMean: targetAverage,
    sampleSd: targetSd,
    averageScoreChange,
    estimatedDifficultyShift,
    rankAdjusted: finalDistribution.rankAdjusted,
    bayesianPriorWeight: finalDistribution.bayesianPriorWeight,
    standardError: se,
    confidence95Score,
    confidencePercent,
    compositeAverage: targetAverage,
    cumulative50Cutoff,
    estimatedFinalAverageFromCumulative50Cutoff,
    compositeSd: targetSd,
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
    cutoffScoreError,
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
