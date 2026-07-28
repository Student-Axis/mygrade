"use client";

import {
  normalizePredictionModel,
  normalizePredictionTarget,
} from "./grade-analysis";
import type {
  FriendSample,
  GradeInput,
  GradeScale,
  NumericInput,
  PredictionModel,
  PredictionTarget,
} from "./grade-analysis";

export type SharedGradeInput = {
  version: 1 | 2 | 3 | 4;
  subject: string;
  gradeScale: GradeScale;
  predictionTarget: PredictionTarget;
  predictionModel: PredictionModel;
  courseStudentCount: NumericInput;
  midtermAverage: NumericInput;
  midtermSd: NumericInput;
  friendSamples: FriendSample[];
};

export function pickSharedGradeInput(input: GradeInput): SharedGradeInput {
  return {
    version: 4,
    subject: input.subject,
    gradeScale: input.gradeScale,
    predictionTarget: input.predictionTarget,
    predictionModel: input.predictionModel,
    courseStudentCount: input.courseStudentCount,
    midtermAverage: input.midtermAverage,
    midtermSd: input.midtermSd,
    friendSamples: input.friendSamples,
  };
}

function encodeBase64Url(value: string) {
  const bytes = new TextEncoder().encode(value);
  let binary = "";

  bytes.forEach((byte) => {
    binary += String.fromCharCode(byte);
  });

  return window
    .btoa(binary)
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/g, "");
}

function decodeBase64Url(value: string) {
  const normalized = value.replace(/-/g, "+").replace(/_/g, "/");
  const padded = normalized.padEnd(
    normalized.length + ((4 - (normalized.length % 4)) % 4),
    "=",
  );
  const binary = window.atob(padded);
  const bytes = Uint8Array.from(binary, (character) => character.charCodeAt(0));

  return new TextDecoder().decode(bytes);
}

function toNumericInput(value: unknown): NumericInput {
  if (value === "") return "";
  if (typeof value !== "number" || !Number.isFinite(value)) return "";

  return value;
}

function toGradeScale(value: unknown): GradeScale {
  void value;

  return "5";
}

function toOptionalPredictionTarget(
  value: unknown,
): PredictionTarget | undefined {
  if (value === "midterm" || value === "final" || value === "semester") {
    return value;
  }

  return undefined;
}

function toFriendSamples(value: unknown): FriendSample[] {
  if (!Array.isArray(value)) return [];

  return value
    .filter((sample): sample is Record<string, unknown> => {
      return sample !== null && typeof sample === "object";
    })
    .map((sample) => ({
      midtermScore: Number(sample.midtermScore),
      finalScore: Number(sample.finalScore),
      midtermRank: Number.isFinite(Number(sample.midtermRank))
        ? Number(sample.midtermRank)
        : undefined,
      predictionTarget: toOptionalPredictionTarget(sample.predictionTarget),
    }))
    .filter(
      (sample) =>
        Number.isFinite(sample.midtermScore) &&
        Number.isFinite(sample.finalScore),
    );
}

function compactNumericInput(value: NumericInput) {
  return value === "" ? null : value;
}

function toCompactPredictionModel(value: PredictionModel) {
  if (value === "normal") return "n";
  if (value === "inverseNormal") return "i";

  return "h";
}

function fromCompactPredictionModel(value: unknown) {
  if (value === "n") return "normal";
  if (value === "i") return "inverseNormal";
  if (value === "h") return "hybrid";
  // v2 공유 링크 호환
  if (value === "r") return "hybrid";
  if (value === "s") return "normal";

  return normalizePredictionModel(value);
}

function toCompactPredictionTarget(value: PredictionTarget) {
  if (value === "midterm") return "m";
  if (value === "final") return "f";

  return "s";
}

function fromCompactPredictionTarget(value: unknown) {
  if (value === "m") return "midterm";
  if (value === "f") return "final";
  if (value === "s") return "semester";

  return normalizePredictionTarget(value);
}

function pickCompactSharedGradeInput(input: GradeInput) {
  return [
    4,
    input.subject,
    input.gradeScale,
    toCompactPredictionModel(input.predictionModel),
    toCompactPredictionTarget(input.predictionTarget),
    compactNumericInput(input.courseStudentCount),
    compactNumericInput(input.midtermAverage),
    compactNumericInput(input.midtermSd),
    input.friendSamples.map((sample) => [
      sample.midtermScore,
      sample.finalScore,
      sample.predictionTarget
        ? toCompactPredictionTarget(sample.predictionTarget)
        : null,
    ]),
  ];
}

export function encodeSharedGradeInput(input: GradeInput) {
  return encodeBase64Url(JSON.stringify(pickCompactSharedGradeInput(input)));
}

function decodeCompactSharedGradeInput(raw: unknown[]): SharedGradeInput {
  if (raw[0] === 4) {
    const predictionTarget = fromCompactPredictionTarget(raw[4]);

    return {
      version: 4,
      subject: typeof raw[1] === "string" ? raw[1] : "",
      gradeScale: toGradeScale(raw[2]),
      predictionTarget,
      predictionModel:
        predictionTarget === "semester"
          ? fromCompactPredictionModel(raw[3])
          : "inverseNormal",
      courseStudentCount: toNumericInput(raw[5]),
      midtermAverage: toNumericInput(raw[6]),
      midtermSd: toNumericInput(raw[7]),
      friendSamples: Array.isArray(raw[8])
        ? raw[8]
            .filter((sample): sample is unknown[] => Array.isArray(sample))
            .map((sample) => ({
              midtermScore: Number(sample[0]),
              finalScore: Number(sample[1]),
              predictionTarget:
                sample[2] === null || sample[2] === undefined
                  ? undefined
                  : fromCompactPredictionTarget(sample[2]),
            }))
            .filter(
              (sample) =>
                Number.isFinite(sample.midtermScore) &&
                Number.isFinite(sample.finalScore),
            )
        : [],
    };
  }

  const isCurrentFormat = raw[0] === 3;
  const offset = isCurrentFormat ? 0 : 1;
  const rawSamples = raw[7 + offset];

  return {
    version: isCurrentFormat ? 3 : 2,
    subject: typeof raw[1] === "string" ? raw[1] : "",
    gradeScale: toGradeScale(raw[2]),
    predictionTarget: "semester",
    predictionModel: fromCompactPredictionModel(raw[3]),
    courseStudentCount: toNumericInput(raw[4 + offset]),
    midtermAverage: toNumericInput(raw[5 + offset]),
    midtermSd: toNumericInput(raw[6 + offset]),
    friendSamples: Array.isArray(rawSamples)
      ? rawSamples
          .filter((sample): sample is unknown[] => Array.isArray(sample))
          .map((sample) => ({
            midtermScore: Number(sample[0]),
            finalScore: Number(sample[1]),
          }))
          .filter(
            (sample) =>
              Number.isFinite(sample.midtermScore) &&
              Number.isFinite(sample.finalScore),
          )
      : [],
  };
}

export function decodeSharedGradeInput(encoded: string): SharedGradeInput | null {
  try {
    const raw = JSON.parse(decodeBase64Url(encoded)) as Record<string, unknown> | unknown[];

    if (
      Array.isArray(raw) &&
      (raw[0] === 2 || raw[0] === 3 || raw[0] === 4)
    ) {
      return decodeCompactSharedGradeInput(raw);
    }

    if (Array.isArray(raw)) return null;

    return {
      version: 1,
      subject: typeof raw.subject === "string" ? raw.subject : "",
      gradeScale: toGradeScale(raw.gradeScale),
      predictionTarget: normalizePredictionTarget(raw.predictionTarget),
      predictionModel:
        normalizePredictionTarget(raw.predictionTarget) === "semester"
          ? normalizePredictionModel(raw.predictionModel)
          : "inverseNormal",
      courseStudentCount: toNumericInput(raw.courseStudentCount),
      midtermAverage: toNumericInput(raw.midtermAverage),
      midtermSd: toNumericInput(raw.midtermSd),
      friendSamples: toFriendSamples(raw.friendSamples),
    };
  } catch {
    return null;
  }
}

export function buildShareUrl(input: GradeInput) {
  const url = new URL(window.location.origin);

  url.searchParams.set("s", encodeSharedGradeInput(input));

  return url.toString();
}
