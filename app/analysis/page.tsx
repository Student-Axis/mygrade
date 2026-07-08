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
import { ShieldCheck } from "lucide-react";
import { AppFrame } from "@/components/app-frame";
import { Panel, PrimaryLink, StatTile } from "@/components/ui";
import { round } from "@/lib/grade-analysis";
import { useGradeModel } from "@/lib/use-grade-model";

export default function AnalysisPage() {
  const { input, analysis } = useGradeModel();

  if (!analysis.isReady) {
    return (
      <AppFrame title="분석 결과" subtitle={input.subject || "입력 대기"}>
        <div className="grid gap-4">
          <Panel className="bg-gradient-to-b from-white to-sky-50">
            <p className="text-sm font-black text-sky-700">예측 준비 중</p>
            <h2 className="mt-2 text-3xl font-black tracking-normal text-slate-950">
              필요한 값을 먼저 입력해 주세요
            </h2>
            <div className="mt-4 flex flex-wrap gap-2">
              {analysis.missingFields.map((field) => (
                <span
                  key={field}
                  className="rounded-md border border-sky-100 bg-white px-3 py-1.5 text-sm font-black text-sky-700"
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
    <AppFrame title="분석 결과" subtitle={input.subject}>
      <div className="grid gap-4">
        <Panel className="bg-gradient-to-b from-white to-sky-50">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-sm font-black text-sky-700">예상 최종 등수</p>
              <p className="mt-1 text-6xl font-black tracking-normal text-slate-950">
                {analysis.rank}등
              </p>
              <p className="mt-2 text-base font-bold text-slate-600">
                상위 {round(analysis.topPercent, 1)}% · {analysis.likelyGrade}등급
              </p>
            </div>
            <div className="rounded-lg border border-rose-100 bg-white px-3 py-2 text-right shadow-sm">
              <p className="text-xs font-black text-rose-500">오차</p>
              <p className="text-2xl font-black text-rose-600">±{analysis.rankError}등</p>
            </div>
          </div>

          <div className="mt-5 rounded-lg border border-sky-100 bg-white p-3">
            <div className="mb-2 flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-sm font-black text-sky-700">
                <ShieldCheck className="h-4 w-4" />
                신뢰도
              </span>
              <span className="text-sm font-black text-slate-950">
                {Math.round(analysis.confidencePercent)}%
              </span>
            </div>
            <div className="h-3 overflow-hidden rounded-md bg-sky-100">
              <div
                className="h-full rounded-md bg-sky-500 transition-all"
                style={{ width: `${analysis.confidencePercent}%` }}
              />
            </div>
            <p className="mt-2 text-xs font-semibold text-slate-500">
              {analysis.rankAdjusted ? "중간등수 기반 보정" : "표본 점수 기반 추정"} ·
              95% 평균 오차 ±{round(analysis.confidence95Score, 1)}점
            </p>
          </div>
        </Panel>

        <Panel>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-base font-black text-slate-950">최종 점수 분포</h2>
            <span className="text-xs font-black text-slate-400">
              내 합산 {round(analysis.myCompositeScore, 1)}점
            </span>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart
                data={analysis.distribution}
                margin={{ top: 12, right: 12, bottom: 0, left: 0 }}
              >
                <CartesianGrid stroke="#e0f2fe" vertical={false} />
                <XAxis
                  dataKey="score"
                  type="number"
                  domain={["dataMin", "dataMax"]}
                  tick={{ fill: "#64748b", fontSize: 11, fontWeight: 700 }}
                  tickLine={false}
                  axisLine={{ stroke: "#bae6fd" }}
                />
                <YAxis hide domain={[0, "dataMax"]} />
                <Tooltip
                  cursor={{ stroke: "#7dd3fc" }}
                  contentStyle={{
                    background: "#ffffff",
                    border: "1px solid #bae6fd",
                    borderRadius: 8,
                    color: "#0f172a",
                    boxShadow: "0 8px 24px rgba(14,165,233,0.12)",
                  }}
                  formatter={(value) => [round(Number(value ?? 0), 4), "밀도"]}
                  labelFormatter={(label) => `합산 ${round(Number(label), 1)}점`}
                />
                <ReferenceArea
                  x1={round(analysis.myCompositeScore - analysis.compositeUncertainty, 2)}
                  x2={round(analysis.myCompositeScore + analysis.compositeUncertainty, 2)}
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
                  dataKey="density"
                  stroke="#0284c7"
                  strokeWidth={3}
                  dot={false}
                  activeDot={{ r: 4, fill: "#0284c7" }}
                />
              </LineChart>
            </ResponsiveContainer>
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
        </div>

        <Panel>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-base font-black text-slate-950">친구 기말 분포</h2>
            <span className="text-xs font-black text-slate-400">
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
                  cursor={{ fill: "#e0f2fe" }}
                  contentStyle={{
                    background: "#ffffff",
                    border: "1px solid #bae6fd",
                    borderRadius: 8,
                    color: "#0f172a",
                  }}
                  formatter={(value) => [`${Number(value ?? 0)}명`, "표본"]}
                  labelFormatter={(label) => `${String(label)}점대`}
                />
                <Bar dataKey="count" fill="#38bdf8" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Panel>

        <PrimaryLink href="/targets">목표 점수 보기</PrimaryLink>
      </div>
    </AppFrame>
  );
}
