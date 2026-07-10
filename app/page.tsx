"use client";

import { useState } from "react";
import {
  AlertTriangle,
  Check,
  Link2,
  LockKeyhole,
  Plus,
  RotateCcw,
  Users,
  X,
} from "lucide-react";
import { AppFrame } from "@/components/app-frame";
import {
  ConfidenceMeter,
  DifficultyModelSwitch,
  GradeScaleSwitch,
  NumberField,
  Panel,
  PredictionModelSwitch,
  PrimaryLink,
  ScoreSlider,
  SectionTitle,
  SoftButton,
  StatTile,
  SubjectSelect,
  getConfidenceTextClass,
} from "@/components/ui";
import {
  clamp,
  getDifficultyModelLabel,
  getPredictionModelLabel,
  round,
} from "@/lib/grade-analysis";
import { buildShareUrl } from "@/lib/grade-share";
import { useGradeModel } from "@/lib/use-grade-model";

export default function InputPage() {
  const {
    input,
    updateInput,
    resetInput,
    analysis,
    shareImported,
    sharedSamplesHidden,
  } = useGradeModel();
  const [friendDraft, setFriendDraft] = useState({
    midtermScore: "",
    finalScore: "",
    midtermRank: "",
  });
  const [shareCopied, setShareCopied] = useState(false);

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

  async function copyShareLink() {
    const shareUrl = buildShareUrl(input);

    if (navigator.clipboard) {
      await navigator.clipboard.writeText(shareUrl);
    } else {
      window.prompt("공유 링크를 복사하세요", shareUrl);
    }
    setShareCopied(true);
    window.setTimeout(() => setShareCopied(false), 1800);
  }

  return (
    <AppFrame
      title="성적 입력"
      subtitle={input.subject || undefined}
      action={
        <SoftButton onClick={resetInput}>
          <RotateCcw className="mr-1.5 h-4 w-4" />
          초기화
        </SoftButton>
      }
    >
      <div className="grid gap-4">
        {shareImported ? (
          <div className="rounded-none border border-emerald-100 bg-emerald-50 px-4 py-3 text-sm font-bold text-emerald-700">
            공유 데이터 적용됨
          </div>
        ) : null}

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
            <div className="sm:col-span-2">
              <PredictionModelSwitch
                value={input.predictionModel}
                onChange={(value) => updateInput("predictionModel", value)}
              />
            </div>
            <div className="sm:col-span-2">
              <DifficultyModelSwitch
                value={input.difficultyModel}
                onChange={(value) => updateInput("difficultyModel", value)}
              />
            </div>
            <NumberField
              label="수강자 수"
              value={input.courseStudentCount}
              min={1}
              max={999}
              onChange={(value) => updateInput("courseStudentCount", value)}
            />
          </div>
          <button
            type="button"
            onClick={copyShareLink}
            className="mt-3 inline-flex h-11 w-full items-center justify-center gap-2 rounded-none border border-blue-200 bg-white/70 px-4 text-sm font-bold text-blue-900 transition hover:bg-blue-50"
          >
            {shareCopied ? <Check className="h-4 w-4" /> : <Link2 className="h-4 w-4" />}
            {shareCopied ? "공유 링크 복사됨" : "공통 입력값 공유"}
          </button>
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
                className="h-12 rounded-none border border-blue-200 bg-white/70 px-3 text-base font-semibold text-slate-950 outline-none transition placeholder:text-slate-400 focus:border-blue-700 focus:bg-white"
              />
            </label>
          </div>
        </Panel>

        <Panel>
          <div className="mb-4 flex items-start justify-between gap-3">
            <SectionTitle title="친구 추적 표본" />
            <span className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-none bg-white/70 px-2.5 text-sm font-bold text-blue-900">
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
            <div className="grid grid-cols-[1fr_1fr_0.72fr_auto] items-end gap-2">
              <label className="grid min-w-0 gap-2">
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
                  className="h-12 min-w-0 rounded-none border border-blue-200 bg-white/70 px-3 text-base font-semibold text-slate-950 outline-none transition placeholder:text-slate-400 focus:border-blue-700 focus:bg-white"
                />
              </label>
              <label className="grid min-w-0 gap-2">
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
                  className="h-12 min-w-0 rounded-none border border-blue-200 bg-white/70 px-3 text-base font-semibold text-slate-950 outline-none transition placeholder:text-slate-400 focus:border-blue-700 focus:bg-white"
                />
              </label>
              <label className="grid min-w-0 gap-2">
                <span className="text-sm font-bold text-slate-700">등수</span>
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
                  className="h-12 min-w-0 rounded-none border border-blue-200 bg-white/70 px-3 text-base font-semibold text-slate-950 outline-none transition placeholder:text-slate-400 focus:border-blue-700 focus:bg-white"
                />
              </label>
              <button
                type="submit"
                aria-label="친구 표본 추가"
                className="flex h-12 w-12 shrink-0 items-center justify-center rounded-none bg-blue-900 text-white shadow-sm transition hover:bg-blue-800"
              >
                <Plus className="h-5 w-5" />
              </button>
            </div>
          </form>
          <div className="mt-3 min-h-12 rounded-none border border-blue-200 bg-white/70 p-2">
            {sharedSamplesHidden && input.friendSamples.length > 0 ? (
              <div className="flex min-h-12 items-center gap-2 rounded-none border border-blue-200 bg-white px-3 py-2 text-sm font-bold text-slate-600">
                <LockKeyhole className="h-4 w-4 text-blue-900" />
                공유 표본 {input.friendSamples.length}명 비공개
              </div>
            ) : input.friendSamples.length > 0 ? (
              <div className="grid gap-2">
                {input.friendSamples.map((sample, index) => (
                  <div
                    key={`${sample.midtermScore}-${sample.finalScore}-${sample.midtermRank}-${index}`}
                    className="flex items-center justify-between gap-2 rounded-none border border-blue-200 bg-white px-3 py-2 shadow-sm"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-slate-950">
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
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-none text-slate-400 transition hover:bg-white/70 hover:text-blue-900"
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
          {analysis.sampleSize > 0 ? (
            <div className="mt-3 rounded-none border border-blue-200 bg-white p-3">
              <div className="mb-2 flex items-center justify-between">
                <span className="text-sm font-bold text-slate-700">
                  중간 등수 분포
                </span>
                <span className="text-xs font-bold text-slate-400">
                  상위/중위/하위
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
                      <div className="flex gap-2">
                        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                        <div>
                          <p>{warning.message}</p>
                          <p className="mt-1 text-xs text-rose-600">
                            {warning.midtermScore}점 기준 예상 {warning.expectedRank}등,
                            입력 {warning.actualRank}등
                          </p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : null}
            </div>
          ) : null}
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
              value={`${getPredictionModelLabel(
                analysis.predictionModel,
              )} · ${getDifficultyModelLabel(analysis.difficultyModel)}`}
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
          <div className="mt-3 rounded-none border border-blue-200 bg-white/70 p-3">
            <div className="mb-2 flex items-center justify-between gap-3">
              <span className="text-sm font-bold text-slate-700">
                범위 신뢰도
              </span>
              <span
                className={[
                  "text-sm font-bold",
                  getConfidenceTextClass(analysis.confidencePercent),
                ].join(" ")}
              >
                {analysis.sampleSize > 0
                  ? `${Math.round(analysis.confidencePercent)}%`
                  : "표본 필요"}
              </span>
            </div>
            <ConfidenceMeter
              value={analysis.sampleSize > 0 ? analysis.confidencePercent : 0}
            />
          </div>
          <div className="mt-3 grid grid-cols-3 gap-2">
            <StatTile
              label="등수 범위"
              value={
                analysis.isReady
                  ? `${analysis.rankRangeStart}~${analysis.rankRangeEnd}등`
                  : "입력 전"
              }
            />
            <StatTile
              label="표본 상위"
              value={
                analysis.isReady && analysis.observedHigherCount > 0
                  ? `${analysis.observedHigherCount}명`
                  : "-"
              }
              tone="green"
            />
            <StatTile
              label="유력 등급"
              value={
                analysis.isReady
                  ? `${analysis.likelyGrade}등급 ${round(
                      analysis.likelyGradeProbability,
                      0,
                    )}%`
                  : "-"
              }
              tone="rose"
            />
          </div>
        </Panel>

        <PrimaryLink href="/analysis">분석 보기</PrimaryLink>
      </div>
    </AppFrame>
  );
}
