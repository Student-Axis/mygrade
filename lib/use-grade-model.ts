"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  analyzeGradeInput,
  DEFAULT_GRADE_INPUT,
  type GradeInput,
} from "./grade-analysis";

const STORAGE_KEY = "mygrade.input.v3";

type StoredGradeInput = Partial<GradeInput> & {
  totalStudents?: number;
  sampleInput?: string;
};

export function useGradeModel() {
  const [input, setInput] = useState<GradeInput>(DEFAULT_GRADE_INPUT);
  const loadedRef = useRef(false);

  useEffect(() => {
    let cancelled = false;

    queueMicrotask(() => {
      if (cancelled) return;

      try {
        const saved = window.localStorage.getItem(STORAGE_KEY);

        if (saved) {
          const savedInput = JSON.parse(saved) as StoredGradeInput;
          const { totalStudents, ...rest } = savedInput;

          setInput({
            ...DEFAULT_GRADE_INPUT,
            ...rest,
            courseStudentCount:
              savedInput.courseStudentCount ??
              totalStudents ??
              DEFAULT_GRADE_INPUT.courseStudentCount,
            friendFinalScores:
              savedInput.friendFinalScores ??
              (savedInput.sampleInput
                ? savedInput.sampleInput
                    .split(/[\s,]+/g)
                    .map((token) => Number(token.trim()))
                    .filter((value) => Number.isFinite(value))
                : DEFAULT_GRADE_INPUT.friendFinalScores),
          });
        }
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
  }

  return {
    input,
    setInput,
    updateInput,
    resetInput,
    analysis,
  };
}
