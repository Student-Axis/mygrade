"use client";

import { useEffect, useRef, useState } from "react";
import { FileText } from "lucide-react";
import { AppFrame } from "@/components/app-frame";
import { LoadingSplash } from "@/components/loading-splash";
import { Panel, PrimaryLink } from "@/components/ui";
import { clamp, getPredictionTargetLabel, round } from "@/lib/grade-analysis";
import { useGradeModel } from "@/lib/use-grade-model";

function useAnimatedNumber(value: number, duration = 850) {
  const [animatedValue, setAnimatedValue] = useState(0);
  const animatedValueRef = useRef(0);

  useEffect(() => {
    let animationFrame = 0;
    const startedAt = performance.now();
    const from = animatedValueRef.current;
    const difference = value - from;

    const animate = (now: number) => {
      const progress = clamp((now - startedAt) / duration, 0, 1);
      const eased = 1 - (1 - progress) ** 3;
      const nextValue = from + difference * eased;

      animatedValueRef.current = nextValue;
      setAnimatedValue(nextValue);

      if (progress < 1) {
        animationFrame = requestAnimationFrame(animate);
      }
    };

    animationFrame = requestAnimationFrame(animate);

    return () => cancelAnimationFrame(animationFrame);
  }, [duration, value]);

  return animatedValue;
}

function AnimatedPercent({
  value,
  digits = 0,
}: {
  value: number;
  digits?: number;
}) {
  const animatedValue = useAnimatedNumber(value);

  return <>{round(animatedValue, digits).toFixed(digits)}%</>;
}

function CompactProbabilityBar({ value }: { value: number }) {
  const animatedValue = useAnimatedNumber(clamp(value, 0, 100), 850);

  return (
    <div className="h-2 overflow-hidden rounded-full bg-blue-100">
      <div
        className="h-full rounded-full bg-blue-900 transition-[width]"
        style={{ width: `${clamp(animatedValue, 0, 100)}%` }}
      />
    </div>
  );
}

export default function AnalysisPage() {
  const { input, analysis, isInitialLoading } = useGradeModel();

  const confidencePercent = clamp(analysis.confidencePercent, 0, 100);
  const predictionTargetLabel = getPredictionTargetLabel(
    analysis.predictionTarget,
  );

  const scoreLabel =
    analysis.predictionTarget === "semester"
      ? "학기말 합산"
      : `${predictionTargetLabel} 점수`;

  const visibleGradeProbabilities = analysis.gradeProbabilities.filter(
    (row) => row.probability >= 0.05,
  );

  if (isInitialLoading) return <LoadingSplash />;

  if (!analysis.isReady) {
    return (
      <AppFrame
        title={`${predictionTargetLabel} 요약`}
        subtitle={input.subject || undefined}
        reportsReady={analysis.isReady}
      >
        <div className="grid min-w-0 gap-4">
          <Panel className="bg-white">
            <div className="flex items-center gap-2 text-blue-900">
              <FileText className="h-5 w-5" />
              <p className="text-sm font-bold">분석 준비</p>
            </div>

            <h2 className="mt-3 text-2xl font-bold tracking-tight text-slate-950">
              입력이 더 필요합니다
            </h2>

            <p className="mt-2 text-sm leading-6 text-slate-500">
              정확한 분석 결과를 확인하려면 아래 항목을 입력해 주세요.
            </p>

            <div className="mt-4 flex flex-wrap gap-2">
              {analysis.missingFields.map((field) => (
                <span
                  key={field}
                  className="border border-blue-200 bg-blue-50 px-3 py-2 text-sm font-bold text-blue-900"
                >
                  {field}
                </span>
              ))}
            </div>
          </Panel>

          <PrimaryLink href="/">입력 화면으로 이동</PrimaryLink>
        </div>
      </AppFrame>
    );
  }

  return (
    <AppFrame
      title={`${predictionTargetLabel} 요약`}
      subtitle={input.subject}
      reportsReady={analysis.isReady}
    >
      <div className="grid min-w-0 gap-4">
        {/* 핵심 결과 */}
        <Panel className="bg-white">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="min-w-0">
              <p className="inline-flex items-center gap-2 text-sm font-bold text-blue-900">
                <FileText className="h-4 w-4" />
                핵심 결과
              </p>

              <h2 className="mt-2 text-4xl font-bold tracking-tight text-slate-950 sm:text-5xl">
                {analysis.likelyGrade}등급
              </h2>

              <p className="mt-3 text-sm font-bold text-slate-700 sm:text-base">
                가능성 {round(analysis.likelyGradeProbability, 0)}%
                <span className="mx-2 text-slate-300">·</span>
                {scoreLabel} {round(analysis.myCompositeScore, 1)}점
              </p>

              <p className="mt-2 text-sm font-medium leading-6 text-slate-500">
                추정 등수 {analysis.rankRangeStart}~{analysis.rankRangeEnd}등
                <span className="mx-2 text-slate-300">·</span>
                포함 확률 {analysis.rankRangeConfidence}%
              </p>
            </div>

            <div className="shrink-0 border border-blue-200 bg-blue-50 px-4 py-3 text-right">
              <p className="text-xs font-bold text-blue-700">신뢰도</p>
              <p className="mt-1 text-2xl font-bold tabular-nums text-blue-900">
                <AnimatedPercent value={confidencePercent} />
              </p>
            </div>
          </div>
        </Panel>

        {/* 등급별 가능성 */}
        {visibleGradeProbabilities.length > 0 && (
          <Panel className="bg-white">
            <div className="mb-4 flex items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-slate-950">
                  등급별 가능성
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  각 등급으로 예측될 확률입니다.
                </p>
              </div>
            </div>

            <div className="grid gap-4">
              {visibleGradeProbabilities.map((row) => (
                <div key={row.grade} className="grid gap-2">
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-sm font-bold text-slate-800">
                      {row.grade}등급
                    </span>

                    <span className="text-sm font-bold tabular-nums text-blue-900">
                      <AnimatedPercent value={row.probability} digits={1} />
                    </span>
                  </div>

                  <CompactProbabilityBar value={row.probability} />
                </div>
              ))}
            </div>
          </Panel>
        )}
      </div>
    </AppFrame>
  );
}
