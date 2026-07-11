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
  version: 1;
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

export function encodeSharedGradeInput(input: GradeInput) {
  return encodeBase64Url(JSON.stringify(pickSharedGradeInput(input)));
}

export function decodeSharedGradeInput(encoded: string): SharedGradeInput | null {
  try {
    const raw = JSON.parse(decodeBase64Url(encoded)) as Record<string, unknown>;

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

  url.searchParams.set("share", encodeSharedGradeInput(input));

  return url.toString();
}
