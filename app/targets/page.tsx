"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import {
  ArrowLeft,
  CheckCircle2,
  CircleAlert,
  MessageSquareText,
  ShieldCheck,
  Target,
  X,
} from "lucide-react";
import Link from "next/link";
import { AppFrame } from "@/components/app-frame";
import { LoadingSplash } from "@/components/loading-splash";
import {
  ConfidenceMeter,
  Panel,
  SectionTitle,
  StatTile,
  getConfidenceTextClass,
} from "@/components/ui";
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
    loading: () => <div className="h-full animate-pulse bg-blue-50/70" />,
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

function AnimatedPercentBar({ value }: { value: number }) {
  const animatedValue = useAnimatedNumber(clamp(value, 0, 100), 950);

  return (
    <div className="h-2 overflow-hidden rounded-none bg-white">
      <div
        className="h-full rounded-none bg-blue-900"
        style={{ width: `${clamp(animatedValue, 0, 100)}%` }}
      />
    </div>
  );
}

function statusClass(status: string) {
  if (status === "매우 높은 확률") {
    return "border-emerald-100 bg-emerald-50 text-emerald-700";
  }

  if (status === "불가능") {
    return "border-rose-100 bg-rose-50 text-rose-700";
  }

  if (status === "중간 확률") {
    return "border-blue-100 bg-blue-50 text-blue-800";
  }

  if (status === "조금의 가능성") {
    return "border-amber-200 bg-amber-50 text-amber-700";
  }

  return "border-amber-200 bg-amber-50 text-amber-700";
}

function getProbabilityStatus(probability: number, status: string) {
  if (status === "불가능") return "불가능";
  if (probability >= 60) return "매우 높은 확률";
  if (probability >= 40) return "중간 확률";
  if (probability >= 30) return "조금의 가능성";

  return "낮은 확률";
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
      const previous = points[Math.max(0, index - 1)]?.percentile ?? point.percentile;
      const next =
        points[Math.min(points.length - 1, index + 1)]?.percentile ?? point.percentile;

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
        nearbyPoints.reduce((sum, nearbyPoint) => sum + nearbyPoint.curveDensity, 0) /
        nearbyPoints.length;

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
        const from = row.cumulativeTopPercent === 100 ? 0 : row.cutoffCompositeScore;
        const to = row.grade === 1 ? 100 : previousCutoff;

        return {
          grade: row.grade,
          from: round(clamp(Math.min(from, to), 0, 100), 2),
          to: round(clamp(Math.max(from, to), 0, 100), 2),
          probability,
        };
      })
      .filter((range) => range.probability >= 5 || range.grade === analysis.likelyGrade);
  }, [
    analysis.gradeProbabilities,
    analysis.gradeRows,
    analysis.likelyGrade,
  ]);
  const gradeProbabilityByGrade = useMemo(
    () => new Map(analysis.gradeProbabilities.map((row) => [row.grade, row.probability])),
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

        if (surveyPopupEligibilityRef.current) setSurveyPopupOpen(true);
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
      if (event.key === "Escape") setSurveyPopupOpen(false);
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
          <Link
            href="/"
            className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-none bg-blue-900 px-4 text-base font-bold text-white shadow-sm transition hover:bg-blue-800"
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

  return (
    <AppFrame
      title={`${predictionTargetLabel} 상세`}
      subtitle={input.subject}
      reportsReady={analysis.isReady}
    >
      <div className="grid gap-4">
        {currentGradeRow ? (
          <Panel>
            <div className="flex items-start gap-3">
              <span className="flex h-11 w-11 items-center justify-center rounded-none bg-blue-900 text-white">
                <Target className="h-5 w-5" />
              </span>
              <div className="min-w-0">
                <p className="text-sm font-bold text-blue-900">현재 점수 위치</p>
                <p className="break-keep text-base font-bold leading-snug text-slate-950 sm:text-lg">
                  {scoreLabel} {round(analysis.myCompositeScore, 1)}점 ·{" "}
                  {analysis.rankRangeStart}~{analysis.rankRangeEnd}등
                  (±{analysis.rankError}등 · 포함 확률 {analysis.rankRangeConfidence}%) ·{" "}
                  {analysis.likelyGrade}등급 가능성 {round(
                    analysis.likelyGradeProbability,
                    0,
                  )}%
                </p>
              </div>
            </div>
          </Panel>
        ) : null}

        <Panel id="method" className="scroll-mt-28">
          <SectionTitle title="분석 정보" />
          <div className="grid grid-cols-2 gap-3">
            <StatTile label="표본 수" value={`${analysis.sampleSize}명`} />
            {analysis.estimatedFinalAverageFromCumulative50Cutoff !== null ? (
              <StatTile
                label="기말 평균 추정"
                value={`${round(
                  analysis.estimatedFinalAverageFromCumulative50Cutoff,
                  1,
                )}점`}
                tone="slate"
              />
            ) : analysis.predictionTarget !== "semester" ? (
              <StatTile
                label={`${predictionTargetLabel} 평균 추정`}
                value={`${round(analysis.sampleMean, 1)}점`}
                tone="slate"
              />
            ) : null}
            <StatTile
              label="추정 모델"
              value={getPredictionModelLabel(analysis.predictionModel)}
              tone="green"
            />
            <StatTile
              label="추정 방식"
              value={predictionModelDescription}
              tone="rose"
            />
          </div>
        </Panel>

        <Panel id="targets" className="scroll-mt-28">
          <SectionTitle title="등급별 추정 컷 (중앙값 기준)" />
          <p className="mb-3 text-sm font-semibold leading-6 text-slate-600">
            추정 컷은 현재 입력값의 중앙 추정치입니다.{" "}
            {analysis.predictionTarget === "semester"
              ? "학기말 예측의 중앙 추정 값은 중간고사와 기말고사 점수를 50%씩 반영한 평균 점수입니다. "
              : ""}
            괄호 안에는 75% 기준 점수 오차를 표시합니다. 아래 가능성은 표본과 점수
            변동에 따른 등수 오차까지 반영하므로, 컷을 넘더라도 다른 등급의 가능성이
            더 높게 나타날 수 있습니다.
          </p>
          <div className="overflow-x-auto rounded-none border border-blue-200 bg-white">
            <table className="w-full min-w-[36rem] border-collapse text-left sm:min-w-[40rem]">
              <thead className="bg-blue-50/80 text-xs font-bold text-slate-500">
                <tr>
                  <th className="px-2 py-2 sm:px-3">등급</th>
                  <th className="px-2 py-2 sm:px-3">범위</th>
                  <th className="px-2 py-2 text-right sm:px-3">
                    중앙 추정 컷 (±오차)
                  </th>
                  <th className="px-2 py-2 text-right sm:px-3">등급 가능성</th>
                  <th className="px-2 py-2 text-right sm:px-3">가능성 판정</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-blue-100">
                {analysis.gradeRows.map((row) => {
                  const probability = gradeProbabilityByGrade.get(row.grade) ?? 0;
                  const probabilityStatus = getProbabilityStatus(
                    probability,
                    row.status,
                  );

                  return (
                    <tr key={row.grade} className="text-sm font-bold text-slate-800">
                      <td className="px-2 py-2 text-slate-950 sm:px-3">{row.grade}등급</td>
                      <td className="px-2 py-2 text-xs text-slate-500 sm:px-3">
                        비율 {row.ratioPercent}% · 누적 {row.cumulativeTopPercent}%
                        {` · ${row.cutoffRank}등까지`}
                      </td>
                      <td className="px-2 py-2 text-right text-slate-700 sm:px-3">
                        {row.cumulativeTopPercent === 100
                          ? "-"
                          : `${round(row.cutoffCompositeScore, 1)}점 (±${round(
                              analysis.cutoffScoreError,
                              1,
                            )}점)`}
                      </td>
                      <td className="px-2 py-2 text-right text-blue-900 sm:px-3">
                        {round(probability, 0)}%
                      </td>
                      <td className="px-2 py-2 text-right sm:px-3">
                        <span
                          className={[
                            "inline-flex h-7 items-center gap-1 rounded-none border px-2 text-[11px] font-bold",
                            statusClass(probabilityStatus),
                          ].join(" ")}
                        >
                          {probabilityStatus === "매우 높은 확률" ? (
                            <CheckCircle2 className="h-3.5 w-3.5" />
                          ) : probabilityStatus === "불가능" ? (
                            <CircleAlert className="h-3.5 w-3.5" />
                          ) : probabilityStatus === "중간 확률" ? (
                            <ShieldCheck className="h-3.5 w-3.5" />
                          ) : null}
                          {probabilityStatus}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Panel>

        <Panel id="distribution" className="order-first scroll-mt-28">
          <div className="mb-3 flex min-w-0 flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-bold text-slate-950">
              {predictionTargetLabel} 점수 분포
            </h2>
            <span className="text-xs font-bold text-slate-400">
              {getPredictionModelLabel(analysis.predictionModel)}
            </span>
          </div>
          <div className="mb-3 flex flex-wrap gap-1.5">
            {possibleGradeRanges.map((range) => (
              <span
                key={range.grade}
                className="inline-flex h-7 items-center rounded-none border border-blue-200 bg-blue-50 px-2 text-xs font-bold text-blue-900"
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

        <Panel id="probability" className="scroll-mt-28">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-950">등급 확률</h2>
            <span className="text-xs font-bold text-slate-400">
              {getPredictionModelLabel(analysis.predictionModel)}
            </span>
          </div>
          <div className="grid gap-2">
            {analysis.gradeProbabilities.map((row) => (
              <div key={row.grade} className="grid gap-1.5">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-sm font-bold text-slate-800">
                    {row.grade}등급
                  </span>
                  <span className="text-sm font-bold text-blue-900">
                    <AnimatedPercent value={row.probability} digits={1} />
                  </span>
                </div>
                <AnimatedPercentBar value={row.probability} />
                <p className="text-xs font-bold text-slate-400">
                  {`배정 ${row.ratioPercent}% · ${row.fromRank}등~${row.cutoffRank}등`}
                </p>
              </div>
            ))}
          </div>
        </Panel>

        <Panel>
          <div className="mb-2 flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-sm font-bold text-blue-900">
              <ShieldCheck className="h-4 w-4" />
              신뢰도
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
        </Panel>

        <Link
          href="/analysis"
          className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-none border border-blue-200 bg-white px-4 text-base font-bold text-blue-900 shadow-sm transition hover:bg-white/70"
        >
          <ArrowLeft className="h-5 w-5" />
          요약 리포트로 돌아가기
        </Link>
      </div>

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
              className="mt-5 break-keep text-2xl font-bold text-slate-950"
            >
              예측 결과는 어떠셨나요?
            </h2>
            <p className="mt-2 break-keep text-sm font-semibold leading-6 text-slate-600">
              {input.subject} 예상 결과에 대한 만족도를 남기고, 실제 등급이
              발표되면 예측과 비교해 보세요.
            </p>

            <div className="mt-6 grid gap-2">
              <Link
                href="/survey"
                className="inline-flex h-12 items-center justify-center gap-2 bg-blue-900 px-5 text-base font-bold text-white shadow-[0_10px_24px_rgba(30,58,138,0.24)] transition hover:bg-blue-800"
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
