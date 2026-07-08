"use client";

import { ArrowLeft, CheckCircle2, CircleAlert, Target } from "lucide-react";
import Link from "next/link";
import { AppFrame } from "@/components/app-frame";
import { Panel, ScoreSlider, SectionTitle, StatTile } from "@/components/ui";
import { clamp, formatScore, round } from "@/lib/grade-analysis";
import { useGradeModel } from "@/lib/use-grade-model";

function statusClass(status: string) {
  if (status === "현재 예상 충족") {
    return "border-emerald-100 bg-emerald-50 text-emerald-700";
  }

  if (status === "어려움") {
    return "border-rose-100 bg-rose-50 text-rose-700";
  }

  return "border-sky-100 bg-sky-50 text-sky-700";
}

export default function TargetsPage() {
  const { input, updateInput, analysis } = useGradeModel();

  const currentGradeRow = analysis.gradeRows.find(
    (row) => row.grade === analysis.likelyGrade,
  );

  if (!analysis.isReady) {
    return (
      <AppFrame title="목표 점수" subtitle={input.subject || "입력 대기"}>
        <div className="grid gap-4">
          <Panel className="bg-gradient-to-b from-white to-sky-50">
            <p className="text-sm font-black text-sky-700">목표 계산 대기</p>
            <h2 className="mt-2 text-3xl font-black tracking-normal text-slate-950">
              더미 없이 실제 입력값으로만 계산합니다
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
          <Link
            href="/"
            className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-md bg-sky-500 px-4 text-base font-black text-white shadow-sm transition hover:bg-sky-600"
          >
            <ArrowLeft className="h-5 w-5" />
            입력 화면으로 이동
          </Link>
        </div>
      </AppFrame>
    );
  }

  return (
    <AppFrame title="목표 점수" subtitle={input.subject}>
      <div className="grid gap-4">
        <Panel className="bg-gradient-to-b from-white to-sky-50">
          <SectionTitle title="기말 점수 조절" />
          <ScoreSlider
            value={input.myFinalScore}
            onChange={(value) => updateInput("myFinalScore", clamp(value, 0, 100))}
          />
          <div className="mt-3 grid grid-cols-3 gap-2">
            <StatTile label="예상 등급" value={`${analysis.likelyGrade}등급`} />
            <StatTile label="예상 등수" value={`${analysis.rank}등`} tone="green" />
            <StatTile label="등급제" value={`${analysis.gradeScale}등급제`} tone="rose" />
          </div>
        </Panel>

        {currentGradeRow ? (
          <Panel>
            <div className="flex items-center gap-3">
              <span className="flex h-11 w-11 items-center justify-center rounded-md bg-sky-500 text-white">
                <Target className="h-5 w-5" />
              </span>
              <div>
                <p className="text-sm font-black text-sky-700">현재 예상 위치</p>
                <p className="text-lg font-black text-slate-950">
                  {analysis.likelyGrade}등급 · {currentGradeRow.status}
                </p>
              </div>
            </div>
          </Panel>
        ) : null}

        <Panel>
          <SectionTitle
            title="등급별 필요 기말"
            caption={`${analysis.gradeScale}등급제 기준 · 보수 평균 오차 ±${round(analysis.confidence95Score, 1)}점 반영`}
          />
          <div className="grid gap-2">
            {analysis.gradeRows.map((row) => (
              <div
                key={row.grade}
                className="rounded-lg border border-sky-100 bg-white p-3 shadow-sm"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-lg font-black text-slate-950">{row.grade}등급</p>
                    <p className="mt-1 text-sm font-bold text-slate-500">
                      누적 상위 {row.cumulativeTopPercent}%
                    </p>
                  </div>
                  <span
                    className={[
                      "inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-black",
                      statusClass(row.status),
                    ].join(" ")}
                  >
                    {row.status === "현재 예상 충족" ? (
                      <CheckCircle2 className="h-3.5 w-3.5" />
                    ) : row.status === "어려움" ? (
                      <CircleAlert className="h-3.5 w-3.5" />
                    ) : null}
                    {row.status}
                  </span>
                </div>
                <div className="mt-3 grid grid-cols-2 gap-2">
                  <div className="rounded-md bg-sky-50 px-3 py-2">
                    <p className="text-xs font-black text-slate-400">합산 커트라인</p>
                    <p className="mt-1 text-base font-black text-slate-950">
                      {row.cumulativeTopPercent === 100
                        ? "-"
                        : `${round(row.cutoffCompositeScore, 1)}점`}
                    </p>
                  </div>
                  <div className="rounded-md bg-sky-50 px-3 py-2">
                    <p className="text-xs font-black text-slate-400">필요 기말</p>
                    <p className="mt-1 text-base font-black text-sky-700">
                      {formatScore(row.requiredFinalScore)}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </Panel>

        <Link
          href="/analysis"
          className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-md border border-sky-100 bg-white px-4 text-base font-black text-sky-700 shadow-sm transition hover:bg-sky-50"
        >
          <ArrowLeft className="h-5 w-5" />
          분석으로 돌아가기
        </Link>
      </div>
    </AppFrame>
  );
}
