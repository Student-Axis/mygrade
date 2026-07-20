"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import {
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
import { LoadingSplash } from "@/components/loading-splash";
import {
  NumberField,
  PredictionModelSwitch,
  PrimaryLink,
  SoftButton,
  StatTile,
  SubjectSelect,
} from "@/components/ui";
import {
  clamp,
  getPredictionModelLabel,
  round,
} from "@/lib/grade-analysis";
import { copyPlainText } from "@/lib/clipboard";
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
        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-blue-200 bg-white shadow-[0_8px_22px_rgba(30,64,175,0.18)] transition hover:scale-105"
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
      className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-blue-200 bg-white shadow-[0_8px_22px_rgba(30,64,175,0.18)]"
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
    isInitialLoading,
    signInWithGoogle,
    signOutAccount,
  } = useGradeModel();
  const [friendDraft, setFriendDraft] = useState({
    midtermScore: "",
    finalScore: "",
  });
  const [shareCopied, setShareCopied] = useState(false);
  const [highlightedInputId, setHighlightedInputId] = useState<string | null>(null);
  const usesStandardStats = input.predictionModel !== "inverseNormal";
  const requiredSteps = [
    {
      label: "과목",
      done: input.subject.trim() !== "" && typeof input.courseStudentCount === "number",
    },
    {
      label: "중간",
      done:
        typeof input.myMidtermScore === "number" &&
        (!usesStandardStats ||
          (typeof input.midtermAverage === "number" &&
            typeof input.midtermSd === "number")),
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
        ? `${input.myMidtermScore}점 입력됨`
        : "내 중간고사 입력 전",
    samples:
      input.friendSamples.length > 0
        ? `${input.friendSamples.length}명 추가됨`
        : "표본 입력 전",
  };

  if (isInitialLoading) {
    return <LoadingSplash />;
  }

  function updateFriendDraft(key: keyof typeof friendDraft, value: string) {
    setFriendDraft((current) => ({ ...current, [key]: value }));
  }

  function addFriendSample() {
    if (
      friendDraft.midtermScore.trim() === "" ||
      friendDraft.finalScore.trim() === ""
    ) {
      return;
    }

    const midtermScore = Number(friendDraft.midtermScore);
    const finalScore = Number(friendDraft.finalScore);
    if (
      !Number.isFinite(midtermScore) ||
      !Number.isFinite(finalScore)
    ) {
      return;
    }

    updateInput("friendSamples", [
      ...input.friendSamples,
      {
        midtermScore: clamp(midtermScore, 0, 100),
        finalScore: clamp(finalScore, 0, 100),
      },
    ]);
    setFriendDraft({ midtermScore: "", finalScore: "" });
  }

  function removeFriendSample(indexToRemove: number) {
    updateInput(
      "friendSamples",
      input.friendSamples.filter((_, index) => index !== indexToRemove),
    );
  }

  async function copyShareLink() {
    const shareUrl = buildShareUrl(input);

    const copied = await copyPlainText(shareUrl);
    if (!copied) {
      window.prompt("링크를 길게 눌러 복사하세요", shareUrl);
      return;
    }

    setShareCopied(true);
    window.setTimeout(() => setShareCopied(false), 1800);
  }

  function focusFirstMissingInput() {
    const targetByMissingField: Record<string, string> = {
      과목: "subject-select",
      "수강자 수": "course-student-count",
      "내 중간 점수": "my-midterm-score",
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
      <AppFrame
        title="성적 입력"
        subtitle={input.subject || undefined}
        reportsReady={analysis.isReady}
        headerEnd={
          <InputProgressCircle
            completed={completedStepCount}
            total={requiredSteps.length}
            progressPercent={progressPercent}
            isReady={analysis.isReady}
            onIncompleteClick={focusFirstMissingInput}
          />
        }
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
            {usesStandardStats ? (
              <>
                <NumberField
                  id="midterm-average"
                  className={highlightedInputId === "midterm-average" ? "ring-2 ring-rose-400" : ""}
                  label="중간 평균"
                  value={input.midtermAverage}
                  min={0}
                  max={100}
                  onChange={(value) => updateInput("midtermAverage", value)}
                />
                <NumberField
                  id="midterm-sd"
                  className={highlightedInputId === "midterm-sd" ? "ring-2 ring-rose-400" : ""}
                  label="중간 표준편차"
                  value={input.midtermSd}
                  min={1}
                  max={40}
                  step={0.1}
                  onChange={(value) => updateInput("midtermSd", value)}
                />
              </>
            ) : null}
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
                "grid-cols-2 sm:grid-cols-[1fr_1fr_auto]",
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
              <button
                type="submit"
                aria-label="친구 표본 추가"
                className={[
                  "flex h-12 shrink-0 items-center justify-center rounded-none bg-blue-900 text-white shadow-sm transition hover:bg-blue-800",
                  "col-span-2 w-full sm:col-span-1 sm:w-12",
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
                    key={`${sample.midtermScore}-${sample.finalScore}-${index}`}
                    className="flex items-center justify-between gap-2 rounded-none border border-blue-200 bg-white px-3 py-2 shadow-sm"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-slate-950">
                        중간 {sample.midtermScore}점 -&gt; 기말 {sample.finalScore}점
                      </p>
                      <p className="mt-0.5 text-xs font-bold text-slate-500">
                        변화 {sample.finalScore - sample.midtermScore >= 0 ? "+" : ""}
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
          <div className="mt-3 grid grid-cols-3 gap-2">
            <StatTile
              label="기말 추정"
              value={analysis.sampleSize > 0 ? `${round(analysis.sampleMean, 1)}점` : "-"}
            />
            <StatTile
              label="점수 변화"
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
              label="분포 모델"
              value={getPredictionModelLabel(analysis.predictionModel)}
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
  );
}
