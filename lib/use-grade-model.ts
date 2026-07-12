"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  analyzeGradeInput,
  DEFAULT_GRADE_INPUT,
  normalizeDifficultyModel,
  normalizePredictionModel,
  type GradeInput,
} from "./grade-analysis";
import { decodeSharedGradeInput } from "./grade-share";

const STORAGE_KEY = "mygrade.input.v4";
const SHARED_SAMPLES_HIDDEN_KEY = "mygrade.sharedSamplesHidden.v1";

type StoredGradeInput = Partial<GradeInput> & {
  totalStudents?: number;
  sampleInput?: string;
  friendFinalScores?: number[];
};

export function useGradeModel() {
  const [input, setInput] = useState<GradeInput>(DEFAULT_GRADE_INPUT);
  const [shareImported, setShareImported] = useState(false);
  const [sharedSamplesHidden, setSharedSamplesHidden] = useState(false);
  const loadedRef = useRef(false);

  useEffect(() => {
    let cancelled = false;

    queueMicrotask(() => {
      if (cancelled) return;

      try {
        const saved = window.localStorage.getItem(STORAGE_KEY);
        const hiddenSaved = window.localStorage.getItem(SHARED_SAMPLES_HIDDEN_KEY);
        const searchParams = new URLSearchParams(window.location.search);
        const sharedData = searchParams.get("s") ?? searchParams.get("share");
        const sharedInput = sharedData ? decodeSharedGradeInput(sharedData) : null;
        let nextInput = DEFAULT_GRADE_INPUT;

        setSharedSamplesHidden(hiddenSaved === "true");

        if (saved) {
          const savedInput = JSON.parse(saved) as StoredGradeInput;
          const { totalStudents, ...rest } = savedInput;

          nextInput = {
            ...DEFAULT_GRADE_INPUT,
            ...rest,
            predictionModel: normalizePredictionModel(savedInput.predictionModel),
            difficultyModel: normalizeDifficultyModel(
              savedInput.difficultyModel ?? savedInput.predictionModel,
            ),
            courseStudentCount:
              savedInput.courseStudentCount ??
              totalStudents ??
              DEFAULT_GRADE_INPUT.courseStudentCount,
            friendSamples:
              savedInput.friendSamples ?? DEFAULT_GRADE_INPUT.friendSamples,
          };
        }

        if (sharedInput) {
          nextInput = {
            ...nextInput,
            subject: sharedInput.subject,
            gradeScale: sharedInput.gradeScale,
            predictionModel: sharedInput.predictionModel,
            difficultyModel: sharedInput.difficultyModel,
            courseStudentCount: sharedInput.courseStudentCount,
            midtermAverage: sharedInput.midtermAverage,
            midtermSd: sharedInput.midtermSd,
            friendSamples: sharedInput.friendSamples,
          };
          setShareImported(true);
          setSharedSamplesHidden(true);
          window.localStorage.setItem(SHARED_SAMPLES_HIDDEN_KEY, "true");
          window.history.replaceState(null, "", window.location.pathname);
        }

        setInput(nextInput);
      } catch {
        setInput(DEFAULT_GRADE_INPUT);
      } finally {
        loadedRef.current = true;
      }
    });

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!loadedRef.current) return;

    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(input));
  }, [input]);

  const analysis = useMemo(() => analyzeGradeInput(input), [input]);

  function updateInput<Key extends keyof GradeInput>(key: Key, value: GradeInput[Key]) {
    setInput((current) => ({ ...current, [key]: value }));
  }

  function resetInput() {
    setInput(DEFAULT_GRADE_INPUT);
    setSharedSamplesHidden(false);
    window.localStorage.removeItem(SHARED_SAMPLES_HIDDEN_KEY);
  }

  return {
    input,
    setInput,
    updateInput,
    resetInput,
    analysis,
    shareImported,
    sharedSamplesHidden,
  };
}
