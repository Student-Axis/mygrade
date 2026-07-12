export type NumericInput = number | "";

export type FriendSample = {
  midtermScore: number;
  finalScore: number;
  midtermRank?: number;
};

type RankedFriendSample = FriendSample & {
  midtermRank: number;
};

export type GradeScale = "5" | "9";
export type PredictionModel = "rankBayesian" | "scoreBayesian";
export type DifficultyModel = "easyExam" | "hardExam";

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
  status: "현재 점수 충족" | "추가 필요" | "어려움" | "도달 가능";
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

type PercentileAnchor = {
  score: number;
  percentile: number;
  weight: number;
};

export const DEFAULT_GRADE_INPUT: GradeInput = {
  subject: "",
  gradeScale: "9",
  predictionModel: "rankBayesian",
  difficultyModel: "easyExam",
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
  { value: "easyExam", label: "쉬운 시험", shortLabel: "쉬운 시험" },
  { value: "hardExam", label: "어려운 시험", shortLabel: "어려운 시험" },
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
  if (value === "easyExam" || value === "hardExam") {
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

function hasValidRank(sample: FriendSample): sample is RankedFriendSample {
  return Number.isFinite(sample.midtermRank);
}

function sanitizeFriendSamples(
  samples: FriendSample[],
  courseStudentCount: number,
  requiresRank: boolean,
) {
  return samples
    .filter(
      (sample) =>
        Number.isFinite(sample.midtermScore) &&
        Number.isFinite(sample.finalScore) &&
        (!requiresRank || hasValidRank(sample)),
    )
    .map((sample) => ({
      midtermScore: clamp(sample.midtermScore, 0, 100),
      finalScore: clamp(sample.finalScore, 0, 100),
      midtermRank: hasValidRank(sample)
        ? Math.round(clamp(sample.midtermRank, 1, courseStudentCount))
        : undefined,
    }));
}

function getRankedFriendSamples(samples: FriendSample[]): RankedFriendSample[] {
  return samples.filter(hasValidRank);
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

function rankToPercentile(rank: number, courseStudentCount: number) {
  const safeTotal = Math.max(Math.round(courseStudentCount), 1);
  const safeRank = clamp(rank, 1, safeTotal);

  return clamp(100 - ((safeRank - 0.5) / safeTotal) * 100, 0, 100);
}

function inverseNormalDensity(score: number, center: number, spread: number) {
  const safeCenter = clamp(center, 35, 65);
  const leftWidth = Math.max(safeCenter, 1);
  const rightWidth = Math.max(100 - safeCenter, 1);
  const normalizedDistance =
    score < safeCenter
      ? (safeCenter - score) / leftWidth
      : (score - safeCenter) / rightWidth;
  const edgeStrength = clamp(spread / 14, 0.72, 1.45);

  // 기본 사전분포는 중앙 점수대가 가장 낮고 0점/100점 쪽으로 갈수록
  // 빈도가 가파르게 높아지는 U자형이다. 평균과 표준편차는 골짜기의 위치와
  // 양 끝 상승 강도만 보정하고, 친구 표본은 이후 백분위 앵커로 덧입힌다.
  return 0.1 + edgeStrength * normalizedDistance ** 2.35;
}

function getInverseNormalPriorAnchors(center: number, spread: number) {
  const step = 1;
  const points = Array.from({ length: Math.floor(100 / step) + 1 }, (_, index) => {
    const score = index * step;

    return {
      score,
      density: inverseNormalDensity(score, center, spread),
      cumulative: 0,
    };
  });

  let cumulative = 0;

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

function normalCdf(value: number, average: number, sd: number) {
  const safeSd = Math.max(sd, 0.1);
  const z = (value - average) / (safeSd * Math.SQRT2);

  return clamp(0.5 * (1 + erf(z)), 0, 1);
}

function getNormalPercentileAnchors(average: number, sd: number) {
  const safeAverage = clamp(average, 0, 100);
  const safeSd = clamp(sd, 3, 40);

  return Array.from({ length: 101 }, (_, score) => ({
    score,
    percentile: normalCdf(score, safeAverage, safeSd) * 100,
    weight: score === 0 || score === 100 ? 0.8 : 1.4,
  }));
}

function blendWithNormalCurve({
  baseCurve,
  normalCurve,
  sampleSize,
}: {
  baseCurve: PercentileAnchor[];
  normalCurve: PercentileAnchor[];
  sampleSize: number;
}) {
  const sampleDamping = clamp(sampleSize / (sampleSize + 8), 0, 0.62);
  const baseWeight = 0.46 - sampleDamping * 0.18;

  return normalizePercentileAnchors(
    baseCurve.map((anchor) => {
      const normalPercentile = percentileAtScore(anchor.score, normalCurve);
      const middleTrust = 1 - Math.abs(normalPercentile - 50) / 50;
      const normalWeight = clamp(baseWeight + middleTrust * 0.18, 0.24, 0.56);

      return {
        ...anchor,
        percentile:
          anchor.percentile * (1 - normalWeight) +
          normalPercentile * normalWeight,
        weight: anchor.weight + normalWeight,
      };
    }),
  );
}

function smoothPercentileCurveWithAnchors({
  priorAnchors,
  sampleAnchors,
  spread,
}: {
  priorAnchors: PercentileAnchor[];
  sampleAnchors: PercentileAnchor[];
  spread: number;
}) {
  if (sampleAnchors.length === 0) return normalizePercentileAnchors(priorAnchors);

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

    return {
      ...anchor,
      percentile: clamp(anchor.percentile + adjustment, 0, 100),
    };
  });

  return normalizePercentileAnchors(adjustedAnchors);
}

function buildPercentileCurve({
  friendSamples,
  courseStudentCount,
  compositeAverage,
  compositeSd,
  predictionModel,
  useNormalStats,
}: {
  friendSamples: FriendSample[];
  courseStudentCount: number;
  compositeAverage: number;
  compositeSd: number;
  predictionModel: PredictionModel;
  useNormalStats: boolean;
}) {
  const spread = clamp(Math.max(compositeSd, 6), 4, 26);
  const priorAnchors = getInverseNormalPriorAnchors(compositeAverage, spread);
  const sampleAnchors: PercentileAnchor[] = [
    { score: compositeAverage, percentile: 50, weight: 2.25 },
  ];
  const sampleCompositeScores = friendSamples
    .map((sample) => (sample.midtermScore + sample.finalScore) / 2)
    .filter(Number.isFinite)
    .sort((a, b) => a - b);

  friendSamples.forEach((sample) => {
    const score = (sample.midtermScore + sample.finalScore) / 2;
    const percentile =
      predictionModel === "rankBayesian" && hasValidRank(sample)
        ? rankToPercentile(sample.midtermRank, courseStudentCount)
        : getEmpiricalSamplePercentile(score, sampleCompositeScores);

    sampleAnchors.push({
      score,
      percentile,
      weight: predictionModel === "rankBayesian" && hasValidRank(sample) ? 2.4 : 1.65,
    });
  });

  const baseCurve = smoothPercentileCurveWithAnchors({
    priorAnchors,
    sampleAnchors,
    spread,
  });

  if (!useNormalStats) return baseCurve;

  return blendWithNormalCurve({
    baseCurve,
    normalCurve: getNormalPercentileAnchors(compositeAverage, compositeSd),
    sampleSize: friendSamples.length,
  });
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
    const ratio = index / (sampleCount - 1);
    const offset =
      ratio < 0.5
        ? -scoreUncertaintyLower * (1 - ratio / 0.5)
        : scoreUncertaintyUpper * ((ratio - 0.5) / 0.5);
    const sampledScore = myCompositeScore + offset;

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
  centerRank: number,
  localityScale: number,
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

  const localizedWeights = bands.map((band) => {
    const distance = getRankDistanceToBand(centerRank, band);
    const localityWeight =
      1 / (1 + (distance / Math.max(localityScale, 0.1)) ** 2);

    return {
      band,
      weight: (gradeWeights.get(band.grade) ?? 0) * localityWeight,
    };
  });
  const totalWeight = localizedWeights.reduce((sum, item) => sum + item.weight, 0);

  return localizedWeights.map(({ band, weight }) => ({
    ...band,
    probability:
      totalWeight > 0
        ? (weight / totalWeight) * 100
        : 0,
  }));
}

function getRankDistanceToBand(rank: number, band: GradeRankBand) {
  if (rank < band.fromRank) return band.fromRank - rank;
  if (rank > band.cutoffRank) return rank - band.cutoffRank;

  return 0;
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
  // 분위수 모델이 내 등수를 너무 좋게 추정해도, 표본 안에 나보다 합산점수가 높은 학생이 있으면
  // 내 등수는 최소 "그 학생 수 + 1"로 내려가야 한다. 이는 통계 추정보다 강한 관측 하한이다.
  return samples.filter((sample) => {
    const friendCompositeScore = (sample.midtermScore + sample.finalScore) / 2;

    return friendCompositeScore > myCompositeScore;
  }).length;
}

function getSampleRankBuckets(
  samples: RankedFriendSample[],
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
  samples: RankedFriendSample[],
  midtermAverage: number,
  midtermSd: number,
  courseStudentCount: number,
  canCheckConsistency: boolean,
) {
  if (!canCheckConsistency) return [];

  const minimumRankGap = Math.max(15, Math.round(courseStudentCount * 0.12));
  const midtermCurve = normalizePercentileAnchors([
    { score: 0, percentile: 0, weight: 0.5 },
    { score: 100, percentile: 100, weight: 0.5 },
    { score: midtermAverage, percentile: 50, weight: 2.5 },
    {
      score: midtermAverage - Math.max(midtermSd, 6),
      percentile: 25,
      weight: 1.1,
    },
    {
      score: midtermAverage + Math.max(midtermSd, 6),
      percentile: 75,
      weight: 1.1,
    },
    ...samples.map((sample) => ({
      score: sample.midtermScore,
      percentile: rankToPercentile(sample.midtermRank, courseStudentCount),
      weight: 2.4,
    })),
  ]);

  return samples
    .map((sample, index) => {
      const expectedRank = estimateRankFromCurve(
        sample.midtermScore,
        midtermCurve,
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

function rankToRelativePosition(rank: number, courseStudentCount: number) {
  // 등수 백분위를 -1~1 위치값으로 바꿔 점수와 회귀한다.
  return (rankToPercentile(rank, courseStudentCount) - 50) / 50;
}

function getBayesianSampleWeight(
  samples: FriendSample[],
  courseStudentCount: number,
  model: PredictionModel,
) {
  if (model === "scoreBayesian") return samples.length;

  const rankedSamples = getRankedFriendSamples(samples);
  if (rankedSamples.length === 0) return samples.length;

  const buckets = getSampleRankBuckets(rankedSamples, courseStudentCount);
  const coveredBucketCount = [buckets.top, buckets.middle, buckets.lower].filter(
    (count) => count > 0,
  ).length;

  return rankedSamples.length + Math.max(0, coveredBucketCount - 1) * 0.75;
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
  const sampleWeight = getBayesianSampleWeight(samples, courseStudentCount, model);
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

  const rankedSamples = getRankedFriendSamples(samples);
  if (rankedSamples.length === 0) return estimate;

  const sampleWeight = getBayesianSampleWeight(samples, courseStudentCount, model);
  const modelBoost = model === "rankBayesian" ? 0.18 : 0.1;
  const anchorWeight = clamp(
    0.42 +
      (sampleWeight / (sampleWeight + 4)) * 0.26 +
      (1 - estimate.bayesianPriorWeight) * 0.16 +
      modelBoost,
    0.5,
    0.9,
  );
  const rankPositions = rankedSamples.map((sample) =>
    rankToRelativePosition(sample.midtermRank, courseStudentCount),
  );
  const anchoredAverage = mean(
    rankedSamples.map(
      (sample) =>
        sample.finalScore -
        rankToRelativePosition(sample.midtermRank, courseStudentCount) * estimate.sd,
    ),
  );
  const average = clamp(
    estimate.average * (1 - anchorWeight) + anchoredAverage * anchorWeight,
    0,
    100,
  );
  const sdFromRankSlope = getRankScoreSlopeSd(rankPositions, rankedSamples);
  const sampleResidualSd = Math.sqrt(
    mean(
      rankedSamples.map((sample, index) => {
        const predictedScore = average + rankPositions[index] * estimate.sd;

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

function getRankScoreSlopeSd(rankPositions: number[], samples: RankedFriendSample[]) {
  if (samples.length < 2) return null;

  const positionMean = mean(rankPositions);
  const finalScores = samples.map((sample) => sample.finalScore);
  const finalMean = mean(finalScores);
  const positionVariance =
    rankPositions.reduce(
      (sum, position) => sum + (position - positionMean) ** 2,
      0,
    ) / rankPositions.length;

  if (positionVariance < 0.0001) return null;

  const covariance =
    rankPositions.reduce(
      (sum, position, index) =>
        sum + (position - positionMean) * (finalScores[index] - finalMean),
      0,
    ) / rankPositions.length;
  const slope = covariance / positionVariance;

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

  const rankedSamples = getRankedFriendSamples(samples);

  const rankPositions = rankedSamples.map((sample) =>
    rankToRelativePosition(sample.midtermRank, courseStudentCount),
  );
  const positionMean = mean(rankPositions);
  const positionVariance =
    rankPositions.reduce(
      (sum, position) => sum + (position - positionMean) ** 2,
      0,
    ) / rankPositions.length;

  if (positionVariance < 0.0001) {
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

  const slopeSd = getRankScoreSlopeSd(rankPositions, rankedSamples);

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
    rankedSamples.map(
      (sample, index) => sample.finalScore - rankPositions[index] * slopeSd,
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
  const usesRankModel = predictionModel === "rankBayesian";
  const difficultyModel = normalizeDifficultyModel(input.difficultyModel);
  const gradeBoundaries = getGradeBoundaries(gradeScale);
  const courseStudentCount = Math.max(fallbackNumber(input.courseStudentCount, 1), 1);
  const gradeBands = getRoundedGradeBands(gradeBoundaries, courseStudentCount);
  const friendSamples = sanitizeFriendSamples(
    input.friendSamples,
    courseStudentCount,
    usesRankModel,
  );
  const rankedFriendSamples = getRankedFriendSamples(friendSamples);
  const sampleScores = sanitizeScores(friendSamples.map((sample) => sample.finalScore));
  const sampleSize = friendSamples.length;
  const midtermAverageInput = toNumberOrNull(input.midtermAverage);
  const midtermSdInput = toNumberOrNull(input.midtermSd);
  const hasMidtermStats = midtermAverageInput !== null && midtermSdInput !== null;
  const sampleMidtermScores = sanitizeScores(
    friendSamples.map((sample) => sample.midtermScore),
  );
  const derivedMidtermAverage =
    sampleMidtermScores.length > 0 ? mean(sampleMidtermScores) : 50;
  const derivedMidtermSd =
    sampleMidtermScores.length >= 2
      ? Math.max(sampleStandardDeviation(sampleMidtermScores), 6)
      : 15;
  const myMidtermRankValue = Number(input.midtermRank);
  const hasMyMidtermRank =
    input.midtermRank.trim() !== "" &&
    Number.isFinite(myMidtermRankValue) &&
    myMidtermRankValue >= 1 &&
    myMidtermRankValue <= courseStudentCount;
  const missingFields = [
    input.subject.trim() ? "" : "과목",
    toNumberOrNull(input.courseStudentCount) === null ? "수강자 수" : "",
    toNumberOrNull(input.myMidtermScore) === null ? "내 중간 점수" : "",
    usesRankModel && !hasMyMidtermRank ? "내 중간 등수" : "",
    sampleSize === 0 ? "친구 추적 표본" : "",
    toNumberOrNull(input.myFinalScore) === null ? "내 기말 점수" : "",
  ].filter(Boolean);
  const isReady = missingFields.length === 0;
  const myMidtermScore = fallbackNumber(input.myMidtermScore, 0);
  const midtermAverage = midtermAverageInput ?? derivedMidtermAverage;
  const midtermSd = midtermSdInput ?? derivedMidtermSd;
  const myFinalScore = fallbackNumber(input.myFinalScore, 0);
  const canCheckConsistency =
    toNumberOrNull(input.courseStudentCount) !== null &&
    hasMidtermStats;
  const sampleRankBuckets = getSampleRankBuckets(
    rankedFriendSamples,
    courseStudentCount,
  );
  const sampleBiasWarning = usesRankModel
    ? getSampleBiasWarning(sampleRankBuckets, sampleSize)
    : null;
  const sampleConsistencyWarnings = getSampleConsistencyWarnings(
    rankedFriendSamples,
    midtermAverage,
    midtermSd,
    courseStudentCount,
    usesRankModel && canCheckConsistency,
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

  // 친구 표본에서 기말 평균과 흔들림을 추정한 뒤, 실제 등급 추정은
  // 역정규형 점수 분포 prior에 표본 점수/등수 앵커를 덧입힌 백분위 곡선 위에서 계산한다.
  const estimatedFinalAverage = finalDistribution.average;
  const estimatedFinalSd = finalDistribution.sd;
  const estimatedDifficultyShift = estimatedFinalAverage - midtermAverage;
  const se = standardError(estimatedFinalSd, Math.max(sampleSize, 1));

  // 역정규형 곡선 위에서 표본 평균 흔들림을 보수적으로 넓힌 점수 폭으로 둔다.
  const confidenceSpreadMultiplier = 2;
  const confidence95Score = confidenceSpreadMultiplier * se;

  // 중간과 기말 반영비가 같다고 단순 가정한다.
  // 합산 평균은 두 평균의 산술평균이고, 독립 시험이라 보면
  // Var((M + F) / 2) = (Var(M) + Var(F)) / 4 이므로 표준편차는 아래처럼 결합된다.
  const compositeAverage = (midtermAverage + estimatedFinalAverage) / 2;
  const compositeSd = Math.sqrt(midtermSd ** 2 + estimatedFinalSd ** 2) / 2;
  const myCompositeScore = (myMidtermScore + myFinalScore) / 2;
  const percentileCurve = buildPercentileCurve({
    friendSamples,
    courseStudentCount,
    compositeAverage,
    compositeSd,
    predictionModel,
    useNormalStats: hasMidtermStats,
  });
  const myPercentileBelow = percentileAtScore(myCompositeScore, percentileCurve);
  const zScore = (myPercentileBelow - 50) / 50;
  const statisticalRank = estimateRankFromCurve(
    myCompositeScore,
    percentileCurve,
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
  const rankRangeGoodTail = 0.1;
  const rankRangeBadTail = 0.08;
  const rankRangeConfidence = Math.round((1 - rankRangeGoodTail - rankRangeBadTail) * 100);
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

  const distribution: DistributionPoint[] = Array.from({ length: 201 }, (_, index) => {
    const score = index / 2;
    const percentile = percentileAtScore(score, percentileCurve);

    return {
      score: round(clamp(score, 0, 100), 2),
      percentile: round(percentile, 2),
    };
  });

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
    const cutoffCompositeScore = clamp(
      scoreAtPercentile(percentileBelowCutoff * 100, percentileCurve) +
        confidence95Score / 2,
      0,
      100,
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
            ? ("현재 점수 충족" as const)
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
  const gradeProbabilityLocalityScale = clamp(
    Math.sqrt(rankError) + 1.4,
    2.2,
    Math.max(3.5, courseStudentCount * 0.05),
  );
  const gradeProbabilities = getGradeProbabilities(
    gradeBands,
    rankSamples,
    courseStudentCount,
    gradeProbabilitySmoothingWidth,
    rank,
    gradeProbabilityLocalityScale,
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
