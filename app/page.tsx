"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Check, Share2, LogIn, LogOut, Plus, X } from "lucide-react";

import { AppFrame } from "@/components/app-frame";
import { LoadingSplash } from "@/components/loading-splash";

import {
  NumberField,
  PredictionModelSwitch,
  PredictionTargetSwitch,
  CircleButton,
  SubjectSelect,
  Toast,
} from "@/components/ui";

import { clamp, getPredictionTargetLabel, round } from "@/lib/grade-analysis";

import { copyPlainText } from "@/lib/clipboard";
import { buildShareUrl } from "@/lib/grade-share";
import { useGradeModel } from "@/lib/use-grade-model";

type FriendDraft = {
  midtermScore: string;
  finalScore: string;
};

type FriendDrafts = Record<"midterm" | "final" | "semester", FriendDraft>;

const FRIEND_DRAFT_STORAGE_KEY = "mygrade.friendDrafts.v1";

const TABS = [
  { id: "subject", title: "과목" },
  { id: "midterm", title: "예측 점수" },
  { id: "samples", title: "친구 표본" },
] as const;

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

    (Object.keys(emptyDrafts) as Array<keyof FriendDrafts>).forEach(
      (target) => {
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
      },
    );
  } catch {
    return emptyDrafts;
  }

  return emptyDrafts;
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

  const className =
    "flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-blue-200 bg-white shadow-[0_8px_22px_rgba(30,64,175,0.18)]";

  if (isReady) {
    return (
      <Link
        href="/analysis"
        aria-label="요약 리포트 보기"
        title="리포트 준비됨"
        className={`${className} transition hover:scale-105`}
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
      className={className}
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

  const [shareCopied, setShareCopied] = useState(false);
  const [highlightedInputId, setHighlightedInputId] = useState<string | null>(
    null,
  );
  const [activeTab, setActiveTab] = useState("subject");

  const friendDraft = friendDrafts[input.predictionTarget];

  const needsMidtermScore =
    input.predictionTarget === "midterm" ||
    input.predictionTarget === "semester";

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
      done:
        input.subject.trim() !== "" &&
        typeof input.courseStudentCount === "number",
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

  const sortedFriendSamples = [...activeFriendSamples].sort((a, b) => {
    const scoreGap =
      b.sample.midtermScore +
      b.sample.finalScore -
      (a.sample.midtermScore + a.sample.finalScore);

    return scoreGap === 0 ? a.index - b.index : scoreGap;
  });

  const sectionStatus = {
    subject:
      input.subject.trim() === ""
        ? "과목 선택 전"
        : `${input.subject}${
            typeof input.courseStudentCount === "number"
              ? ` · ${input.courseStudentCount}명`
              : ""
          }`,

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

  const tabs = [
    {
      ...TABS[0],
      status: sectionStatus.subject,
    },
    {
      ...TABS[1],
      status: sectionStatus.score,
    },
    {
      ...TABS[2],
      status: sectionStatus.samples,
    },
  ];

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

  function updateFriendDraft(key: keyof FriendDraft, value: string) {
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
        // 로컬 저장 실패 시에도 입력을 허용한다.
      }

      return nextDrafts;
    });
  }

  function clearFriendDraft(target = input.predictionTarget) {
    setFriendDrafts((current) => {
      const nextDrafts = {
        ...current,
        [target]: {
          midtermScore: "",
          finalScore: "",
        },
      };

      try {
        window.localStorage.setItem(
          FRIEND_DRAFT_STORAGE_KEY,
          JSON.stringify(nextDrafts),
        );
      } catch {
        // 화면의 임시값은 초기화한다.
      }

      return nextDrafts;
    });
  }

  function resetAllInput() {
    resetInput();
    setFriendDrafts(createEmptyFriendDrafts());
    setActiveTab("subject");

    try {
      window.localStorage.removeItem(FRIEND_DRAFT_STORAGE_KEY);
    } catch {
      // 초기화는 계속 진행한다.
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

    if (!Number.isFinite(midtermScore) || !Number.isFinite(finalScore)) {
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

    const targetId =
      targetByMissingField[analysis.missingFields[0] ?? ""] ?? "subject-select";

    const target = document.getElementById(targetId);

    if (!target) return;

    const sectionTabs: Record<string, string> = {
      "subject-select": "subject",
      "course-student-count": "subject",
      "midterm-average": "subject",
      "midterm-sd": "subject",
      "my-midterm-score": "midterm",
      "my-final-score": "midterm",
      "friend-midterm-score": "samples",
      "friend-final-score": "samples",
    };

    setActiveTab(sectionTabs[targetId] ?? "subject");
    setHighlightedInputId(targetId);

    window.setTimeout(() => {
      setHighlightedInputId((current) =>
        current === targetId ? null : current,
      );
    }, 1600);

    window.requestAnimationFrame(() => {
      target.scrollIntoView({
        behavior: "smooth",
        block: "center",
      });

      if (
        target instanceof HTMLInputElement ||
        target instanceof HTMLSelectElement ||
        target instanceof HTMLTextAreaElement
      ) {
        target.focus({ preventScroll: true });
      }
    });
  }

  const tabButtonClass = (active: boolean) =>
    [
      "flex min-h-[56px] w-full items-center gap-3 border px-3 py-2.5 text-left transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 sm:px-4",
      active
        ? "border-blue-900 bg-blue-900 text-white"
        : "border-blue-200 bg-white text-slate-600 hover:bg-blue-50",
    ].join(" ");

  return (
    <AppFrame
      title="성적 입력"
      subtitle={
        input.subject ? `(과목명) ${input.subject}` : "과목명을 입력하세요"
      }
      reportsReady={analysis.isReady}
      headerEnd={
        <div className="flex gap-2">
          <InputProgressCircle
            completed={completedStepCount}
            total={requiredSteps.length}
            progressPercent={progressPercent}
            isReady={analysis.isReady}
            onIncompleteClick={focusFirstMissingInput}
          />

          {!user && (
            <CircleButton onClick={resetAllInput} color="red" label="입력 초기화">
              <X size={18} strokeWidth={2} aria-hidden="true" />
            </CircleButton>
          )}
        </div>
      }
      action={
        <div className="flex items-center gap-1.5">
          <Link
            href="/documents"
            className="flex h-10 w-14 shrink-0 items-center justify-center rounded-xl border border-blue-100 bg-blue-50 text-sm font-bold text-blue-900 transition hover:bg-blue-100"
          >
            문서함
          </Link>

          {!user ? (
            <button
              type="button"
              onClick={signInWithGoogle}
              disabled={!authReady}
              className="flex h-10 w-20 shrink-0 items-center justify-center rounded-xl bg-blue-900 text-sm font-bold text-white transition disabled:cursor-not-allowed disabled:bg-slate-300"
            >
              <LogIn className="mr-1 h-3.5 w-3.5" />
              {authReady ? "로그인" : "준비 중"}
            </button>
          ) : (
            <button
              type="button"
              onClick={signOutAccount}
              className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-xl border border-blue-100 bg-blue-50 px-3 text-sm font-bold text-blue-900 transition hover:bg-blue-100"
            >
              <LogOut className="h-3.5 w-3.5" />
              로그아웃
            </button>
          )}
        </div>
      }
    >
      <div className="grid min-w-0 gap-4">
        {shareImported && (
          <div className="border border-emerald-100 bg-emerald-50 px-4 py-3 text-sm font-bold text-emerald-700">
            공유 데이터 적용됨
          </div>
        )}

        <Toast
          visible={shareCopied}
          message="공유 링크가 복사되었습니다. 링크를 통해 과목 정보를 불러올 수 있습니다."
        />

        {/* Vertical Input Layout */}
        <div className="grid min-w-0 grid-cols-1 gap-4">
          {/* Navigation */}
          <nav
            aria-label="성적 입력 단계"
            className="grid w-full grid-cols-1 gap-2"
          >
            {tabs.map((tab, index) => {
              const active = activeTab === tab.id;

              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  aria-current={active ? "step" : undefined}
                  className={tabButtonClass(active)}
                >
                  <span
                    className={[
                      "flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold",
                      active
                        ? "bg-white/15 text-white"
                        : "bg-blue-50 text-blue-900",
                    ].join(" ")}
                  >
                    {index + 1}
                  </span>

                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-bold">{tab.title}</span>

                    <span
                      className={[
                        "mt-0.5 block text-xs font-semibold",
                        active ? "text-blue-100" : "text-slate-600",
                      ].join(" ")}
                    >
                      {tab.status}
                    </span>
                  </span>

                  {requiredSteps[index].done && (
                    <Check
                      className={[
                        "h-4 w-4 shrink-0",
                        active ? "text-white" : "text-blue-700",
                      ].join(" ")}
                    />
                  )}
                </button>
              );
            })}

            {analysis.isReady && (
              <Link
                href="/analysis"
                className={[
                  tabButtonClass(false),
                  "justify-start font-bold",
                ].join(" ")}
              >
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-blue-50 text-blue-900">
                  <Check className="h-4 w-4" />
                </span>

                <span className="text-sm font-bold">요약 리포트 보기</span>
              </Link>
            )}
          </nav>

          {/* Tab Content */}
          <div className="min-w-0 bg-white">
            {/* Subject */}
            {activeTab === "subject" && (
              <section>
                <div className="flex min-h-14 items-center justify-between gap-3 border-b border-blue-200/80 px-3 py-2.5 sm:px-4">
                  <div className="min-w-0">
                    <h3 className="text-base font-bold text-slate-900">과목</h3>

                    <p className="mt-0.5 break-keep text-xs font-medium leading-5 text-slate-600">
                      {sectionStatus.subject}
                    </p>
                  </div>

                  <CircleButton
                    onClick={copyShareLink}
                    label="공통 입력값 공유"
                    color="blue"
                    bordered={false}
                  >
                    {shareCopied ? (
                      <Check className="h-5 w-5 stroke-[2]" />
                    ) : (
                      <Share2 className="h-5 w-5 stroke-[2]" />
                    )}
                  </CircleButton>
                </div>

                <div className="px-3 py-4 sm:px-4">
                  <div className="grid gap-3 sm:grid-cols-2">
                    <PredictionTargetSwitch
                      value={input.predictionTarget}
                      onChange={(value) =>
                        updateInput("predictionTarget", value)
                      }
                    />

                    <PredictionModelSwitch
                      value={input.predictionModel}
                      onChange={(value) =>
                        updateInput("predictionModel", value)
                      }
                      locked={input.predictionTarget !== "semester"}
                    />

                    <div className="grid w-full min-w-0 items-end gap-3 min-[400px]:grid-cols-[minmax(0,1.25fr)_minmax(0,0.75fr)]">
                      <SubjectSelect
                        id="subject-select"
                        className={
                          highlightedInputId === "subject-select"
                            ? "ring-2 ring-rose-400"
                            : ""
                        }
                        label="과목명"
                        value={input.subject}
                        onChange={(value) => updateInput("subject", value)}
                      />

                      <NumberField
                        id="course-student-count"
                        labelClassName="grid min-w-0 flex-1 gap-2"
                        className={
                          highlightedInputId === "course-student-count"
                            ? "ring-2 ring-rose-400"
                            : ""
                        }
                        label="수강자 수"
                        value={input.courseStudentCount}
                        min={1}
                        max={999}
                        onChange={(value) =>
                          updateInput("courseStudentCount", value)
                        }
                      />
                    </div>

                    <div className="flex w-full min-w-0 items-end gap-2">
                      {input.predictionTarget === "semester" && (
                        <NumberField
                          id="midterm-average"
                          labelClassName="grid min-w-0 flex-1 gap-2"
                          className={
                            highlightedInputId === "midterm-average"
                              ? "ring-2 ring-rose-400"
                              : ""
                          }
                          label={
                            usesStandardStats ? "중간 평균" : "중간 평균 (선택)"
                          }
                          value={input.midtermAverage}
                          min={0}
                          max={100}
                          onChange={(value) =>
                            updateInput("midtermAverage", value)
                          }
                        />
                      )}

                      {input.predictionTarget === "semester" &&
                        usesStandardStats && (
                          <NumberField
                            id="midterm-sd"
                            labelClassName="grid min-w-0 flex-1 gap-2"
                            className={
                              highlightedInputId === "midterm-sd"
                                ? "ring-2 ring-rose-400"
                                : ""
                            }
                            label="중간 표준편차"
                            value={input.midtermSd}
                            min={1}
                            max={40}
                            step={0.1}
                            onChange={(value) =>
                              updateInput("midtermSd", value)
                            }
                          />
                        )}
                    </div>
                  </div>
                </div>
              </section>
            )}

            {/* Prediction Scores */}
            {activeTab === "midterm" && (
              <section>
                <div className="border-b border-blue-200/80 px-3 py-2.5 sm:px-4">
                  <h3 className="text-base font-bold text-slate-900">
                    {`${getPredictionTargetLabel(input.predictionTarget)} 예측 점수`}
                  </h3>

                  <p className="mt-0.5 text-xs font-bold text-slate-400">
                    {sectionStatus.score}
                  </p>
                </div>

                <div className="p-4">
                  <div className="grid grid-cols-2 gap-3">
                    {needsMidtermScore && (
                      <NumberField
                        id="my-midterm-score"
                        className={
                          highlightedInputId === "my-midterm-score"
                            ? "ring-2 ring-rose-400"
                            : ""
                        }
                        label="내 중간 점수"
                        value={input.myMidtermScore}
                        min={0}
                        max={100}
                        onChange={(value) =>
                          updateInput("myMidtermScore", value)
                        }
                      />
                    )}

                    {needsFinalScore && (
                      <NumberField
                        id="my-final-score"
                        className={
                          highlightedInputId === "my-final-score"
                            ? "ring-2 ring-rose-400"
                            : ""
                        }
                        label="내 기말 점수"
                        value={input.myFinalScore}
                        min={0}
                        max={100}
                        onChange={(value) =>
                          updateInput(
                            "myFinalScore",
                            value === "" ? "" : clamp(value, 0, 100),
                          )
                        }
                      />
                    )}
                  </div>
                </div>
              </section>
            )}

            {/* Friend Samples */}
            {activeTab === "samples" && (
              <section>
                <div className="border-b border-blue-200/80 px-3 py-2.5 sm:px-4">
                  <h3 className="text-base font-bold text-slate-900">
                    {`${getPredictionTargetLabel(input.predictionTarget)} 친구 표본`}
                  </h3>

                  <p className="mt-0.5 text-xs font-bold text-slate-400">
                    {sectionStatus.samples}
                  </p>
                </div>

                <div className="p-4">
                  <form
                    className="grid gap-3"
                    onSubmit={(event) => {
                      event.preventDefault();
                      addFriendSample();
                    }}
                  >
                    <div className="flex w-full min-w-0 items-end gap-2">
                      {input.predictionTarget !== "final" && (
                        <label className="grid min-w-0 flex-1 gap-2">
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
                              updateFriendDraft(
                                "midtermScore",
                                event.target.value,
                              )
                            }
                            placeholder="점수"
                            className={[
                              "h-12 min-w-0 rounded-none border border-blue-200 bg-white/70 px-3 text-base font-semibold text-slate-950 outline-none transition placeholder:text-slate-400 focus:border-blue-700 focus:bg-white",
                              highlightedInputId === "friend-midterm-score"
                                ? "ring-2 ring-rose-400"
                                : "",
                            ].join(" ")}
                          />
                        </label>
                      )}

                      {input.predictionTarget !== "midterm" && (
                        <label className="grid min-w-0 flex-1 gap-2">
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
                              updateFriendDraft(
                                "finalScore",
                                event.target.value,
                              )
                            }
                            placeholder="점수"
                            className={[
                              "h-12 min-w-0 rounded-none border border-blue-200 bg-white/70 px-3 text-base font-semibold text-slate-950 outline-none transition placeholder:text-slate-400 focus:border-blue-700 focus:bg-white",
                              highlightedInputId === "friend-final-score"
                                ? "ring-2 ring-rose-400"
                                : "",
                            ].join(" ")}
                          />
                        </label>
                      )}

                      <button
                        type="submit"
                        aria-label="친구 표본 추가"
                        className="flex h-12 w-12 shrink-0 items-center justify-center rounded-none bg-blue-900 text-white shadow-sm transition hover:bg-blue-800"
                      >
                        <Plus className="h-5 w-5" />
                      </button>
                    </div>
                  </form>

                  <div className="mt-2">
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

                              {input.predictionTarget === "semester" && (
                                <p className="mt-0.5 text-xs font-bold text-slate-500">
                                  변화{" "}
                                  {sample.finalScore - sample.midtermScore >= 0
                                    ? "+"
                                    : ""}
                                  {round(
                                    sample.finalScore - sample.midtermScore,
                                    1,
                                  )}
                                  점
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
                </div>
              </section>
            )}
          </div>
        </div>
      </div>
    </AppFrame>
  );
}
