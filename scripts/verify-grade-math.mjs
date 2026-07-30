import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import typescript from "typescript";

const sourcePath = fileURLToPath(
  new URL("../lib/grade-analysis.ts", import.meta.url),
);
const source = readFileSync(sourcePath, "utf8");
const compiled = typescript.transpileModule(source, {
  compilerOptions: {
    module: typescript.ModuleKind.CommonJS,
    target: typescript.ScriptTarget.ES2022,
  },
});
const gradeModule = { exports: {} };

new Function("exports", "module", compiled.outputText)(
  gradeModule.exports,
  gradeModule,
);

const {
  analyzeGradeInput,
  mean,
  sampleStandardDeviation,
  standardError,
} = gradeModule.exports;

function approximatelyEqual(actual, expected, tolerance = 1e-9) {
  assert.ok(
    Math.abs(actual - expected) <= tolerance,
    `expected ${actual} to be within ${tolerance} of ${expected}`,
  );
}

function createRandom(seed) {
  let current = seed;

  return () => {
    current = (current * 1664525 + 1013904223) >>> 0;

    return current / 2 ** 32;
  };
}

function makeInput(model, friendSamples, myScore = 72, courseStudentCount = 199) {
  return {
    subject: "수학",
    gradeScale: "5",
    predictionTarget: "semester",
    predictionModel: model,
    courseStudentCount,
    myMidtermScore: myScore,
    midtermAverage: 62,
    midtermSd: 13,
    friendSamples,
    myFinalScore: myScore,
  };
}

function assertAnalysisInvariants(analysis, input) {
  const courseStudentCount = Math.max(Math.round(input.courseStudentCount), 1);
  const expectedCutoffRanks = [10, 34, 66, 90, 100].map(
    (cumulativeTopPercent, index, values) => {
      const previousCutoffRank =
        index === 0
          ? 0
          : Math.round((courseStudentCount * values[index - 1]) / 100);

      return cumulativeTopPercent === 100
        ? courseStudentCount
        : Math.max(
            previousCutoffRank,
            Math.min(
              Math.round((courseStudentCount * cumulativeTopPercent) / 100),
              courseStudentCount,
            ),
          );
    },
  );

  assert.equal(analysis.isReady, true);
  assert.equal(analysis.gradeRows.length, 5);
  assert.deepEqual(
    analysis.gradeRows.map((row) => row.cutoffRank),
    expectedCutoffRanks,
  );

  for (let index = 1; index < analysis.distribution.length; index += 1) {
    assert.ok(
      analysis.distribution[index].percentile >=
        analysis.distribution[index - 1].percentile,
      "CDF must be monotone non-decreasing",
    );
  }
  approximatelyEqual(analysis.distribution[0].percentile, 0, 1e-6);
  approximatelyEqual(
    analysis.distribution.at(-1).percentile,
    100,
    1e-6,
  );

  const probabilitySum = analysis.gradeProbabilities.reduce(
    (sum, row) => sum + row.probability,
    0,
  );
  approximatelyEqual(probabilitySum, 100, 1e-7);
  assert.ok(analysis.gradeProbabilities.every((row) => row.probability >= 0));
  assert.ok(analysis.rank >= 1 && analysis.rank <= courseStudentCount);
  assert.ok(analysis.rankRangeStart >= 1);
  assert.ok(analysis.rankRangeStart <= analysis.rankRangeEnd);
  assert.ok(analysis.rankRangeEnd <= courseStudentCount);
  assert.equal(analysis.rankRangeConfidence, 75);
  assert.ok(analysis.cutoffScoreError > 0);
  assert.ok(Number.isFinite(analysis.cutoffScoreError));
  assert.ok(Number.isFinite(analysis.zScore));
  approximatelyEqual(
    analysis.estimatedFinalAverageFromCumulative50Cutoff,
    2 * analysis.cumulative50Cutoff - input.midtermAverage,
  );

  analysis.gradeRows.slice(0, -1).forEach((row, index) => {
    approximatelyEqual(
      row.requiredFinalScore,
      2 * row.cutoffCompositeScore - input.myMidtermScore,
    );
    assert.ok(
      row.cutoffCompositeScore <=
        (analysis.gradeRows[index - 1]?.cutoffCompositeScore ?? 100),
      "higher grades must require at least as high a composite score",
    );
  });
}

const optionalMidtermAverageInput = {
  ...makeInput("inverseNormal", [
    { midtermScore: 60, finalScore: 65 },
    { midtermScore: 70, finalScore: 75 },
  ]),
  midtermAverage: "",
};
const optionalMidtermAverageAnalysis = analyzeGradeInput(
  optionalMidtermAverageInput,
);
assert.equal(optionalMidtermAverageAnalysis.isReady, true);
assert.equal(
  optionalMidtermAverageAnalysis.estimatedFinalAverageFromCumulative50Cutoff,
  null,
);

const examSamples = [
  { midtermScore: 52, finalScore: 61 },
  { midtermScore: 64, finalScore: 70 },
  { midtermScore: 79, finalScore: 82 },
];
const midtermInput = {
  ...makeInput("normal", examSamples),
  predictionTarget: "midterm",
  myFinalScore: "",
  midtermAverage: "",
  midtermSd: "",
};
const midtermAnalysis = analyzeGradeInput(midtermInput);
assert.equal(midtermAnalysis.isReady, true);
assert.equal(midtermAnalysis.predictionTarget, "midterm");
assert.equal(midtermAnalysis.predictionModel, "inverseNormal");
assert.equal(midtermAnalysis.myCompositeScore, midtermInput.myMidtermScore);
assert.deepEqual(
  midtermAnalysis.sampleScores,
  examSamples.map((sample) => sample.midtermScore),
);
assert.equal(
  midtermAnalysis.estimatedFinalAverageFromCumulative50Cutoff,
  null,
);

const finalInput = {
  ...makeInput("hybrid", examSamples),
  predictionTarget: "final",
  myMidtermScore: "",
  midtermAverage: "",
  midtermSd: "",
};
const finalAnalysis = analyzeGradeInput(finalInput);
assert.equal(finalAnalysis.isReady, true);
assert.equal(finalAnalysis.predictionTarget, "final");
assert.equal(finalAnalysis.predictionModel, "inverseNormal");
assert.equal(finalAnalysis.myCompositeScore, finalInput.myFinalScore);
assert.deepEqual(
  finalAnalysis.sampleScores,
  examSamples.map((sample) => sample.finalScore),
);
assert.equal(
  finalAnalysis.estimatedFinalAverageFromCumulative50Cutoff,
  null,
);

const lowerMidtermAnalysis = analyzeGradeInput({
  ...midtermInput,
  myMidtermScore: 45,
});
const higherMidtermAnalysis = analyzeGradeInput({
  ...midtermInput,
  myMidtermScore: 85,
});
assert.ok(
  higherMidtermAnalysis.rank <= lowerMidtermAnalysis.rank,
  "a higher midterm score must not produce a worse rank",
);

const lowerFinalAnalysis = analyzeGradeInput({
  ...finalInput,
  myFinalScore: 45,
});
const higherFinalAnalysis = analyzeGradeInput({
  ...finalInput,
  myFinalScore: 85,
});
assert.ok(
  higherFinalAnalysis.rank <= lowerFinalAnalysis.rank,
  "a higher final score must not produce a worse rank",
);

const scopedSamples = [
  {
    midtermScore: 61,
    finalScore: 61,
    predictionTarget: "midterm",
  },
  {
    midtermScore: 88,
    finalScore: 88,
    predictionTarget: "final",
  },
  {
    midtermScore: 73,
    finalScore: 76,
    predictionTarget: "semester",
  },
];
const scopedMidtermAnalysis = analyzeGradeInput({
  ...midtermInput,
  friendSamples: scopedSamples,
});
assert.deepEqual(scopedMidtermAnalysis.sampleScores, [61, 73]);
const scopedFinalAnalysis = analyzeGradeInput({
  ...finalInput,
  friendSamples: scopedSamples,
});
assert.deepEqual(scopedFinalAnalysis.sampleScores, [88, 76]);
const scopedSemesterAnalysis = analyzeGradeInput({
  ...makeInput("inverseNormal", scopedSamples),
  predictionTarget: "semester",
});
assert.deepEqual(scopedSemesterAnalysis.sampleScores, [74.5]);

approximatelyEqual(mean([1, 2, 3]), 2);
approximatelyEqual(sampleStandardDeviation([1, 2, 3]), 1);
approximatelyEqual(standardError(6, 9), 2);

const random = createRandom(20260720);
const friendSamples = Array.from({ length: 24 }, () => {
  const midtermScore = 35 + random() * 55;
  const finalScore = Math.min(
    100,
    Math.max(0, midtermScore * 0.62 + 20 + (random() - 0.5) * 22),
  );

  return { midtermScore, finalScore };
});

for (const model of ["normal", "inverseNormal", "hybrid"]) {
  const input = makeInput(model, friendSamples);
  assertAnalysisInvariants(analyzeGradeInput(input), input);

  const lowScoreAnalysis = analyzeGradeInput(makeInput(model, friendSamples, 45));
  const highScoreAnalysis = analyzeGradeInput(makeInput(model, friendSamples, 85));
  assert.ok(
    highScoreAnalysis.rank <= lowScoreAnalysis.rank,
    "a higher composite score must not produce a worse rank",
  );

  for (const courseStudentCount of [1, 2, 3, 4, 5, 10, 37, 199.4, 500]) {
    const smallClassInput = makeInput(
      model,
      friendSamples,
      72,
      courseStudentCount,
    );
    assertAnalysisInvariants(
      analyzeGradeInput(smallClassInput),
      smallClassInput,
    );
  }
}

const normalTailInput = makeInput("normal", [
  [42, 41], [48, 47], [53, 55], [57, 58], [60, 61], [63, 64],
  [66, 66], [69, 68], [72, 71], [75, 74], [79, 77], [84, 80],
].map(([midtermScore, finalScore]) => ({ midtermScore, finalScore })), 96);
const normalTailDistribution = analyzeGradeInput(normalTailInput).distribution;
const normalTailDensities = normalTailDistribution.map((point, index, points) => {
  const previous = points[Math.max(0, index - 1)].percentile;
  const next = points[Math.min(points.length - 1, index + 1)].percentile;

  return next - previous;
});
const terminalDensity = normalTailDensities.at(-1);
const peakDensity = Math.max(...normalTailDensities);

assert.ok(
  terminalDensity < peakDensity * 0.2,
  "a truncated normal CDF must not create an artificial spike at 100 points",
);

const bimodalValleyInput = makeInput(
  "inverseNormal",
  [
    [40, 40], [45, 45], [50, 50], [55, 55], [60, 60],
  ].map(([midtermScore, finalScore]) => ({ midtermScore, finalScore })),
  95,
  45,
);
const bimodalValleyDistribution = analyzeGradeInput(bimodalValleyInput).distribution;
const valleyPrevious = bimodalValleyDistribution.find((point) => point.score === 49.5);
const valleyNext = bimodalValleyDistribution.find((point) => point.score === 50.5);

assert.ok(
  valleyPrevious && valleyNext && valleyNext.percentile > valleyPrevious.percentile,
  "the bimodal valley must retain positive density instead of rounding to zero",
);

console.log("Grade math invariants verified.");
