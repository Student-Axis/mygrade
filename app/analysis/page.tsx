"use client";

import { useEffect, useRef, useState } from "react";
import { FileText, ShieldCheck } from "lucide-react";
import { AppFrame } from "@/components/app-frame";
import {
  ConfidenceMeter,
  Panel,
  PrimaryLink,
  StatTile,
  getConfidenceTextClass,
} from "@/components/ui";
import {
  clamp,
  getDifficultyModelLabel,
  getPredictionModelLabel,
  round,
} from "@/lib/grade-analysis";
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
    <div className="h-2 overflow-hidden rounded-none bg-blue-50">
      <div
        className="h-full rounded-none bg-blue-900"
        style={{ width: `${clamp(animatedValue, 0, 100)}%` }}
      />
    </div>
  );
}

export default function AnalysisPage() {
  const { input, analysis } = useGradeModel();
  const usesRankModel = analysis.predictionModel === "rankBayesian";
  const confidencePercent = clamp(analysis.confidencePercent, 0, 100);
  const topProbabilities = [...analysis.gradeProbabilities]
    .sort((a, b) => b.probability - a.probability)
    .slice(0, 3);

  if (!analysis.isReady) {
    return (
      <AppFrame
        title="요약 리포트"
        subtitle={input.subject || undefined}
        reportsReady={analysis.isReady}
      >
        <div className="grid gap-4">
          <Panel className="bg-white/80">
            <h2 className="text-3xl font-bold tracking-normal text-slate-950">
              입력 필요
            </h2>
            <div className="mt-4 flex flex-wrap gap-2">
              {analysis.missingFields.map((field) => (
                <span
                  key={field}
                  className="rounded-none border border-blue-200 bg-white px-3 py-1.5 text-sm font-bold text-blue-900"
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
    <AppFrame title="요약 리포트" subtitle={input.subject} reportsReady={analysis.isReady}>
      <div className="grid gap-4">
        <Panel className="bg-white/80">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="inline-flex items-center gap-1.5 text-sm font-bold text-blue-900">
                <FileText className="h-4 w-4" />
                핵심 결과
              </p>
              <p className="mt-1 text-4xl font-bold tracking-normal text-slate-950 sm:text-5xl">
                {analysis.likelyGrade}등급
              </p>
              <p className="mt-2 text-base font-bold text-slate-600">
                가능성 {round(analysis.likelyGradeProbability, 0)}% · 합산{" "}
                {round(analysis.myCompositeScore, 1)}점
              </p>
              {usesRankModel ? (
                <p className="mt-1 text-sm font-bold text-slate-500">
                  추정 등수 {analysis.rankRangeStart}~{analysis.rankRangeEnd}등
                </p>
              ) : null}
            </div>
            <div className="rounded-none border border-rose-100 bg-white px-3 py-2 text-right shadow-sm">
              <p className="text-xs font-bold text-rose-500">신뢰도</p>
              <p className="text-2xl font-bold text-rose-600">
                <AnimatedPercent value={confidencePercent} />
              </p>
            </div>
          </div>

          <div className="mt-5 rounded-none border border-blue-200 bg-white p-3">
            <div className="mb-2 flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-sm font-bold text-blue-900">
                <ShieldCheck className="h-4 w-4" />
                리포트 신뢰도
              </span>
              <span
                className={[
                  "text-sm font-bold",
                  getConfidenceTextClass(confidencePercent),
                ].join(" ")}
              >
                <AnimatedPercent value={confidencePercent} />
              </span>
            </div>
            <ConfidenceMeter value={confidencePercent} animated />
          </div>
        </Panel>

        <div className="grid grid-cols-2 gap-3">
          <StatTile label="표본 수" value={`${analysis.sampleSize}명`} />
          <StatTile
            label="기말 평균 추정"
            value={`${round(analysis.sampleMean, 1)}점`}
            tone="slate"
          />
          <StatTile
            label="추정 방식"
            value={getPredictionModelLabel(analysis.predictionModel)}
            tone="green"
          />
          <StatTile
            label="시험 가정"
            value={getDifficultyModelLabel(analysis.difficultyModel)}
            tone="rose"
          />
        </div>

        <Panel>
          <div className="mb-3 flex items-center justify-between gap-3">
            <h2 className="text-base font-bold text-slate-950">추정 등급 분포</h2>
            <span className="text-xs font-bold text-slate-400">
              상위 3개
            </span>
          </div>
          <div className="grid gap-2">
            {topProbabilities.map((row) => (
              <div key={row.grade} className="grid gap-1.5">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-sm font-bold text-slate-800">
                    {row.grade}등급
                  </span>
                  <span className="text-sm font-bold text-blue-900">
                    <AnimatedPercent value={row.probability} digits={1} />
                  </span>
                </div>
                <CompactProbabilityBar value={row.probability} />
              </div>
            ))}
          </div>
        </Panel>

        <PrimaryLink href="/targets">상세 리포트 보기</PrimaryLink>
      </div>
    </AppFrame>
  );
}
