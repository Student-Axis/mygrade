"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ReferenceArea,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  ArrowLeft,
  CheckCircle2,
  CircleAlert,
  ShieldCheck,
  Target,
} from "lucide-react";
import Link from "next/link";
import { AppFrame } from "@/components/app-frame";
import {
  ConfidenceMeter,
  Panel,
  SectionTitle,
  getConfidenceTextClass,
} from "@/components/ui";
import {
  clamp,
  getPredictionModelLabel,
  round,
  type FriendSample,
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
  if (status === "현재 점수 충족") {
    return "border-emerald-100 bg-emerald-50 text-emerald-700";
  }

  if (status === "어려움") {
    return "border-rose-100 bg-rose-50 text-rose-700";
  }

  return "border-blue-200 bg-white/70 text-blue-900";
}

function getCompositeSampleScores(samples: FriendSample[]) {
  return samples
    .map((sample) => (sample.midtermScore + sample.finalScore) / 2)
    .filter(Number.isFinite)
    .map((score) => clamp(score, 0, 100));
}

function getObservedDensity(score: number, sampleScores: number[]) {
  if (sampleScores.length === 0) return 0;

  const sortedScores = [...sampleScores].sort((a, b) => a - b);
  const gaps = sortedScores
    .slice(1)
    .map((sampleScore, index) => sampleScore - sortedScores[index])
    .filter((gap) => gap > 0);
  const medianGap = gaps.length > 0 ? gaps[Math.floor(gaps.length / 2)] : 2.5;
  const bandwidth = clamp(medianGap * 1.45, 1.8, 7.5);

  return sampleScores.reduce((sum, sampleScore) => {
    const distance = (score - sampleScore) / bandwidth;

    return sum + Math.exp(-(distance ** 2) / 2);
  }, 0);
}

export default function TargetsPage() {
  const { input, analysis } = useGradeModel();
  const usesRankModel = analysis.predictionModel === "rankBayesian";
  const confidencePercent = clamp(analysis.confidencePercent, 0, 100);
  const distributionShape = useMemo(() => {
    const sampleCompositeScores = getCompositeSampleScores(input.friendSamples);
    const rawShape = analysis.distribution.map((point, index, points) => {
      const previous = points[Math.max(0, index - 1)]?.percentile ?? point.percentile;
      const next =
        points[Math.min(points.length - 1, index + 1)]?.percentile ?? point.percentile;

      return {
        score: point.score,
        curveDensity: Math.max(0, next - previous),
        observedDensity: getObservedDensity(point.score, sampleCompositeScores),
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
      const observedDensity =
        nearbyPoints.reduce((sum, nearbyPoint) => sum + nearbyPoint.observedDensity, 0) /
        nearbyPoints.length;

      return {
        ...point,
        curveDensity,
        observedDensity,
      };
    });
    const maxCurveDensity = Math.max(
      ...smoothedShape.map((point) => point.curveDensity),
      1,
    );
    const maxObservedDensity = Math.max(
      ...smoothedShape.map((point) => point.observedDensity),
      0,
    );
    const observedWeight =
      sampleCompositeScores.length === 0
        ? 0
        : clamp(sampleCompositeScores.length / (sampleCompositeScores.length + 3), 0.34, 0.76);
    const combinedShape = smoothedShape.map((point) => {
      const curveDensity = (point.curveDensity / maxCurveDensity) * 100;
      const observedDensity =
        maxObservedDensity > 0 ? (point.observedDensity / maxObservedDensity) * 100 : 0;

      return {
        ...point,
        density:
          observedWeight > 0
            ? curveDensity * (1 - observedWeight) + observedDensity * observedWeight
            : curveDensity,
      };
    });
    const maxDensity = Math.max(...combinedShape.map((point) => point.density), 1);

    return combinedShape.map((point) => ({
      ...point,
      density: round((point.density / maxDensity) * 100, 2),
    }));
  }, [analysis.distribution, input.friendSamples]);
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

  const currentGradeRow = analysis.gradeRows.find(
    (row) => row.grade === analysis.likelyGrade,
  );

  if (!analysis.isReady) {
    return (
      <AppFrame
        title="상세 리포트"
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
    <AppFrame title="상세 리포트" subtitle={input.subject} reportsReady={analysis.isReady}>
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
                  {usesRankModel
                    ? `${analysis.rankRangeStart}~${analysis.rankRangeEnd}등 · `
                    : ""}
                  {analysis.likelyGrade}등급 가능성 {round(
                    analysis.likelyGradeProbability,
                    0,
                  )}%
                </p>
              </div>
            </div>
          </Panel>
        ) : null}

        <Panel id="targets" className="scroll-mt-28">
          <SectionTitle title="등급별 추정 컷" />
          <div className="overflow-x-auto rounded-none border border-blue-200 bg-white">
            <table className="w-full min-w-[29rem] border-collapse text-left sm:min-w-[34rem]">
              <thead className="bg-blue-50/80 text-xs font-bold text-slate-500">
                <tr>
                  <th className="px-2 py-2 sm:px-3">등급</th>
                  <th className="px-2 py-2 sm:px-3">범위</th>
                  <th className="px-2 py-2 text-right sm:px-3">추정 컷</th>
                  <th className="px-2 py-2 text-right sm:px-3">상태</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-blue-100">
                {analysis.gradeRows.map((row) => (
                  <tr key={row.grade} className="text-sm font-bold text-slate-800">
                    <td className="px-2 py-2 text-slate-950 sm:px-3">{row.grade}등급</td>
                    <td className="px-2 py-2 text-xs text-slate-500 sm:px-3">
                      누적 {row.cumulativeTopPercent}%
                      {usesRankModel ? ` · ${row.cutoffRank}등까지` : ""}
                    </td>
                    <td className="px-2 py-2 text-right text-slate-700 sm:px-3">
                      {row.cumulativeTopPercent === 100
                        ? "-"
                        : `${round(row.cutoffCompositeScore, 1)}점`}
                    </td>
                    <td className="px-2 py-2 text-right sm:px-3">
                      <span
                        className={[
                          "inline-flex h-7 items-center gap-1 rounded-none border px-2 text-[11px] font-bold",
                          statusClass(row.status),
                        ].join(" ")}
                      >
                        {row.status === "현재 점수 충족" ? (
                          <CheckCircle2 className="h-3.5 w-3.5" />
                        ) : row.status === "어려움" ? (
                          <CircleAlert className="h-3.5 w-3.5" />
                        ) : null}
                        {row.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>

        <Panel id="distribution" className="order-first scroll-mt-28">
          <div className="mb-3 flex min-w-0 flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-bold text-slate-950">역정규 점수 분위</h2>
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
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={distributionShape}
                margin={{ top: 12, right: 8, bottom: 0, left: 0 }}
              >
                <defs>
                  <linearGradient id="detailScoreDensityFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#2563eb" stopOpacity={0.38} />
                    <stop offset="62%" stopColor="#38bdf8" stopOpacity={0.16} />
                    <stop offset="100%" stopColor="#ffffff" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke="#dbeafe" strokeDasharray="4 6" vertical={false} />
                <XAxis
                  dataKey="score"
                  type="number"
                  domain={[0, 100]}
                  ticks={[0, 20, 40, 60, 80, 100]}
                  tick={{ fill: "#64748b", fontSize: 11, fontWeight: 700 }}
                  tickLine={false}
                  axisLine={{ stroke: "#bfdbfe" }}
                />
                <YAxis
                  width={34}
                  domain={[0, 100]}
                  ticks={[0, 20, 40, 60, 80, 100]}
                  tick={{ fill: "#64748b", fontSize: 10, fontWeight: 700 }}
                  tickLine={false}
                  axisLine={{ stroke: "#bfdbfe" }}
                />
                <Tooltip
                  cursor={{ stroke: "#93c5fd" }}
                  contentStyle={{
                    background: "#ffffff",
                    border: "1px solid #bfdbfe",
                    borderRadius: 8,
                    color: "#0f172a",
                    boxShadow: "0 8px 24px rgba(14,165,233,0.12)",
                  }}
                  formatter={(value) => {
                    const density = Number(value ?? 0);

                    return [`분포 높이 ${round(density, 1)}`, "점수 분포"];
                  }}
                  labelFormatter={(label, payload) => {
                    const point = payload?.[0]?.payload as
                      | { percentile?: number }
                      | undefined;
                    const topPercent = clamp(
                      100 - Number(point?.percentile ?? 0),
                      0,
                      100,
                    );
                    if (!usesRankModel) {
                      return `합산 ${round(Number(label), 1)}점 · 누적 ${round(
                        Number(point?.percentile ?? 0),
                        1,
                      )}%`;
                    }

                    const estimatedRank = Math.max(
                      1,
                      Math.min(
                        courseStudentCount,
                        Math.ceil((topPercent / 100) * courseStudentCount),
                      ),
                    );

                    return `합산 ${round(Number(label), 1)}점 · 상위 ${round(
                      topPercent,
                      1,
                    )}% · 약 ${estimatedRank}등`;
                  }}
                />
                {possibleGradeRanges.map((range) => (
                  <ReferenceArea
                    key={range.grade}
                    x1={range.from}
                    x2={range.to}
                    stroke="#1d4ed8"
                    strokeOpacity={range.grade === analysis.likelyGrade ? 0.32 : 0.12}
                    fill={range.grade === analysis.likelyGrade ? "#2563eb" : "#38bdf8"}
                    fillOpacity={clamp(0.06 + range.probability / 180, 0.08, 0.34)}
                  />
                ))}
                <ReferenceArea
                  x1={round(
                    analysis.myCompositeScore - analysis.compositeUncertaintyLower,
                    2,
                  )}
                  x2={round(
                    analysis.myCompositeScore + analysis.compositeUncertaintyUpper,
                    2,
                  )}
                  strokeOpacity={0}
                  fill="#fb7185"
                  fillOpacity={0.14}
                />
                <ReferenceLine
                  x={round(analysis.myCompositeScore, 2)}
                  stroke="#e11d48"
                  strokeWidth={3}
                  label={{
                    value: "내 위치",
                    fill: "#be123c",
                    fontSize: 12,
                    fontWeight: 800,
                    position: "insideTopRight",
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="density"
                  stroke="#1d4ed8"
                  strokeWidth={3}
                  fill="url(#detailScoreDensityFill)"
                  fillOpacity={1}
                  dot={false}
                  activeDot={{
                    r: 4,
                    fill: "#1d4ed8",
                    stroke: "#ffffff",
                    strokeWidth: 2,
                  }}
                  animationDuration={850}
                  animationEasing="ease-out"
                />
              </AreaChart>
            </ResponsiveContainer>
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
                  {usesRankModel
                    ? `${row.fromRank}등~${row.cutoffRank}등`
                    : `누적 상위 ${row.cumulativeTopPercent}%까지`}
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
    </AppFrame>
  );
}
