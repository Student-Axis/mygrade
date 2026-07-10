"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ReferenceArea,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { AlertTriangle, ShieldCheck } from "lucide-react";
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

export default function AnalysisPage() {
  const { input, analysis, sharedSamplesHidden } = useGradeModel();

  if (!analysis.isReady) {
    return (
      <AppFrame title="분석 결과" subtitle={input.subject || undefined}>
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

  const courseStudentCount =
    typeof input.courseStudentCount === "number"
      ? input.courseStudentCount
      : Math.max(analysis.rankRangeEnd, analysis.rank);

  return (
    <AppFrame title="분석 결과" subtitle={input.subject}>
      <div className="grid gap-4">
        <Panel className="bg-white/80">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-sm font-bold text-blue-900">예상 최종 등수 범위</p>
              <p className="mt-1 text-4xl font-bold tracking-normal text-slate-950 sm:text-5xl">
                {analysis.rankRangeStart}~{analysis.rankRangeEnd}등
              </p>
              <p className="mt-2 text-base font-bold text-slate-600">
                상위 {round(analysis.rankRangeTopPercentStart, 1)}~
                {round(analysis.rankRangeTopPercentEnd, 1)}% · {analysis.likelyGrade}등급{" "}
                {round(analysis.likelyGradeProbability, 0)}%
              </p>
              <p className="mt-1 text-sm font-bold text-slate-500">
                중심 추정 {analysis.rank}등
              </p>
              {analysis.observedHigherCount > 0 ? (
                <p className="mt-1 text-sm font-bold text-blue-900">
                  표본상 나보다 높은 {analysis.observedHigherCount}명 반영
                </p>
              ) : null}
            </div>
            <div className="rounded-none border border-rose-100 bg-white px-3 py-2 text-right shadow-sm">
              <p className="text-xs font-bold text-rose-500">범위 확률</p>
              <p className="text-2xl font-bold text-rose-600">
                {analysis.rankRangeConfidence}%
              </p>
            </div>
          </div>

          <div className="mt-5 rounded-none border border-blue-200 bg-white p-3">
            <div className="mb-2 flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-sm font-bold text-blue-900">
                <ShieldCheck className="h-4 w-4" />
                신뢰도
              </span>
              <span
                className={[
                  "text-sm font-bold",
                  getConfidenceTextClass(analysis.confidencePercent),
                ].join(" ")}
              >
                {Math.round(analysis.confidencePercent)}%
              </span>
            </div>
            <ConfidenceMeter value={analysis.confidencePercent} />
          </div>
        </Panel>

        <Panel>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-950">예측 점수 분위</h2>
            <span className="text-xs font-bold text-slate-400">
              {getPredictionModelLabel(analysis.predictionModel)} ·{" "}
              {getDifficultyModelLabel(analysis.difficultyModel)}
            </span>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart
                data={analysis.distribution}
                margin={{ top: 12, right: 12, bottom: 0, left: 4 }}
              >
                <CartesianGrid stroke="#dbeafe" vertical={false} />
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
                  width={44}
                  domain={[0, 100]}
                  ticks={[0, 20, 40, 60, 80, 100]}
                  tick={{ fill: "#64748b", fontSize: 10, fontWeight: 700 }}
                  tickFormatter={(value) => `${value}%`}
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
                    const topPercent = clamp(100 - Number(value ?? 0), 0, 100);
                    const estimatedRank = Math.max(
                      1,
                      Math.min(
                        courseStudentCount,
                        Math.ceil((topPercent / 100) * courseStudentCount),
                      ),
                    );

                    return [
                      `상위 ${round(topPercent, 1)}% · 약 ${estimatedRank}등`,
                      "위치",
                    ];
                  }}
                  labelFormatter={(label) => `합산 ${round(Number(label), 1)}점`}
                />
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
                <Line
                  type="monotone"
                  dataKey="percentile"
                  stroke="#1d4ed8"
                  strokeWidth={3}
                  dot={false}
                  activeDot={{ r: 4, fill: "#1d4ed8" }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Panel>

        <Panel>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-950">등급 확률</h2>
            <span className="text-xs font-bold text-slate-400">
              {getPredictionModelLabel(analysis.predictionModel)} ·{" "}
              {getDifficultyModelLabel(analysis.difficultyModel)}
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
                    {round(row.probability, 1)}%
                  </span>
                </div>
                <div className="h-2 overflow-hidden rounded-none bg-white">
                  <div
                    className="h-full rounded-none bg-blue-900"
                    style={{ width: `${clamp(row.probability, 0, 100)}%` }}
                  />
                </div>
                <p className="text-xs font-bold text-slate-400">
                  {row.fromRank}등~{row.cutoffRank}등
                </p>
              </div>
            ))}
          </div>
        </Panel>

        <div className="grid grid-cols-2 gap-3">
          <StatTile label="표본 수" value={`${analysis.sampleSize}명`} />
          <StatTile label="등급제" value={`${analysis.gradeScale}등급제`} tone="slate" />
          <StatTile label="기말 평균 추정" value={`${round(analysis.sampleMean, 1)}점`} />
          <StatTile
            label="난이도 변화"
            value={`${analysis.estimatedDifficultyShift >= 0 ? "+" : ""}${round(
              analysis.estimatedDifficultyShift,
              1,
            )}점`}
            tone="slate"
          />
          <StatTile
            label="친구 평균 변화"
            value={`${analysis.averageScoreChange >= 0 ? "+" : ""}${round(
              analysis.averageScoreChange,
              1,
            )}점`}
            tone="green"
          />
          <StatTile
            label="베이지안 보정"
            value={`${Math.round(analysis.bayesianPriorWeight * 100)}%`}
            tone="green"
          />
          <StatTile
            label="예측 방식"
            value={getPredictionModelLabel(analysis.predictionModel)}
            tone="rose"
          />
          <StatTile
            label="시험 가정"
            value={getDifficultyModelLabel(analysis.difficultyModel)}
            tone="slate"
          />
        </div>

        <Panel>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-950">중간 등수 표본 진단</h2>
            <span className="text-xs font-bold text-slate-400">
              {analysis.sampleSize}명 기준
            </span>
          </div>
          <div className="grid grid-cols-3 gap-2">
            <div className="rounded-none bg-white/70 px-2 py-2 text-center">
              <p className="text-xs font-bold text-slate-500">상위권</p>
              <p className="mt-1 text-lg font-bold text-blue-900">
                {analysis.sampleRankBuckets.top}명
              </p>
            </div>
            <div className="rounded-none bg-white/70 px-2 py-2 text-center">
              <p className="text-xs font-bold text-slate-500">중위권</p>
              <p className="mt-1 text-lg font-bold text-blue-900">
                {analysis.sampleRankBuckets.middle}명
              </p>
            </div>
            <div className="rounded-none bg-white/70 px-2 py-2 text-center">
              <p className="text-xs font-bold text-slate-500">하위권</p>
              <p className="mt-1 text-lg font-bold text-blue-900">
                {analysis.sampleRankBuckets.lower}명
              </p>
            </div>
          </div>
          {analysis.sampleBiasWarning ? (
            <div className="mt-3 flex gap-2 rounded-none border border-amber-100 bg-amber-50 p-3 text-sm font-bold text-amber-800">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              <p>{analysis.sampleBiasWarning}</p>
            </div>
          ) : null}
          {sharedSamplesHidden && analysis.sampleConsistencyWarnings.length > 0 ? (
            <div className="mt-3 rounded-none border border-blue-200 bg-white p-3 text-sm font-bold text-slate-600">
              공유 표본 상세 비공개
            </div>
          ) : analysis.sampleConsistencyWarnings.length > 0 ? (
            <div className="mt-3 grid gap-2">
              {analysis.sampleConsistencyWarnings.map((warning) => (
                <div
                  key={`${warning.sampleIndex}-${warning.expectedRank}-${warning.actualRank}`}
                  className="rounded-none border border-rose-100 bg-rose-50 p-3 text-sm font-bold text-rose-700"
                >
                  <p>{warning.message}</p>
                  <p className="mt-1 text-xs text-rose-600">
                    {warning.midtermScore}점 기준 예상 {warning.expectedRank}등, 입력{" "}
                    {warning.actualRank}등
                  </p>
                </div>
              ))}
            </div>
          ) : null}
        </Panel>

        <Panel>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-950">친구 기말 분포</h2>
            <span className="text-xs font-bold text-slate-400">
              {analysis.rankAdjusted ? "중간등수 보정 적용" : "10점 단위"}
            </span>
          </div>
          <div className="h-44">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={analysis.histogramBins}
                margin={{ top: 10, right: 8, left: 0, bottom: 0 }}
              >
                <XAxis
                  dataKey="range"
                  tick={{ fill: "#64748b", fontSize: 11, fontWeight: 700 }}
                  tickLine={false}
                  axisLine={false}
                />
                <YAxis hide allowDecimals={false} />
                <Tooltip
                  cursor={{ fill: "#dbeafe" }}
                  contentStyle={{
                    background: "#ffffff",
                    border: "1px solid #bfdbfe",
                    borderRadius: 8,
                    color: "#0f172a",
                  }}
                  formatter={(value) => [`${Number(value ?? 0)}명`, "표본"]}
                  labelFormatter={(label) => `${String(label)}점대`}
                />
                <Bar dataKey="count" fill="#1d4ed8" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Panel>

        <PrimaryLink href="/targets">목표 점수 보기</PrimaryLink>
      </div>
    </AppFrame>
  );
}
