"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ChevronDown,
  Check,
  Link2,
  LockKeyhole,
  LogIn,
  LogOut,
  Plus,
  RotateCcw,
  Users,
  X,
} from "lucide-react";
import { AppFrame } from "@/components/app-frame";
import { DocumentWorkspace } from "@/components/document-workspace";
import {
  DifficultyModelSwitch,
  NumberField,
  PredictionModelSwitch,
  PrimaryLink,
  SoftButton,
  StatTile,
  SubjectSelect,
} from "@/components/ui";
import {
  clamp,
  getDifficultyModelLabel,
  getPredictionModelLabel,
  round,
} from "@/lib/grade-analysis";
import { buildShareUrl } from "@/lib/grade-share";
import { useGradeModel } from "@/lib/use-grade-model";

function InputSection({
  title,
  status,
  children,
  id,
  defaultOpen = true,
}: {
  title: string;
  status: string;
  children: ReactNode;
  id?: string;
  defaultOpen?: boolean;
}) {
  return (
    <details
      id={id}
      open={defaultOpen}
      className="group rounded-none border border-blue-200/80 bg-white/90 shadow-[0_8px_22px_rgba(30,64,175,0.06)]"
    >
      <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 marker:hidden">
        <span className="min-w-0">
          <span className="block text-base font-bold text-slate-900">{title}</span>
          <span className="mt-0.5 block truncate text-xs font-bold text-slate-400">
            {status}
          </span>
        </span>
        <ChevronDown className="h-5 w-5 shrink-0 text-blue-900 transition group-open:rotate-180" />
      </summary>
      <div className="border-t border-blue-200/80 p-4">{children}</div>
    </details>
  );
}

function InputProgressCircle({
  completed,
  total,
  progressPercent,
  isReady,
  onIncompleteClick,
}: {
  completed: number;
  total: number;
  progressPercent: number;
  isReady: boolean;
  onIncompleteClick: () => void;
}) {
  const circleStyle = {
    background: `conic-gradient(#1e3a8a ${progressPercent}%, #dbeafe 0)`,
  };
  const content = (
    <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white text-[10px] font-black leading-none text-blue-900 shadow-inner">
      {isReady ? <Check className="h-4 w-4" /> : `${completed}/${total}`}
    </span>
  );

  if (isReady) {
    return (
      <Link
        href="/analysis"
        aria-label="요약 리포트 보기"
        title="리포트 준비됨"
        className="fixed right-3 top-[calc(env(safe-area-inset-top)+0.75rem)] z-[60] flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-blue-200 bg-white shadow-[0_8px_22px_rgba(30,64,175,0.18)] transition hover:scale-105 md:right-[calc((100vw-48rem)/2+0.75rem)]"
        style={circleStyle}
      >
        {content}
      </Link>
    );
  }

  return (
    <button
      type="button"
      onClick={onIncompleteClick}
      aria-label={`입력 진행 ${completed}/${total}`}
      title={`입력 진행 ${completed}/${total}`}
      className="fixed right-3 top-[calc(env(safe-area-inset-top)+0.75rem)] z-[60] flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-blue-200 bg-white shadow-[0_8px_22px_rgba(30,64,175,0.18)] md:right-[calc((100vw-48rem)/2+0.75rem)]"
      style={circleStyle}
    >
      {content}
    </button>
  );
}

export default function InputPage() {
  const {
    input,
    updateInput,
    resetInput,
    analysis,
    shareImported,
    sharedSamplesHidden,
    user,
    authReady,
    signInWithGoogle,
    signOutAccount,
  } = useGradeModel();
  const [friendDraft, setFriendDraft] = useState({
    midtermScore: "",
    finalScore: "",
    midtermRank: "",
  });
  const [shareCopied, setShareCopied] = useState(false);
  const [highlightedInputId, setHighlightedInputId] = useState<string | null>(null);
  const usesRankModel = input.predictionModel === "rankBayesian";
  const rankMax =
    typeof input.courseStudentCount === "number" ? input.courseStudentCount : 999;
  const midtermRankValue = Number(input.midtermRank);
  const hasMidtermRank =
    input.midtermRank.trim() !== "" &&
    Number.isFinite(midtermRankValue) &&
    midtermRankValue >= 1 &&
    midtermRankValue <= rankMax;
  const requiredSteps = [
    {
      label: "과목",
      done: input.subject.trim() !== "" && typeof input.courseStudentCount === "number",
    },
    {
      label: "중간",
      done:
        typeof input.myMidtermScore === "number" &&
        typeof input.midtermAverage === "number" &&
        typeof input.midtermSd === "number" &&
        (!usesRankModel || hasMidtermRank),
    },
    {
      label: "표본",
      done: input.friendSamples.length > 0,
    },
    {
      label: "기말",
      done: typeof input.myFinalScore === "number",
    },
  ];
  const completedStepCount = requiredSteps.filter((step) => step.done).length;
  const progressPercent = (completedStepCount / requiredSteps.length) * 100;
  const sortedFriendSamples = input.friendSamples
    .map((sample, index) => ({ sample, index }))
    .sort(
      (a, b) => {
        const scoreGap =
          b.sample.midtermScore +
          b.sample.finalScore -
          (a.sample.midtermScore + a.sample.finalScore);

        return scoreGap === 0 ? a.index - b.index : scoreGap;
      },
    );
  const sectionStatus = {
    subject:
      input.subject.trim() === ""
        ? "과목 선택 전"
        : `${input.subject}${typeof input.courseStudentCount === "number" ? ` · ${input.courseStudentCount}명` : ""}`,
    midterm:
      typeof input.myMidtermScore === "number"
        ? `${input.myMidtermScore}점${input.midtermRank.trim() ? ` · ${input.midtermRank}등` : ""} 입력됨`
        : "내 중간고사 입력 전",
    samples:
      input.friendSamples.length > 0
        ? `${input.friendSamples.length}명 추가됨`
        : "표본 입력 전",
  };

  function updateFriendDraft(key: keyof typeof friendDraft, value: string) {
    setFriendDraft((current) => ({ ...current, [key]: value }));
  }

  function addFriendSample() {
    if (
      friendDraft.midtermScore.trim() === "" ||
      friendDraft.finalScore.trim() === "" ||
      (usesRankModel && friendDraft.midtermRank.trim() === "")
    ) {
      return;
    }

    const midtermScore = Number(friendDraft.midtermScore);
    const finalScore = Number(friendDraft.finalScore);
    const midtermRank = usesRankModel ? Number(friendDraft.midtermRank) : null;

    if (
      !Number.isFinite(midtermScore) ||
      !Number.isFinite(finalScore) ||
      (usesRankModel && !Number.isFinite(midtermRank))
    ) {
      return;
    }

    updateInput("friendSamples", [
      ...input.friendSamples,
      {
        midtermScore: clamp(midtermScore, 0, 100),
        finalScore: clamp(finalScore, 0, 100),
        midtermRank:
          usesRankModel && midtermRank !== null
            ? Math.round(clamp(midtermRank, 1, rankMax))
            : undefined,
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

  function focusFirstMissingInput() {
    const targetByMissingField: Record<string, string> = {
      과목: "subject-select",
      "수강자 수": "course-student-count",
      "내 중간 점수": "my-midterm-score",
      "내 중간 등수": "my-midterm-rank",
      "중간 평균": "midterm-average",
      "중간 표준편차": "midterm-sd",
      "친구 추적 표본": "friend-midterm-score",
      "내 기말 점수": "my-final-score",
    };
    const targetId = targetByMissingField[analysis.missingFields[0] ?? ""] ?? "subject-select";
    const target = document.getElementById(targetId);

    if (!target) return;

    const section = target.closest("details") as HTMLDetailsElement | null;
    if (section) {
      section.open = true;
    }
    setHighlightedInputId(targetId);
    window.setTimeout(() => {
      setHighlightedInputId((current) => (current === targetId ? null : current));
    }, 1600);

    window.requestAnimationFrame(() => {
      target.scrollIntoView({ behavior: "smooth", block: "center" });
      if (
        target instanceof HTMLInputElement ||
        target instanceof HTMLSelectElement ||
        target instanceof HTMLTextAreaElement
      ) {
        target.focus({ preventScroll: true });
      }
    });
  }

  return (
    <>
      <InputProgressCircle
        completed={completedStepCount}
        total={requiredSteps.length}
        progressPercent={progressPercent}
        isReady={analysis.isReady}
        onIncompleteClick={focusFirstMissingInput}
      />
      <AppFrame
        title="성적 입력"
        subtitle={input.subject || undefined}
        reportsReady={analysis.isReady}
        action={
          <div className="flex shrink-0 items-center gap-1.5">
            <Link
              href="/documents"
              className="inline-flex h-8 items-center rounded-md border border-blue-200 bg-blue-50 px-2.5 text-xs font-bold text-blue-900 transition hover:bg-blue-100"
            >
              문서함
            </Link>
            {!user ? (
              <button
                type="button"
                onClick={signInWithGoogle}
                disabled={!authReady}
                className="inline-flex h-8 items-center gap-1 rounded-md bg-blue-900 px-2.5 text-xs font-bold text-white transition hover:bg-blue-800 disabled:cursor-not-allowed disabled:bg-slate-300"
              >
                <LogIn className="h-3.5 w-3.5" />
                {authReady ? "Google 로그인" : "준비 중"}
              </button>
            ) : (
              <button
                type="button"
                onClick={signOutAccount}
                className="inline-flex h-8 items-center gap-1 rounded-md border border-blue-200 bg-blue-50 px-2.5 text-xs font-bold text-blue-900 transition hover:bg-blue-100"
              >
                <LogOut className="h-3.5 w-3.5" />
                로그아웃
              </button>
            )}
            <SoftButton onClick={resetInput}>
              <RotateCcw className="mr-1.5 h-4 w-4" />
              초기화
            </SoftButton>
          </div>
        }
      >
      <div className="grid gap-4">
        {shareImported ? (
          <div className="rounded-none border border-emerald-100 bg-emerald-50 px-4 py-3 text-sm font-bold text-emerald-700">
            공유 데이터 적용됨
          </div>
        ) : null}

        <InputSection id="section-subject" title="과목" status={sectionStatus.subject}>
          <div className="grid gap-3 sm:grid-cols-2">
            <SubjectSelect
              id="subject-select"
              className={highlightedInputId === "subject-select" ? "ring-2 ring-rose-400" : ""}
              label="과목명"
              value={input.subject}
              onChange={(value) => updateInput("subject", value)}
            />
            <div>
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
              id="course-student-count"
              className={highlightedInputId === "course-student-count" ? "ring-2 ring-rose-400" : ""}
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
        </InputSection>

        <InputSection id="section-midterm" title="내 시험 점수" status={sectionStatus.midterm}>
          <div className="grid grid-cols-2 gap-3">
            <NumberField
              id="my-midterm-score"
              className={highlightedInputId === "my-midterm-score" ? "ring-2 ring-rose-400" : ""}
              label="내 중간 점수"
              value={input.myMidtermScore}
              min={0}
              max={100}
              onChange={(value) => updateInput("myMidtermScore", value)}
            />
            <NumberField
              id="my-final-score"
              className={highlightedInputId === "my-final-score" ? "ring-2 ring-rose-400" : ""}
              label="내 기말 점수"
              value={input.myFinalScore}
              min={0}
              max={100}
              onChange={(value) =>
                updateInput("myFinalScore", value === "" ? "" : clamp(value, 0, 100))
              }
            />
            <NumberField
              id="midterm-average"
              className={highlightedInputId === "midterm-average" ? "ring-2 ring-rose-400" : ""}
              label="평균 선택"
              value={input.midtermAverage}
              min={0}
              max={100}
              onChange={(value) => updateInput("midtermAverage", value)}
            />
            <NumberField
              id="midterm-sd"
              className={highlightedInputId === "midterm-sd" ? "ring-2 ring-rose-400" : ""}
              label="표준편차 선택"
              value={input.midtermSd}
              min={1}
              max={40}
              step={0.1}
              onChange={(value) => updateInput("midtermSd", value)}
            />
            <label className="grid gap-2">
              <span className="text-sm font-bold text-slate-700">중간 등수</span>
              <input
                id="my-midterm-rank"
                type="number"
                min={1}
                max={rankMax}
                value={input.midtermRank}
                onChange={(event) => updateInput("midtermRank", event.target.value)}
                inputMode="numeric"
                placeholder="등수"
                className={[
                  "h-12 rounded-none border border-blue-200 bg-white/70 px-3 text-base font-semibold text-slate-950 outline-none transition placeholder:text-slate-400 focus:border-blue-700 focus:bg-white",
                  highlightedInputId === "my-midterm-rank" ? "ring-2 ring-rose-400" : "",
                ].join(" ")}
              />
            </label>
          </div>
        </InputSection>

        <InputSection id="section-samples" title="친구 추적 표본" status={sectionStatus.samples}>
          <div className="mb-4 flex items-start justify-between gap-3">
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
            <div
              className={[
                "grid items-end gap-2",
                usesRankModel
                  ? "grid-cols-2 sm:grid-cols-[1fr_1fr_0.72fr_auto]"
                  : "grid-cols-2 sm:grid-cols-[1fr_1fr_auto]",
              ].join(" ")}
            >
              <label className="grid min-w-0 gap-2">
                <span className="text-sm font-bold text-slate-700">친구 중간</span>
                <input
                  id="friend-midterm-score"
                  type="number"
                  inputMode="decimal"
                  min={0}
                  max={100}
                  value={friendDraft.midtermScore}
                  onChange={(event) =>
                    updateFriendDraft("midtermScore", event.target.value)
                  }
                  placeholder="점수"
                  className={[
                    "h-12 min-w-0 rounded-none border border-blue-200 bg-white/70 px-3 text-base font-semibold text-slate-950 outline-none transition placeholder:text-slate-400 focus:border-blue-700 focus:bg-white",
                    highlightedInputId === "friend-midterm-score" ? "ring-2 ring-rose-400" : "",
                  ].join(" ")}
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
              {usesRankModel ? (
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
              ) : null}
              <button
                type="submit"
                aria-label="친구 표본 추가"
                className={[
                  "flex h-12 shrink-0 items-center justify-center rounded-none bg-blue-900 text-white shadow-sm transition hover:bg-blue-800",
                  usesRankModel ? "col-span-2 w-full sm:col-span-1 sm:w-12" : "col-span-2 w-full sm:col-span-1 sm:w-12",
                ].join(" ")}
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
                {sortedFriendSamples.map(({ sample, index }) => (
                  <div
                    key={`${sample.midtermScore}-${sample.finalScore}-${sample.midtermRank ?? "score"}-${index}`}
                    className="flex items-center justify-between gap-2 rounded-none border border-blue-200 bg-white px-3 py-2 shadow-sm"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-slate-950">
                        중간 {sample.midtermScore}점 -&gt; 기말 {sample.finalScore}점
                      </p>
                      {usesRankModel && typeof sample.midtermRank === "number" ? (
                        <p className="mt-0.5 text-xs font-bold text-slate-500">
                          중간 {sample.midtermRank}등 · 변화{" "}
                          {sample.finalScore - sample.midtermScore >= 0 ? "+" : ""}
                          {round(sample.finalScore - sample.midtermScore, 1)}점
                        </p>
                      ) : (
                        <p className="mt-0.5 text-xs font-bold text-slate-500">
                          변화 {sample.finalScore - sample.midtermScore >= 0 ? "+" : ""}
                          {round(sample.finalScore - sample.midtermScore, 1)}점
                        </p>
                      )}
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
          {usesRankModel && analysis.sampleSize > 0 ? (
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
                            {warning.midtermScore}점 기준 추정 {warning.expectedRank}등,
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
        </InputSection>

        {analysis.isReady ? (
          <PrimaryLink href="/analysis">요약 리포트 보기</PrimaryLink>
        ) : (
          <button
            type="button"
            onClick={focusFirstMissingInput}
            className="inline-flex h-12 w-full items-center justify-center gap-2 border border-slate-200 bg-slate-100 px-4 text-base font-bold text-slate-500 shadow-sm transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-900"
          >
            필수 입력 {analysis.missingFields.length}개 남음
          </button>
        )}
      </div>
      </AppFrame>
    </>
  );
}
