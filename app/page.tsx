"use client";

import { useState } from "react";
import { Plus, RotateCcw, Users, X } from "lucide-react";
import { AppFrame } from "@/components/app-frame";
import {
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
  const [friendScoreDraft, setFriendScoreDraft] = useState("");

  function addFriendScore() {
    if (friendScoreDraft.trim() === "") return;

    const nextScore = clamp(Number(friendScoreDraft), 0, 100);

    if (!Number.isFinite(nextScore)) return;

    updateInput("friendFinalScores", [...input.friendFinalScores, nextScore]);
    setFriendScoreDraft("");
  }

  function removeFriendScore(indexToRemove: number) {
    updateInput(
      "friendFinalScores",
      input.friendFinalScores.filter((_, index) => index !== indexToRemove),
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
            <SectionTitle title="친구 기말 표본" />
            <span className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-md bg-sky-50 px-2.5 text-sm font-black text-sky-700">
              <Users className="h-4 w-4" />
              {analysis.sampleSize}명
            </span>
          </div>
          <form
            className="flex gap-2"
            onSubmit={(event) => {
              event.preventDefault();
              addFriendScore();
            }}
          >
            <input
              type="number"
              inputMode="decimal"
              min={0}
              max={100}
              value={friendScoreDraft}
              onChange={(event) => setFriendScoreDraft(event.target.value)}
              placeholder="점수"
              className="h-12 min-w-0 flex-1 rounded-md border border-sky-100 bg-sky-50 px-3 text-base font-semibold text-slate-950 outline-none transition placeholder:text-slate-400 focus:border-sky-400 focus:bg-white"
            />
            <button
              type="submit"
              aria-label="친구 점수 추가"
              className="flex h-12 w-12 shrink-0 items-center justify-center rounded-md bg-sky-500 text-white shadow-sm transition hover:bg-sky-600"
            >
              <Plus className="h-5 w-5" />
            </button>
          </form>
          <div className="mt-3 min-h-12 rounded-lg border border-sky-100 bg-sky-50 p-2">
            {input.friendFinalScores.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {input.friendFinalScores.map((score, index) => (
                  <span
                    key={`${score}-${index}`}
                    className="inline-flex h-9 items-center gap-1.5 rounded-md border border-sky-100 bg-white pl-3 pr-1.5 text-sm font-black text-sky-700 shadow-sm"
                  >
                    {score}점
                    <button
                      type="button"
                      aria-label={`${score}점 삭제`}
                      onClick={() => removeFriendScore(index)}
                      className="flex h-6 w-6 items-center justify-center rounded-md text-slate-400 transition hover:bg-sky-50 hover:text-sky-700"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </span>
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
              label="평균"
              value={analysis.sampleSize > 0 ? `${round(analysis.sampleMean, 1)}점` : "-"}
            />
            <StatTile
              label="표준편차"
              value={analysis.sampleSize > 1 ? `${round(analysis.sampleSd, 1)}` : "-"}
              tone="slate"
            />
            <StatTile
              label="표준오차"
              value={analysis.sampleSize > 1 ? `${round(analysis.standardError, 2)}` : "-"}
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
