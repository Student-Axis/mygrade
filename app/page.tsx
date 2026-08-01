"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import {
  ChevronDown,
  Check,
  Link2,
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
  PredictionTargetSwitch,
  PrimaryLink,
  SoftButton,
  StatTile,
  SubjectSelect,
} from "@/components/ui";
import {
  clamp,
  getPredictionModelLabel,
  getPredictionTargetLabel,
  round,
} from "@/lib/grade-analysis";
import { copyPlainText } from "@/lib/clipboard";
import { buildShareUrl } from "@/lib/grade-share";
import { useGradeModel } from "@/lib/use-grade-model";

type FriendDraft = {
  midtermScore: string;
  finalScore: string;
};

type FriendDrafts = Record<"midterm" | "final" | "semester", FriendDraft>;

const FRIEND_DRAFT_STORAGE_KEY = "mygrade.friendDrafts.v1";

function createEmptyFriendDrafts(): FriendDrafts {
  return {
    midterm: { midtermScore: "", finalScore: "" },
    final: { midtermScore: "", finalScore: "" },
    semester: { midtermScore: "", finalScore: "" },
  };
}

function readStoredFriendDrafts(): FriendDrafts {
  const emptyDrafts = createEmptyFriendDrafts();

  try {
    const storedValue = window.localStorage.getItem(FRIEND_DRAFT_STORAGE_KEY);
    if (!storedValue) return emptyDrafts;

    const storedDrafts = JSON.parse(storedValue) as Partial<
      Record<keyof FriendDrafts, Partial<FriendDraft>>
    >;

    (Object.keys(emptyDrafts) as Array<keyof FriendDrafts>).forEach((target) => {
      const storedDraft = storedDrafts[target];

      emptyDrafts[target] = {
        midtermScore:
          typeof storedDraft?.midtermScore === "string"
            ? storedDraft.midtermScore
            : "",
        finalScore:
          typeof storedDraft?.finalScore === "string"
            ? storedDraft.finalScore
            : "",
      };
    });
  } catch {
    return emptyDrafts;
  }

  return emptyDrafts;
}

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
    user,
    authReady,
    isInitialLoading,
    signInWithGoogle,
    signOutAccount,
  } = useGradeModel();
  const [friendDrafts, setFriendDrafts] = useState<FriendDrafts>(
    createEmptyFriendDrafts,
  );
  const friendDraft = friendDrafts[input.predictionTarget];
  const [shareCopied, setShareCopied] = useState(false);
  const [highlightedInputId, setHighlightedInputId] = useState<string | null>(null);
  const needsMidtermScore =
    input.predictionTarget === "midterm" || input.predictionTarget === "semester";
  const needsFinalScore =
    input.predictionTarget === "final" || input.predictionTarget === "semester";
  const usesStandardStats =
    input.predictionTarget === "semester" &&
    input.predictionModel !== "inverseNormal";
  const activeFriendSamples = input.friendSamples
    .map((sample, index) => ({ sample, index }))
    .filter(
      ({ sample }) =>
        !sample.predictionTarget ||
        sample.predictionTarget === "semester" ||
        sample.predictionTarget === input.predictionTarget,
    );
  const requiredSteps = [
    {
      label: "과목",
      done: input.subject.trim() !== "" && typeof input.courseStudentCount === "number",
    },
    {
      label: "점수",
      done:
        (!needsMidtermScore || typeof input.myMidtermScore === "number") &&
        (!needsFinalScore || typeof input.myFinalScore === "number") &&
        (!usesStandardStats ||
          (typeof input.midtermAverage === "number" &&
            typeof input.midtermSd === "number")),
    },
    {
      label: "표본",
      done: activeFriendSamples.length > 0,
    },
  ];
  const completedStepCount = requiredSteps.filter((step) => step.done).length;
  const progressPercent = (completedStepCount / requiredSteps.length) * 100;
  const sortedFriendSamples = activeFriendSamples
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
    score:
      input.predictionTarget === "midterm"
        ? typeof input.myMidtermScore === "number"
          ? `중간 ${input.myMidtermScore}점 입력됨`
          : "내 중간고사 입력 전"
        : input.predictionTarget === "final"
          ? typeof input.myFinalScore === "number"
            ? `기말 ${input.myFinalScore}점 입력됨`
            : "내 기말고사 입력 전"
          : typeof input.myMidtermScore === "number" &&
              typeof input.myFinalScore === "number"
            ? `중간 ${input.myMidtermScore}점 · 기말 ${input.myFinalScore}점`
            : "중간·기말 점수 입력 전",
    samples:
      activeFriendSamples.length > 0
        ? `${activeFriendSamples.length}명 추가됨`
        : "표본 입력 전",
  };

  useEffect(() => {
    let cancelled = false;

    queueMicrotask(() => {
      if (!cancelled) {
        setFriendDrafts(readStoredFriendDrafts());
      }
    });

    return () => {
      cancelled = true;
    };
  }, []);

  if (isInitialLoading) {
    return <LoadingSplash />;
  }

  function updateFriendDraft(key: keyof typeof friendDraft, value: string) {
    setFriendDrafts((current) => {
      const nextDrafts = {
        ...current,
        [input.predictionTarget]: {
          ...current[input.predictionTarget],
          [key]: value,
        },
      };

      try {
        window.localStorage.setItem(
          FRIEND_DRAFT_STORAGE_KEY,
          JSON.stringify(nextDrafts),
        );
      } catch {
        // 기기 저장 공간을 사용할 수 없어도 점수 입력 자체는 계속 허용한다.
      }

      return nextDrafts;
    });
  }

  function clearFriendDraft(target = input.predictionTarget) {
    setFriendDrafts((current) => {
      const nextDrafts = {
        ...current,
        [target]: { midtermScore: "", finalScore: "" },
      };

      try {
        window.localStorage.setItem(
          FRIEND_DRAFT_STORAGE_KEY,
          JSON.stringify(nextDrafts),
        );
      } catch {
        // 기기 저장 공간을 사용할 수 없어도 화면의 임시값은 지운다.
      }

      return nextDrafts;
    });
  }

  function resetAllInput() {
    resetInput();
    setFriendDrafts(createEmptyFriendDrafts());

    try {
      window.localStorage.removeItem(FRIEND_DRAFT_STORAGE_KEY);
    } catch {
      // 저장 공간을 사용할 수 없는 환경에서도 초기화는 계속 진행한다.
    }
  }

  function addFriendSample() {
    const needsFriendMidterm = input.predictionTarget !== "final";
    const needsFriendFinal = input.predictionTarget !== "midterm";
    if (
      (needsFriendMidterm && friendDraft.midtermScore.trim() === "") ||
      (needsFriendFinal && friendDraft.finalScore.trim() === "")
    ) {
      return;
    }

    const midtermScore = needsFriendMidterm
      ? Number(friendDraft.midtermScore)
      : Number(friendDraft.finalScore);
    const finalScore = needsFriendFinal
      ? Number(friendDraft.finalScore)
      : Number(friendDraft.midtermScore);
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
        predictionTarget: input.predictionTarget,
      },
    ]);
    clearFriendDraft();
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
      "친구 추적 표본":
        input.predictionTarget === "final"
          ? "friend-final-score"
          : "friend-midterm-score",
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
          <div className="flex min-w-0 flex-wrap items-center justify-end gap-1.5">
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
            {!user ? (
              <SoftButton onClick={resetAllInput}>
                <RotateCcw className="mr-1.5 h-4 w-4" />
                초기화
              </SoftButton>
            ) : null}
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
            <PredictionTargetSwitch
              value={input.predictionTarget}
              onChange={(value) => updateInput("predictionTarget", value)}
            />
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
                locked={input.predictionTarget !== "semester"}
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

        <InputSection
          id="section-midterm"
          title={`${getPredictionTargetLabel(input.predictionTarget)} 예측 점수`}
          status={sectionStatus.score}
        >
          <div className="grid grid-cols-2 gap-3">
            {needsMidtermScore ? (
              <NumberField
                id="my-midterm-score"
                className={highlightedInputId === "my-midterm-score" ? "ring-2 ring-rose-400" : ""}
                label="내 중간 점수"
                value={input.myMidtermScore}
                min={0}
                max={100}
                onChange={(value) => updateInput("myMidtermScore", value)}
              />
            ) : null}
            {needsFinalScore ? (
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
            ) : null}
            {input.predictionTarget === "semester" ? (
              <NumberField
                id="midterm-average"
                className={highlightedInputId === "midterm-average" ? "ring-2 ring-rose-400" : ""}
                label={usesStandardStats ? "중간 평균" : "중간 평균 (선택)"}
                value={input.midtermAverage}
                min={0}
                max={100}
                onChange={(value) => updateInput("midtermAverage", value)}
              />
            ) : null}
            {input.predictionTarget === "semester" && usesStandardStats ? (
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
            ) : null}
          </div>
          <p className="mt-3 text-xs font-bold leading-5 text-slate-500">
            {input.predictionTarget === "midterm"
              ? "중간고사 예측에는 내 중간 점수만 사용합니다."
              : input.predictionTarget === "final"
                ? "기말고사 예측에는 내 기말 점수만 사용합니다."
                : "학기말 예측은 중간·기말 점수를 같은 비율로 합산합니다."}
          </p>
        </InputSection>

        <InputSection
          id="section-samples"
          title={`${getPredictionTargetLabel(input.predictionTarget)} 친구 표본`}
          status={sectionStatus.samples}
        >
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
                input.predictionTarget === "semester"
                  ? "grid-cols-2 sm:grid-cols-[1fr_1fr_auto]"
                  : "grid-cols-[minmax(0,1fr)_auto]",
              ].join(" ")}
            >
              {input.predictionTarget !== "final" ? (
                <label className="grid min-w-0 gap-2">
                  <span className="text-sm font-bold text-slate-700">
                    친구 중간 점수
                  </span>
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
              ) : null}
              {input.predictionTarget !== "midterm" ? (
                <label className="grid min-w-0 gap-2">
                  <span className="text-sm font-bold text-slate-700">
                    친구 기말 점수
                  </span>
                  <input
                    id="friend-final-score"
                    type="number"
                    inputMode="decimal"
                    min={0}
                    max={100}
                    value={friendDraft.finalScore}
                    onChange={(event) =>
                      updateFriendDraft("finalScore", event.target.value)
                    }
                    placeholder="점수"
                    className={[
                      "h-12 min-w-0 rounded-none border border-blue-200 bg-white/70 px-3 text-base font-semibold text-slate-950 outline-none transition placeholder:text-slate-400 focus:border-blue-700 focus:bg-white",
                      highlightedInputId === "friend-final-score" ? "ring-2 ring-rose-400" : "",
                    ].join(" ")}
                  />
                </label>
              ) : null}
              <button
                type="submit"
                aria-label="친구 표본 추가"
                className={[
                  "flex h-12 shrink-0 items-center justify-center rounded-none bg-blue-900 text-white shadow-sm transition hover:bg-blue-800",
                  input.predictionTarget === "semester"
                    ? "col-span-2 w-full sm:col-span-1 sm:w-12"
                    : "w-12",
                ].join(" ")}
              >
                <Plus className="h-5 w-5" />
              </button>
            </div>
          </form>
          <p className="mt-2 text-xs font-bold leading-5 text-slate-500">
            입력 중인 친구 점수는 이 기기에 자동으로 임시 저장됩니다.
          </p>
          <div className="mt-3 min-h-12 rounded-none border border-blue-200 bg-white/70 p-2">
            {sortedFriendSamples.length > 0 ? (
              <div className="grid gap-2">
                {sortedFriendSamples.map(({ sample, index }) => (
                  <div
                    key={`${sample.midtermScore}-${sample.finalScore}-${index}`}
                    className="flex items-center justify-between gap-2 rounded-none border border-blue-200 bg-white px-3 py-2 shadow-sm"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-slate-950">
                        {input.predictionTarget === "midterm"
                          ? `중간 ${sample.midtermScore}점`
                          : input.predictionTarget === "final"
                            ? `기말 ${sample.finalScore}점`
                            : `중간 ${sample.midtermScore}점 → 기말 ${sample.finalScore}점`}
                      </p>
                      {input.predictionTarget === "semester" ? (
                        <p className="mt-0.5 text-xs font-bold text-slate-500">
                          변화 {sample.finalScore - sample.midtermScore >= 0 ? "+" : ""}
                          {round(sample.finalScore - sample.midtermScore, 1)}점
                        </p>
                      ) : null}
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
          <div className="mt-3 grid grid-cols-1 gap-2 min-[380px]:grid-cols-3">
            {input.predictionTarget !== "semester" ? (
              <StatTile
                label={`${getPredictionTargetLabel(input.predictionTarget)} 평균 추정`}
                value={
                  analysis.sampleSize > 0
                    ? `${round(analysis.sampleMean, 1)}점`
                    : "-"
                }
              />
            ) : analysis.estimatedFinalAverageFromCumulative50Cutoff !== null ? (
              <StatTile
                label="기말 평균 추정"
                value={`${round(
                  analysis.estimatedFinalAverageFromCumulative50Cutoff,
                  1,
                )}점`}
              />
            ) : null}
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
