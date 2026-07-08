"use client";

import { useState } from "react";
import { Plus, RotateCcw, Users, X } from "lucide-react";
import { AppFrame } from "@/components/app-frame";
import {
  GradeScaleSwitch,
  NumberField,
  Panel,
  PrimaryLink,
  ScoreSlider,
  SectionTitle,
  SoftButton,
  StatTile,
  SubjectSelect,
} from "@/components/ui";
import { clamp, round } from "@/lib/grade-analysis";
import { useGradeModel } from "@/lib/use-grade-model";

export default function InputPage() {
  const { input, updateInput, resetInput, analysis } = useGradeModel();
  const [friendDraft, setFriendDraft] = useState({
    midtermScore: "",
    finalScore: "",
    midtermRank: "",
  });

  const rankMax =
    typeof input.courseStudentCount === "number" ? input.courseStudentCount : 999;

  function updateFriendDraft(key: keyof typeof friendDraft, value: string) {
    setFriendDraft((current) => ({ ...current, [key]: value }));
  }

  function addFriendSample() {
    if (
      friendDraft.midtermScore.trim() === "" ||
      friendDraft.finalScore.trim() === "" ||
      friendDraft.midtermRank.trim() === ""
    ) {
      return;
    }

    const midtermScore = Number(friendDraft.midtermScore);
    const finalScore = Number(friendDraft.finalScore);
    const midtermRank = Number(friendDraft.midtermRank);

    if (
      !Number.isFinite(midtermScore) ||
      !Number.isFinite(finalScore) ||
      !Number.isFinite(midtermRank)
    ) {
      return;
    }

    updateInput("friendSamples", [
      ...input.friendSamples,
      {
        midtermScore: clamp(midtermScore, 0, 100),
        finalScore: clamp(finalScore, 0, 100),
        midtermRank: Math.round(clamp(midtermRank, 1, rankMax)),
      },
    ]);
    setFriendDraft({ midtermScore: "", finalScore: "", midtermRank: "" });
  }

  function removeFriendSample(indexToRemove: number) {
    updateInput(
      "friendSamples",
      input.friendSamples.filter((_, index) => index !== indexToRemove),
    );
  }

  return (
    <AppFrame
      title="성적 입력"
      subtitle={input.subject || "과목 선택 전"}
      action={
        <SoftButton onClick={resetInput}>
          <RotateCcw className="mr-1.5 h-4 w-4" />
          초기화
        </SoftButton>
      }
    >
      <div className="grid gap-4">
        <Panel>
          <SectionTitle title="과목" />
          <div className="grid gap-3 sm:grid-cols-2">
            <SubjectSelect
              label="과목명"
              value={input.subject}
              onChange={(value) => updateInput("subject", value)}
            />
            <GradeScaleSwitch
              value={input.gradeScale}
              onChange={(value) => updateInput("gradeScale", value)}
            />
            <NumberField
              label="수강자 수"
              value={input.courseStudentCount}
              min={1}
              max={999}
              onChange={(value) => updateInput("courseStudentCount", value)}
            />
          </div>
        </Panel>

        <Panel>
          <SectionTitle title="내 중간고사" />
          <div className="grid grid-cols-2 gap-3">
            <NumberField
              label="내 점수"
              value={input.myMidtermScore}
              min={0}
              max={100}
              onChange={(value) => updateInput("myMidtermScore", value)}
            />
            <NumberField
              label="평균"
              value={input.midtermAverage}
              min={0}
              max={100}
              onChange={(value) => updateInput("midtermAverage", value)}
            />
            <NumberField
              label="표준편차"
              value={input.midtermSd}
              min={1}
              max={40}
              step={0.1}
              onChange={(value) => updateInput("midtermSd", value)}
            />
            <label className="grid gap-2">
              <span className="text-sm font-bold text-slate-700">중간 등수</span>
              <input
                value={input.midtermRank}
                onChange={(event) => updateInput("midtermRank", event.target.value)}
                inputMode="numeric"
                placeholder="선택"
                className="h-12 rounded-md border border-sky-100 bg-sky-50 px-3 text-base font-semibold text-slate-950 outline-none transition placeholder:text-slate-400 focus:border-sky-400 focus:bg-white"
              />
            </label>
          </div>
        </Panel>

        <Panel>
          <div className="mb-4 flex items-start justify-between gap-3">
            <SectionTitle
              title="친구 추적 표본"
              caption="중간 위치와 기말 점수를 같이 넣으면 난이도 변화를 보정합니다."
            />
            <span className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-md bg-sky-50 px-2.5 text-sm font-black text-sky-700">
              <Users className="h-4 w-4" />
              {analysis.sampleSize}명
            </span>
          </div>
          <form
            className="grid gap-3"
            onSubmit={(event) => {
              event.preventDefault();
              addFriendSample();
            }}
          >
            <div className="grid grid-cols-2 gap-2">
              <label className="grid gap-2">
                <span className="text-sm font-bold text-slate-700">친구 중간</span>
                <input
                  type="number"
                  inputMode="decimal"
                  min={0}
                  max={100}
                  value={friendDraft.midtermScore}
                  onChange={(event) =>
                    updateFriendDraft("midtermScore", event.target.value)
                  }
                  placeholder="점수"
                  className="h-12 min-w-0 rounded-md border border-sky-100 bg-sky-50 px-3 text-base font-semibold text-slate-950 outline-none transition placeholder:text-slate-400 focus:border-sky-400 focus:bg-white"
                />
              </label>
              <label className="grid gap-2">
                <span className="text-sm font-bold text-slate-700">친구 기말</span>
                <input
                  type="number"
                  inputMode="decimal"
                  min={0}
                  max={100}
                  value={friendDraft.finalScore}
                  onChange={(event) =>
                    updateFriendDraft("finalScore", event.target.value)
                  }
                  placeholder="점수"
                  className="h-12 min-w-0 rounded-md border border-sky-100 bg-sky-50 px-3 text-base font-semibold text-slate-950 outline-none transition placeholder:text-slate-400 focus:border-sky-400 focus:bg-white"
                />
              </label>
            </div>
            <div className="flex gap-2">
              <label className="grid min-w-0 flex-1 gap-2">
                <span className="text-sm font-bold text-slate-700">친구 중간 등수</span>
                <input
                  type="number"
                  inputMode="numeric"
                  min={1}
                  max={rankMax}
                  value={friendDraft.midtermRank}
                  onChange={(event) =>
                    updateFriendDraft("midtermRank", event.target.value)
                  }
                  placeholder="등수"
                  className="h-12 min-w-0 rounded-md border border-sky-100 bg-sky-50 px-3 text-base font-semibold text-slate-950 outline-none transition placeholder:text-slate-400 focus:border-sky-400 focus:bg-white"
                />
              </label>
              <button
                type="submit"
                aria-label="친구 표본 추가"
                className="mt-7 flex h-12 w-12 shrink-0 items-center justify-center rounded-md bg-sky-500 text-white shadow-sm transition hover:bg-sky-600"
              >
                <Plus className="h-5 w-5" />
              </button>
            </div>
          </form>
          <div className="mt-3 min-h-12 rounded-lg border border-sky-100 bg-sky-50 p-2">
            {input.friendSamples.length > 0 ? (
              <div className="grid gap-2">
                {input.friendSamples.map((sample, index) => (
                  <div
                    key={`${sample.midtermScore}-${sample.finalScore}-${sample.midtermRank}-${index}`}
                    className="flex items-center justify-between gap-2 rounded-md border border-sky-100 bg-white px-3 py-2 shadow-sm"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-black text-slate-950">
                        중간 {sample.midtermScore}점 -&gt; 기말 {sample.finalScore}점
                      </p>
                      <p className="mt-0.5 text-xs font-bold text-slate-500">
                        중간 {sample.midtermRank}등 · 변화{" "}
                        {sample.finalScore - sample.midtermScore >= 0 ? "+" : ""}
                        {round(sample.finalScore - sample.midtermScore, 1)}점
                      </p>
                    </div>
                    <button
                      type="button"
                      aria-label={`${index + 1}번째 친구 표본 삭제`}
                      onClick={() => removeFriendSample(index)}
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-slate-400 transition hover:bg-sky-50 hover:text-sky-700"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <p className="flex h-8 items-center px-1 text-sm font-bold text-slate-400">
                추가된 점수 없음
              </p>
            )}
          </div>
          <div className="mt-3 grid grid-cols-3 gap-2">
            <StatTile
              label="기말 추정"
              value={analysis.sampleSize > 0 ? `${round(analysis.sampleMean, 1)}점` : "-"}
            />
            <StatTile
              label="난이도 변화"
              value={
                analysis.sampleSize > 0
                  ? `${analysis.estimatedDifficultyShift >= 0 ? "+" : ""}${round(
                      analysis.estimatedDifficultyShift,
                      1,
                    )}점`
                  : "-"
              }
              tone="slate"
            />
            <StatTile
              label="보정"
              value={analysis.rankAdjusted ? "등수 기반" : "표본 기반"}
              tone="green"
            />
          </div>
        </Panel>

        <Panel>
          <SectionTitle title="기말 시뮬레이션" />
          <ScoreSlider
            value={input.myFinalScore}
            onChange={(value) => updateInput("myFinalScore", clamp(value, 0, 100))}
          />
          <div className="mt-3 grid grid-cols-3 gap-2">
            <StatTile
              label="예상 등수"
              value={analysis.isReady ? `${analysis.rank}등` : "입력 전"}
            />
            <StatTile
              label="상위"
              value={analysis.isReady ? `${round(analysis.topPercent, 1)}%` : "-"}
              tone="green"
            />
            <StatTile
              label="등급"
              value={analysis.isReady ? `${analysis.likelyGrade}등급` : "-"}
              tone="rose"
            />
          </div>
        </Panel>

        <PrimaryLink href="/analysis">분석 보기</PrimaryLink>
      </div>
    </AppFrame>
  );
}
