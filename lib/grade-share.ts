"use client";

import {
  normalizeDifficultyModel,
  normalizePredictionModel,
} from "./grade-analysis";
import type {
  DifficultyModel,
  FriendSample,
  GradeInput,
  GradeScale,
  NumericInput,
  PredictionModel,
} from "./grade-analysis";

export type SharedGradeInput = {
  version: 1 | 2;
  subject: string;
  gradeScale: GradeScale;
  predictionModel: PredictionModel;
  difficultyModel: DifficultyModel;
  courseStudentCount: NumericInput;
  midtermAverage: NumericInput;
  midtermSd: NumericInput;
  friendSamples: FriendSample[];
};

export function pickSharedGradeInput(input: GradeInput): SharedGradeInput {
  return {
    version: 1,
    subject: input.subject,
    gradeScale: input.gradeScale,
    predictionModel: input.predictionModel,
    difficultyModel: input.difficultyModel,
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
  return value === "5" ? "5" : "9";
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
  return value === "rankBayesian" ? "r" : "s";
}

function fromCompactPredictionModel(value: unknown) {
  if (value === "r") return "rankBayesian";
  if (value === "s") return "scoreBayesian";

  return normalizePredictionModel(value);
}

function toCompactDifficultyModel(value: DifficultyModel) {
  return value === "easyExam" ? "e" : "h";
}

function fromCompactDifficultyModel(value: unknown) {
  if (value === "e") return "easyExam";
  if (value === "h") return "hardExam";

  return normalizeDifficultyModel(value);
}

function pickCompactSharedGradeInput(input: GradeInput) {
  return [
    2,
    input.subject,
    input.gradeScale,
    toCompactPredictionModel(input.predictionModel),
    toCompactDifficultyModel(input.difficultyModel),
    compactNumericInput(input.courseStudentCount),
    compactNumericInput(input.midtermAverage),
    compactNumericInput(input.midtermSd),
    input.friendSamples.map((sample) =>
      typeof sample.midtermRank === "number"
        ? [sample.midtermScore, sample.finalScore, sample.midtermRank]
        : [sample.midtermScore, sample.finalScore],
    ),
  ];
}

export function encodeSharedGradeInput(input: GradeInput) {
  return encodeBase64Url(JSON.stringify(pickCompactSharedGradeInput(input)));
}

function decodeCompactSharedGradeInput(raw: unknown[]): SharedGradeInput {
  return {
    version: 2,
    subject: typeof raw[1] === "string" ? raw[1] : "",
    gradeScale: toGradeScale(raw[2]),
    predictionModel: fromCompactPredictionModel(raw[3]),
    difficultyModel: fromCompactDifficultyModel(raw[4]),
    courseStudentCount: toNumericInput(raw[5]),
    midtermAverage: toNumericInput(raw[6]),
    midtermSd: toNumericInput(raw[7]),
    friendSamples: Array.isArray(raw[8])
      ? raw[8]
          .filter((sample): sample is unknown[] => Array.isArray(sample))
          .map((sample) => ({
            midtermScore: Number(sample[0]),
            finalScore: Number(sample[1]),
            midtermRank: Number.isFinite(Number(sample[2]))
              ? Number(sample[2])
              : undefined,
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

    if (Array.isArray(raw) && raw[0] === 2) {
      return decodeCompactSharedGradeInput(raw);
    }

    if (Array.isArray(raw)) return null;

    return {
      version: 1,
      subject: typeof raw.subject === "string" ? raw.subject : "",
      gradeScale: toGradeScale(raw.gradeScale),
      predictionModel: normalizePredictionModel(raw.predictionModel),
      difficultyModel: normalizeDifficultyModel(
        raw.difficultyModel ?? raw.predictionModel,
      ),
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
