"use client";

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
import { clamp, round } from "@/lib/grade-analysis";

type DistributionPoint = {
  score: number;
  density: number;
  percentile: number;
};

type GradeRange = {
  grade: number;
  from: number;
  to: number;
  probability: number;
};

export function DistributionChart({
  data,
  ranges,
  courseStudentCount,
  likelyGrade,
  scoreLabel,
  myCompositeScore,
  uncertaintyLower,
  uncertaintyUpper,
}: {
  data: DistributionPoint[];
  ranges: GradeRange[];
  courseStudentCount: number;
  likelyGrade: number;
  scoreLabel: string;
  myCompositeScore: number;
  uncertaintyLower: number;
  uncertaintyUpper: number;
}) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <AreaChart
        data={data}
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

            return [
              density > 0 && density < 0.05
                ? "분포 높이 0.1 미만"
                : `분포 높이 ${round(density, 1)}`,
              "점수 분포",
            ];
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
            const estimatedRank = Math.max(
              1,
              Math.min(
                courseStudentCount,
                Math.ceil((topPercent / 100) * courseStudentCount),
              ),
            );

            return `${scoreLabel} ${round(Number(label), 1)}점 · 상위 ${round(
              topPercent,
              1,
            )}% · 약 ${estimatedRank}등`;
          }}
        />
        {ranges.map((range) => (
          <ReferenceArea
            key={range.grade}
            x1={range.from}
            x2={range.to}
            stroke="#1d4ed8"
            strokeOpacity={range.grade === likelyGrade ? 0.32 : 0.12}
            fill={range.grade === likelyGrade ? "#2563eb" : "#38bdf8"}
            fillOpacity={clamp(0.06 + range.probability / 180, 0.08, 0.34)}
          />
        ))}
        <ReferenceArea
          x1={round(myCompositeScore - uncertaintyLower, 2)}
          x2={round(myCompositeScore + uncertaintyUpper, 2)}
          strokeOpacity={0}
          fill="#fb7185"
          fillOpacity={0.14}
        />
        <ReferenceLine
          x={round(myCompositeScore, 2)}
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
  );
}
