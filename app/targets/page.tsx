"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { ArrowLeft, FileText, MessageSquareText, X } from "lucide-react";
import Link from "next/link";
import { AppFrame } from "@/components/app-frame";
import { LoadingSplash } from "@/components/loading-splash";
import { Panel, SoftStatCard } from "@/components/ui";
import {
  PREDICTION_MODEL_OPTIONS,
  clamp,
  getPredictionModelLabel,
  getPredictionTargetLabel,
  round,
} from "@/lib/grade-analysis";
import { useGradeModel } from "@/lib/use-grade-model";

const DistributionChart = dynamic(
  () =>
    import("@/components/distribution-chart").then(
      (module) => module.DistributionChart,
    ),
  {
    ssr: false,
    loading: () => (
      <div className="h-full animate-pulse rounded-lg bg-blue-50" />
    ),
  },
);

const SURVEY_POPUP_DISMISSED_KEY = "mygrade.surveyPopup.dismissed.v1";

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

function getProbabilityStatus(probability: number, status: string) {
  if (status === "불가능") return "불가능";
  if (probability >= 60) return "매우 높은 확률";
  if (probability >= 40) return "중간 확률";
  if (probability >= 30) return "조금의 가능성";

  return "낮은 확률";
}

function probabilityStatusClass(status: string) {
  if (status === "매우 높은 확률") {
    return "border-emerald-200 bg-emerald-50 text-emerald-700";
  }

  if (status === "불가능") {
    return "border-rose-200 bg-rose-50 text-rose-700";
  }

  if (status === "중간 확률") {
    return "border-blue-200 bg-blue-50 text-blue-800";
  }

  if (status === "조금의 가능성") {
    return "border-amber-200 bg-amber-50 text-amber-700";
  }

  return "border-slate-200 bg-slate-50 text-slate-600";
}

export default function TargetsPage() {
  const { input, analysis, isInitialLoading } = useGradeModel();

  const [surveyPopupOpen, setSurveyPopupOpen] = useState(false);
  const surveyPopupEligibilityRef = useRef<boolean | null>(null);

  const confidencePercent = clamp(analysis.confidencePercent, 0, 100);

  const predictionTargetLabel = getPredictionTargetLabel(
    analysis.predictionTarget,
  );

  const scoreLabel =
    analysis.predictionTarget === "semester"
      ? "학기말 합산"
      : `${predictionTargetLabel} 점수`;

  const predictionModelDescription =
    PREDICTION_MODEL_OPTIONS.find(
      (option) => option.value === analysis.predictionModel,
    )?.description ?? "-";

  const distributionShape = useMemo(() => {
    const rawShape = analysis.distribution.map((point, index, points) => {
      const previous =
        points[Math.max(0, index - 1)]?.percentile ?? point.percentile;

      const next =
        points[Math.min(points.length - 1, index + 1)]?.percentile ??
        point.percentile;

      return {
        score: point.score,
        curveDensity: Math.max(0, next - previous),
        percentile: point.percentile,
      };
    });

    const smoothedShape = rawShape.map((point, index, points) => {
      const from = Math.max(0, index - 4);
      const to = Math.min(points.length - 1, index + 4);
      const nearbyPoints = points.slice(from, to + 1);

      const curveDensity =
        nearbyPoints.reduce(
          (sum, nearbyPoint) => sum + nearbyPoint.curveDensity,
          0,
        ) / nearbyPoints.length;

      return {
        ...point,
        curveDensity,
      };
    });

    const maxCurveDensity = Math.max(
      ...smoothedShape.map((point) => point.curveDensity),
      1,
    );

    return smoothedShape.map((point) => ({
      ...point,
      density: round((point.curveDensity / maxCurveDensity) * 100, 2),
    }));
  }, [analysis.distribution]);

  const possibleGradeRanges = useMemo(() => {
    const probabilityByGrade = new Map(
      analysis.gradeProbabilities.map((row) => [row.grade, row.probability]),
    );

    return analysis.gradeRows
      .map((row, index, rows) => {
        const previousCutoff = rows[index - 1]?.cutoffCompositeScore ?? 100;

        const probability = probabilityByGrade.get(row.grade) ?? 0;

        const from =
          row.cumulativeTopPercent === 100 ? 0 : row.cutoffCompositeScore;

        const to = row.grade === 1 ? 100 : previousCutoff;

        return {
          grade: row.grade,
          from: round(clamp(Math.min(from, to), 0, 100), 2),
          to: round(clamp(Math.max(from, to), 0, 100), 2),
          probability,
        };
      })
      .filter(
        (range) =>
          range.probability >= 5 || range.grade === analysis.likelyGrade,
      );
  }, [analysis.gradeProbabilities, analysis.gradeRows, analysis.likelyGrade]);

  const gradeProbabilityByGrade = useMemo(
    () =>
      new Map(
        analysis.gradeProbabilities.map((row) => [row.grade, row.probability]),
      ),
    [analysis.gradeProbabilities],
  );

  const currentGradeRow = analysis.gradeRows.find(
    (row) => row.grade === analysis.likelyGrade,
  );

  useEffect(() => {
    let cancelled = false;

    if (!isInitialLoading && analysis.isReady) {
      queueMicrotask(() => {
        if (cancelled) return;

        try {
          if (
            window.localStorage.getItem(SURVEY_POPUP_DISMISSED_KEY) === "true"
          ) {
            return;
          }
        } catch {
          // 저장소를 사용할 수 없으면 현재 방문의 표시 확률만 적용한다.
        }

        if (surveyPopupEligibilityRef.current === null) {
          surveyPopupEligibilityRef.current = Math.random() < 1 / 3;
        }

        if (surveyPopupEligibilityRef.current) {
          setSurveyPopupOpen(true);
        }
      });
    }

    return () => {
      cancelled = true;
    };
  }, [analysis.isReady, isInitialLoading, input.subject]);

  useEffect(() => {
    if (!surveyPopupOpen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setSurveyPopupOpen(false);
      }
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [surveyPopupOpen]);

  function dismissSurveyPopupForever() {
    try {
      window.localStorage.setItem(SURVEY_POPUP_DISMISSED_KEY, "true");
    } catch {
      // 저장소를 사용할 수 없는 환경에서는 현재 팝업만 닫는다.
    }

    setSurveyPopupOpen(false);
  }

  if (isInitialLoading) return <LoadingSplash />;

  if (!analysis.isReady) {
    return (
      <AppFrame
        title={`${predictionTargetLabel} 상세`}
        subtitle={input.subject || undefined}
        reportsReady={analysis.isReady}
      >
        <div className="grid min-w-0 gap-6 sm:gap-5">
          <Panel className="bg-white">
            <div className="flex items-center gap-2 text-blue-900">
              <FileText className="h-5 w-5" />
              <p className="text-sm font-bold">분석 준비</p>
            </div>

            <h2 className="mt-3 text-2xl font-bold tracking-tight text-slate-950">
              입력이 더 필요합니다
            </h2>

            <p className="mt-2 text-sm leading-6 text-slate-500">
              상세 분석 결과를 확인하려면 아래 항목을 입력해 주세요.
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

          <Link
            href="/"
            className="inline-flex h-12 w-full items-center justify-center gap-2 bg-blue-900 px-4 text-base font-bold text-white shadow-sm transition hover:bg-blue-800"
          >
            <ArrowLeft className="h-5 w-5" />
            입력 화면으로 이동
          </Link>
        </div>
      </AppFrame>
    );
  }

  const courseStudentCount =
    typeof input.courseStudentCount === "number"
      ? input.courseStudentCount
      : Math.max(analysis.rankRangeEnd, analysis.rank);

  const topPercentStart = round(
    (analysis.rankRangeStart / courseStudentCount) * 100,
    1,
  );

  const topPercentEnd = round(
    (analysis.rankRangeEnd / courseStudentCount) * 100,
    1,
  );

  return (
    <AppFrame
      title={`${predictionTargetLabel} 상세`}
      subtitle={input.subject}
      reportsReady={analysis.isReady}
    >
      <div className="grid min-w-0 gap-6 sm:gap-5">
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

        {/* 현재 점수 위치 */}
        {currentGradeRow ? (
          <Panel className="bg-white">
            <div className="space-y-5 sm:space-y-4">
              <div>
                <h2 className="text-base font-bold text-slate-950">
                  현재 점수 위치
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  입력한 점수를 기준으로 산출한 예상 결과입니다.
                </p>
              </div>

              <div className="grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-2">
                <SoftStatCard color="blue">
                  <div className="min-w-0">
                    <p className="text-xs font-medium opacity-70">
                      {scoreLabel}
                    </p>
                    <p className="mt-1 text-xl font-black tabular-nums">
                      {round(analysis.myCompositeScore, 1)}점
                    </p>
                  </div>
                </SoftStatCard>

                <SoftStatCard color="blue">
                  <div className="min-w-0">
                    <p className="text-xs font-medium opacity-70">예상 등수</p>
                    <p className="mt-1 text-xl font-black tabular-nums">
                      {analysis.rankRangeStart}~{analysis.rankRangeEnd}등
                    </p>
                    <p className="mt-1 text-xs opacity-70">
                      ±{analysis.rankError}등 · 포함 확률{" "}
                      {analysis.rankRangeConfidence}%
                    </p>
                  </div>
                </SoftStatCard>

                <SoftStatCard color="blue">
                  <div className="min-w-0">
                    <p className="text-xs font-medium opacity-70">예상 등급</p>
                    <p className="mt-1 text-xl font-black">
                      {analysis.likelyGrade}등급
                    </p>
                    <p className="mt-1 text-xs opacity-70">
                      가능성 {round(analysis.likelyGradeProbability, 0)}%
                    </p>
                  </div>
                </SoftStatCard>

                <SoftStatCard color="blue">
                  <div className="min-w-0">
                    <p className="text-xs font-medium opacity-70">
                      전체 수강생 기준
                    </p>
                    <p className="mt-1 text-xl font-black tabular-nums">
                      상위 {topPercentStart}~{topPercentEnd}%
                    </p>
                  </div>
                </SoftStatCard>
              </div>
            </div>
          </Panel>
        ) : null}

        {/* 점수 분포 */}
        <Panel id="distribution" className="scroll-mt-28 bg-white">
          <div className="mb-5 flex min-w-0 flex-wrap items-center justify-between gap-3 sm:mb-4">
            <div>
              <h2 className="text-base font-bold text-slate-950">
                {predictionTargetLabel} 점수 분포
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                점수대별 분포와 예상 등급 구간입니다.
              </p>
            </div>

            <span className="border border-blue-100 bg-blue-50 px-2.5 py-1 text-xs font-bold text-blue-900">
              {getPredictionModelLabel(analysis.predictionModel)}
            </span>
          </div>

          <div className="mb-5 flex flex-wrap gap-2 sm:mb-4">
            {possibleGradeRanges.map((range) => (
              <span
                key={range.grade}
                className="inline-flex min-h-7 items-center border border-blue-200 bg-blue-50 px-2.5 py-1 text-xs font-bold text-blue-900"
              >
                {range.grade}등급 {round(range.probability, 1)}%
              </span>
            ))}
          </div>

          <div className="h-64 min-w-0 overflow-hidden">
            <DistributionChart
              data={distributionShape}
              ranges={possibleGradeRanges}
              courseStudentCount={courseStudentCount}
              likelyGrade={analysis.likelyGrade}
              scoreLabel={scoreLabel}
              myCompositeScore={analysis.myCompositeScore}
              uncertaintyLower={analysis.compositeUncertaintyLower}
              uncertaintyUpper={analysis.compositeUncertaintyUpper}
            />
          </div>
        </Panel>

        {/* 분석 정보 */}
        <Panel id="method" className="scroll-mt-28 bg-white">
          <div className="space-y-5 sm:space-y-4">
            <div>
              <h2 className="text-base font-bold text-slate-950">분석 정보</h2>
              <p className="mt-1 text-sm text-slate-500">
                분석에 사용된 표본과 예측 모델입니다.
              </p>
            </div>

            <div className="grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-2">
              <SoftStatCard color="blue">
                <div className="min-w-0">
                  <p className="text-xs font-medium opacity-70">표본 수</p>
                  <p className="mt-1 text-xl font-black">
                    {analysis.sampleSize}명
                  </p>
                </div>
              </SoftStatCard>

              {analysis.estimatedFinalAverageFromCumulative50Cutoff !== null ? (
                <SoftStatCard color="blue">
                  <div className="min-w-0">
                    <p className="text-xs font-medium opacity-70">
                      기말 평균 추정
                    </p>
                    <p className="mt-1 text-xl font-black">
                      {round(
                        analysis.estimatedFinalAverageFromCumulative50Cutoff,
                        1,
                      )}
                      점
                    </p>
                  </div>
                </SoftStatCard>
              ) : analysis.predictionTarget !== "semester" ? (
                <SoftStatCard color="blue">
                  <div className="min-w-0">
                    <p className="text-xs font-medium opacity-70">
                      {predictionTargetLabel} 평균 추정
                    </p>
                    <p className="mt-1 text-xl font-black">
                      {round(analysis.sampleMean, 1)}점
                    </p>
                  </div>
                </SoftStatCard>
              ) : null}

              <SoftStatCard color="blue">
                <div className="min-w-0">
                  <p className="text-xs font-medium opacity-70">추정 모델</p>
                  <p className="mt-1 break-keep text-base font-bold">
                    {getPredictionModelLabel(analysis.predictionModel)}
                  </p>
                </div>
              </SoftStatCard>

              <SoftStatCard color="blue">
                <div className="min-w-0">
                  <p className="text-xs font-medium opacity-70">추정 방식</p>
                  <p className="mt-1 break-keep text-sm font-bold leading-snug">
                    {predictionModelDescription}
                  </p>
                </div>
              </SoftStatCard>
            </div>
          </div>
        </Panel>

        {/* 등급별 추정 컷 */}
        <Panel id="targets" className="scroll-mt-28 bg-white">
          <div className="space-y-5 sm:space-y-4">
            <div>
              <h2 className="text-base font-bold text-slate-950">
                등급별 추정 컷
              </h2>
              <p className="mt-1 text-sm leading-6 text-slate-500">
                중앙 추정 점수이며, 괄호 안은 75% 기준 오차입니다.
              </p>
            </div>

            <div className="grid gap-3">
              {analysis.gradeRows.map((row) => (
                <SoftStatCard key={row.grade} color="blue">
                  <div className="flex w-full min-w-0 items-center justify-between gap-3">
                    <div className="min-w-0">
                      <span className="text-lg font-black">
                        {row.grade}등급
                      </span>
                      <span className="ml-2 text-xs opacity-60">
                        상위 {row.cumulativeTopPercent}%
                      </span>
                    </div>

                    <div className="shrink-0 text-right">
                      <p className="text-lg font-black tabular-nums">
                        {row.cumulativeTopPercent === 100
                          ? "-"
                          : `${round(row.cutoffCompositeScore, 1)}점`}
                      </p>

                      {row.cumulativeTopPercent !== 100 && (
                        <p className="text-xs opacity-60">
                          ±{round(analysis.cutoffScoreError, 1)}점
                        </p>
                      )}
                    </div>
                  </div>
                </SoftStatCard>
              ))}
            </div>
          </div>
        </Panel>

        {/* 등급별 확률 */}
        <Panel id="probabilities" className="scroll-mt-28 bg-white">
          <div className="space-y-5">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-base font-bold text-slate-950">
                  나의 등급별 확률
                </h2>

                <span className="border border-blue-200 bg-blue-50 px-2 py-0.5 text-[10px] font-bold tracking-wide text-blue-900">
                  PREDICTION
                </span>
              </div>

              <p className="mt-2 text-sm leading-6 text-slate-500">
                표본과 점수 변동에 따른 등수 오차를 반영한 추정 확률입니다.
              </p>
            </div>

            <div className="grid gap-3">
              {analysis.gradeRows.map((row) => {
                const probability = gradeProbabilityByGrade.get(row.grade) ?? 0;

                const probabilityStatus = getProbabilityStatus(
                  probability,
                  row.status,
                );

                const isLikelyGrade = row.grade === analysis.likelyGrade;

                return (
                  <div
                    key={row.grade}
                    className={`relative overflow-hidden rounded-xl border p-4 transition-colors ${
                      isLikelyGrade
                        ? "border-blue-300 bg-blue-50/70"
                        : "border-slate-200 bg-slate-50/60"
                    }`}
                  >
                    {isLikelyGrade && (
                      <span className="absolute right-0 top-0 rounded-bl-lg bg-blue-900 px-3 py-1.5 text-[10px] font-bold text-white">
                        예상 등급
                      </span>
                    )}

                    <div className="flex min-w-0 items-center justify-between gap-3">
                      <div className="flex min-w-0 items-center gap-3">
                        <span
                          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-sm font-black ${
                            isLikelyGrade
                              ? "bg-blue-900 text-white"
                              : "border border-slate-200 bg-white text-slate-700"
                          }`}
                        >
                          {row.grade}
                        </span>

                        <div className="min-w-0">
                          <p className="text-sm font-bold text-slate-900">
                            {row.grade}등급
                          </p>

                          <span
                            className={`mt-1 inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-bold ${probabilityStatusClass(
                              probabilityStatus,
                            )}`}
                          >
                            {probabilityStatus}
                          </span>
                        </div>
                      </div>

                      <p
                        className={`shrink-0 text-2xl font-black tabular-nums ${
                          isLikelyGrade ? "text-blue-900" : "text-slate-800"
                        }`}
                      >
                        <AnimatedPercent value={probability} />
                      </p>
                    </div>

                    <div className="mt-4 h-2.5 overflow-hidden rounded-full bg-white">
                      <div
                        className={`h-full rounded-full transition-[width] duration-700 ${
                          isLikelyGrade ? "bg-blue-900" : "bg-blue-400"
                        }`}
                        style={{
                          width: `${clamp(probability, 0, 100)}%`,
                        }}
                      />
                    </div>

                    <div className="mt-2 flex items-center justify-between text-[11px] font-medium text-slate-400">
                      <span>예측 확률</span>
                      <span>{round(probability, 1)} / 100</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </Panel>
      </div>

      {/* 설문 팝업 */}
      {surveyPopupOpen ? (
        <div className="fixed inset-0 z-[80] flex items-end justify-center bg-slate-950/40 p-3 backdrop-blur-[2px] sm:items-center sm:p-5">
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="survey-popup-title"
            className="w-full max-w-md border border-blue-200 bg-white p-5 shadow-[0_24px_70px_rgba(15,23,42,0.3)] sm:p-6"
          >
            <div className="flex items-start justify-between gap-3">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center bg-blue-900 text-white">
                <MessageSquareText className="h-5 w-5" />
              </span>

              <button
                type="button"
                aria-label="설문 안내 닫기"
                onClick={() => setSurveyPopupOpen(false)}
                className="flex h-10 w-10 shrink-0 items-center justify-center border border-blue-100 bg-blue-50 text-blue-900 transition hover:bg-blue-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <h2
              id="survey-popup-title"
              className="mt-5 break-keep text-2xl font-bold tracking-tight text-slate-950"
            >
              예측 결과는 어떠셨나요?
            </h2>

            <p className="mt-2 break-keep text-sm font-medium leading-6 text-slate-600">
              {input.subject} 예상 결과에 대한 만족도를 남기고, 실제 등급이
              발표되면 예측과 비교해 보세요.
            </p>

            <div className="mt-6 grid gap-2">
              <Link
                href="/survey"
                className="inline-flex h-12 items-center justify-center gap-2 bg-blue-900 px-5 text-base font-bold text-white shadow-sm transition hover:bg-blue-800"
              >
                <MessageSquareText className="h-5 w-5" />
                설문하기
              </Link>

              <button
                type="button"
                onClick={() => setSurveyPopupOpen(false)}
                className="h-11 border border-blue-200 bg-white px-4 text-sm font-bold text-blue-900 transition hover:bg-blue-50"
              >
                나중에 하기
              </button>

              <button
                type="button"
                onClick={dismissSurveyPopupForever}
                className="h-10 px-4 text-xs font-bold text-slate-500 transition hover:bg-slate-50 hover:text-slate-800"
              >
                다시 보지 않기
              </button>
            </div>
          </section>
        </div>
      ) : null}
    </AppFrame>
  );
}
