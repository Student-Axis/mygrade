"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  ClipboardCheck,
  ClipboardList,
  Database,
  FileText,
  LineChart,
  Menu,
  RotateCcw,
  X,
} from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { registerAppUser } from "@/lib/admin-firestore";
import { getFirebaseClient } from "@/lib/firebase";
import { isSurveyAdmin } from "@/lib/survey-firestore";

const TUTORIAL_STORAGE_KEY = "mygrade.tutorial.v1.completed";

const tabs = [
  { href: "/", label: "입력", icon: ClipboardList },
  { href: "/analysis", label: "요약", icon: FileText },
  { href: "/targets", label: "상세", icon: LineChart },
];

const tutorialSteps = [
  {
    title: "과목과 내 점수를 입력하세요",
    description:
      "과목, 수강 인원, 중간·기말 점수를 입력하면 내 합산점수를 계산할 수 있어요.",
    icon: ClipboardList,
  },
  {
    title: "친구 표본을 추가하세요",
    description:
      "친구들의 중간·기말 점수를 함께 입력할수록 기말 분포와 예상 등급을 더 구체적으로 분석해요.",
    icon: Database,
  },
  {
    title: "요약과 상세 결과를 확인하세요",
    description:
      "아래 메뉴에서 예상 등수·등급 가능성과 등급별 목표점수, 점수 분포를 확인할 수 있어요.",
    icon: LineChart,
  },
] as const;

export function AppFrame({
  title,
  subtitle,
  children,
  action,
  headerEnd,
  reportsReady = true,
}: {
  title: string;
  subtitle?: string;
  children: ReactNode;
  action?: ReactNode;
  headerEnd?: ReactNode;
  reportsReady?: boolean;
}) {
  const pathname = usePathname();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [tutorialOpen, setTutorialOpen] = useState(false);
  const [tutorialStep, setTutorialStep] = useState(0);
  const [showAdminCenter, setShowAdminCenter] = useState(false);

  useEffect(() => {
    document.title = `${title} | 내신등급 전망대`;
  }, [title]);

  useEffect(() => {
    let cancelled = false;
    let unsubscribe: (() => void) | undefined;

    void getFirebaseClient()
      .then(({ auth, authModule }) => {
        if (cancelled) return;

        unsubscribe = authModule.onAuthStateChanged(auth, (user) => {
          if (!user) {
            setShowAdminCenter(false);
            return;
          }

          void registerAppUser(user).catch(() => {
            // 사용자 집계 실패가 일반 화면 사용을 막지 않게 한다.
          });
          void isSurveyAdmin(user.uid)
            .then((isAdmin) => {
              if (!cancelled) setShowAdminCenter(isAdmin);
            })
            .catch(() => {
              if (!cancelled) setShowAdminCenter(false);
            });
        });
      })
      .catch(() => {
        if (!cancelled) setShowAdminCenter(false);
      });

    return () => {
      cancelled = true;
      unsubscribe?.();
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    let shouldOpen = true;

    try {
      shouldOpen = window.localStorage.getItem(TUTORIAL_STORAGE_KEY) !== "true";
    } catch {
      shouldOpen = true;
    }

    if (shouldOpen) {
      queueMicrotask(() => {
        if (!cancelled) setTutorialOpen(true);
      });
    }

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!tutorialOpen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        completeTutorial();
      }
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [tutorialOpen]);

  function completeTutorial() {
    try {
      window.localStorage.setItem(TUTORIAL_STORAGE_KEY, "true");
    } catch {
      // 저장소를 사용할 수 없는 환경에서는 현재 세션에서만 닫는다.
    }

    setTutorialOpen(false);
    setTutorialStep(0);
  }

  function openTutorial() {
    setSidebarOpen(false);
    setTutorialStep(0);
    setTutorialOpen(true);
  }

  const currentTutorialStep = tutorialSteps[tutorialStep];
  const TutorialIcon = currentTutorialStep.icon;
  const isLastTutorialStep = tutorialStep === tutorialSteps.length - 1;

  return (
    <main className="min-h-dvh w-full overflow-x-hidden text-slate-900">
      <div className="relative min-h-dvh w-full bg-white/70 shadow-[0_0_0_1px_rgba(30,64,175,0.08)] sm:mx-auto sm:max-w-3xl">
        <div className="pointer-events-none absolute inset-y-0 left-12 w-px bg-rose-200/80" />
        <header className="sticky top-0 z-20 border-b border-blue-200/70 bg-white/90 px-3 pb-3 pt-4 backdrop-blur sm:px-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex min-w-0 items-center gap-2">
              <button
                type="button"
                aria-label="안내 메뉴 열기"
                aria-expanded={sidebarOpen}
                aria-controls="app-sidebar"
                onClick={() => setSidebarOpen(true)}
                className="flex h-9 w-9 shrink-0 items-center justify-center border border-blue-200 bg-white text-blue-900 transition hover:bg-blue-50"
              >
                <Menu className="h-5 w-5" />
              </button>
              <Link href="/" className="flex min-w-0 items-center gap-2">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center border-b-2 border-blue-700 text-sm font-bold text-blue-800">
                  내
                </span>
                <span className="min-w-0">
                  <span className="block text-sm font-bold text-blue-900">
                    내신등급 전망대
                  </span>
                  <span className="block truncate text-xs font-semibold text-slate-500">
                    Grade Observatory
                  </span>
                </span>
              </Link>
            </div>
            {action ? (
              <div className="w-full min-w-0 sm:w-auto">
                <div className="flex flex-wrap justify-end gap-y-1.5">{action}</div>
              </div>
            ) : null}
          </div>
          <div className="mt-4 flex items-end justify-between gap-3">
            <div className="min-w-0">
              <h1 className="truncate text-2xl font-bold tracking-normal text-slate-900">
                {title}
              </h1>
              {subtitle ? (
                <p className="mt-1 truncate text-sm font-medium text-slate-500">{subtitle}</p>
              ) : null}
            </div>
            {headerEnd ? <div className="shrink-0">{headerEnd}</div> : null}
          </div>
        </header>

        <div className="relative px-3 pb-36 pt-3 sm:px-4 sm:pt-4">{children}</div>

        <nav className="fixed inset-x-0 bottom-0 z-30 border-t-2 border-blue-200 bg-white px-3 pb-[calc(env(safe-area-inset-bottom)+0.75rem)] pt-2.5 shadow-[0_-14px_30px_rgba(30,64,175,0.18)]">
          <div className="grid w-full grid-cols-3 gap-2 sm:mx-auto sm:max-w-3xl">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const active =
                tab.href === "/" ? pathname === "/" : pathname.startsWith(tab.href);
              const disabled = tab.href !== "/" && !reportsReady;
              const className = [
                "flex h-14 flex-col items-center justify-center gap-1 border-2 text-xs font-bold shadow-sm transition sm:flex-row sm:gap-2 sm:text-sm",
                disabled
                  ? "cursor-not-allowed border-slate-200 bg-slate-100 text-slate-400"
                  : active
                    ? "border-blue-900 bg-blue-900 text-white shadow-[0_8px_18px_rgba(30,64,175,0.24)]"
                    : "border-blue-200 bg-blue-50 text-blue-900 hover:border-blue-400 hover:bg-white",
              ].join(" ");

              if (disabled) {
                return (
                  <button
                    key={tab.href}
                    type="button"
                    aria-disabled="true"
                    title="필수 입력을 먼저 완료하세요"
                    className={className}
                  >
                    <Icon className="h-5 w-5" />
                    <span>{tab.label}</span>
                  </button>
                );
              }

              return (
                <Link
                  key={tab.href}
                  href={tab.href}
                  prefetch={false}
                  className={className}
                >
                  <Icon className="h-5 w-5" />
                  <span>{tab.label}</span>
                </Link>
              );
            })}
          </div>
        </nav>

        {sidebarOpen ? (
          <div className="fixed inset-0 z-[70]">
            <button
              type="button"
              aria-label="안내 메뉴 닫기"
              onClick={() => setSidebarOpen(false)}
              className="absolute inset-0 bg-slate-950/30 backdrop-blur-[1px]"
            />
            <aside
              id="app-sidebar"
              aria-label="앱 안내"
              className="relative flex h-full w-[min(22rem,calc(100vw-1.5rem))] flex-col overflow-hidden border-r border-blue-100 bg-slate-50 shadow-[18px_0_42px_rgba(15,23,42,0.18)]"
            >
              <div className="flex items-center justify-between gap-3 border-b border-blue-100 bg-white px-4 py-4">
                <div className="flex min-w-0 items-center gap-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-900 text-sm font-black text-white shadow-[0_8px_18px_rgba(30,58,138,0.2)]">
                    내
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-blue-950">
                      내신등급 전망대
                    </p>
                    <p className="mt-0.5 text-xs font-semibold text-slate-500">
                      도움말과 계산 안내
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  aria-label="안내 메뉴 닫기"
                  onClick={() => setSidebarOpen(false)}
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-blue-100 bg-blue-50 text-blue-900 transition hover:bg-blue-100"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="grid min-h-0 flex-1 gap-3 overflow-y-auto p-4">
                <section className="rounded-2xl border border-blue-100 bg-white p-4 shadow-[0_8px_24px_rgba(30,64,175,0.06)]">
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-blue-900">
                      <BookOpen className="h-4 w-4" />
                    </span>
                    <div>
                      <p className="text-sm font-bold text-slate-950">예측은 이렇게 해요</p>
                      <p className="mt-0.5 text-[11px] font-semibold text-slate-400">
                        입력부터 결과까지 3단계
                      </p>
                    </div>
                  </div>

                  <ol className="mt-4 grid gap-3">
                    {[
                      ["1", "예측 대상과 내 점수 선택"],
                      ["2", "같은 과목 친구 점수 추가"],
                      ["3", "예상 등수와 등급 확인"],
                    ].map(([number, label]) => (
                      <li
                        key={number}
                        className="flex items-center gap-3 text-xs font-bold text-slate-600"
                      >
                        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-blue-900 text-[10px] font-black text-white">
                          {number}
                        </span>
                        {label}
                      </li>
                    ))}
                  </ol>

                  <Link
                    href="/methodology"
                    onClick={() => setSidebarOpen(false)}
                    className="mt-4 inline-flex h-11 w-full items-center justify-between rounded-xl bg-blue-900 px-4 text-xs font-bold text-white shadow-[0_8px_18px_rgba(30,58,138,0.18)] transition hover:bg-blue-800"
                  >
                    추정 방식 자세히 보기
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>

                  <div className="mt-2 grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={openTutorial}
                      className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl border border-blue-100 bg-white px-2 text-[11px] font-bold text-blue-900 transition hover:bg-blue-50"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      처음 안내
                    </button>
                    <Link
                      href="/tutorial"
                      onClick={() => setSidebarOpen(false)}
                      className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl border border-blue-100 bg-blue-50 px-2 text-[11px] font-bold text-blue-900 transition hover:bg-blue-100"
                    >
                      <BookOpen className="h-3.5 w-3.5" />
                      상세 튜토리얼
                    </Link>
                  </div>
                  {showAdminCenter ? (
                    <Link
                      href="/admin"
                      onClick={() => setSidebarOpen(false)}
                      className="mt-2 inline-flex h-10 w-full items-center justify-between rounded-xl border border-blue-100 bg-white px-3 text-[11px] font-bold text-blue-900 transition hover:bg-blue-50"
                    >
                      <span className="inline-flex items-center gap-1.5">
                        <ClipboardCheck className="h-3.5 w-3.5" />
                        관리자 센터
                      </span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  ) : null}
                </section>

                <section className="rounded-2xl border border-blue-100 bg-blue-50/70 p-4">
                  <div className="flex items-start gap-3">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-blue-900 shadow-sm">
                      <Database className="h-4 w-4" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-slate-950">내 정보는 안전하게</p>
                      <p className="mt-1.5 break-keep text-xs font-semibold leading-5 text-slate-600">
                        점수는 등급 예측과 내신 문서 저장에만 사용해요. 로그인하면
                        다른 기기에서도 내신 문서를 다시 열 수 있어요.
                      </p>
                    </div>
                  </div>
                  <Link
                    href="/privacy"
                    onClick={() => setSidebarOpen(false)}
                    className="mt-3 inline-flex h-9 w-full items-center justify-between rounded-xl bg-white px-3 text-xs font-bold text-blue-900 shadow-sm transition hover:bg-blue-100"
                  >
                    개인정보방침 보기
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </section>
              </div>

              <div className="border-t border-blue-100 bg-white px-4 pb-[calc(env(safe-area-inset-bottom)+1rem)] pt-3">
                <p className="text-[10px] font-semibold text-slate-400">만든 사람</p>
                <p className="mt-0.5 text-xs font-bold text-slate-700">
                  황현준(hwanghj09) · 이현승
                </p>
              </div>
            </aside>
          </div>
        ) : null}

        {tutorialOpen ? (
          <div className="fixed inset-0 z-[90] flex justify-center bg-white sm:items-center sm:bg-slate-950/45 sm:p-5 sm:backdrop-blur-[2px]">
            <section
              role="dialog"
              aria-modal="true"
              aria-labelledby="tutorial-title"
              className="flex h-dvh w-full flex-col overflow-hidden bg-[#f8fbff] sm:h-auto sm:max-h-[min(46rem,calc(100dvh-2.5rem))] sm:max-w-md sm:border sm:border-blue-200 sm:shadow-[0_24px_70px_rgba(15,23,42,0.28)]"
            >
              <header className="shrink-0 px-5 pb-4 pt-[calc(env(safe-area-inset-top)+1rem)] sm:px-6 sm:pt-6">
                <div className="flex items-center justify-between gap-4">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center border-b-2 border-blue-700 text-sm font-bold text-blue-800">
                      내
                    </span>
                    <span className="truncate text-sm font-bold text-blue-950">
                      내신등급 전망대
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={completeTutorial}
                    className="min-h-11 shrink-0 px-2 text-sm font-bold text-slate-500 transition active:text-blue-900"
                  >
                    건너뛰기
                  </button>
                </div>

                <div
                  className="mt-4 grid grid-cols-3 gap-2"
                  aria-label={`튜토리얼 ${tutorialStep + 1}/${tutorialSteps.length}단계`}
                >
                  {tutorialSteps.map((step, index) => (
                    <span
                      key={step.title}
                      className={[
                        "h-1.5 transition-colors duration-300",
                        index <= tutorialStep ? "bg-blue-900" : "bg-blue-100",
                      ].join(" ")}
                    />
                  ))}
                </div>
              </header>

              <div className="flex min-h-0 flex-1 flex-col items-center justify-center overflow-y-auto px-6 py-5 text-center sm:px-8 sm:py-8">
                <div className="relative flex h-36 w-36 items-center justify-center sm:h-40 sm:w-40">
                  <span className="absolute inset-0 rotate-6 border-2 border-blue-100 bg-blue-50" />
                  <span className="absolute inset-3 -rotate-3 border border-blue-200 bg-white shadow-[0_16px_38px_rgba(30,64,175,0.12)]" />
                  <span className="relative flex h-20 w-20 items-center justify-center bg-blue-900 text-white shadow-[0_12px_28px_rgba(30,58,138,0.28)] sm:h-24 sm:w-24">
                    <TutorialIcon className="h-10 w-10 sm:h-12 sm:w-12" />
                  </span>
                </div>

                <p className="mt-8 text-xs font-bold text-blue-700">
                  STEP {tutorialStep + 1}
                </p>
                <h2
                  id="tutorial-title"
                  className="mt-2 max-w-sm break-keep text-[1.75rem] font-bold leading-tight tracking-normal text-slate-950 sm:text-3xl"
                >
                  {currentTutorialStep.title}
                </h2>
                <p className="mt-4 max-w-sm break-keep text-[15px] font-semibold leading-7 text-slate-600">
                  {currentTutorialStep.description}
                </p>
              </div>

              <footer className="shrink-0 border-t border-blue-100 bg-white/95 px-5 pb-[calc(env(safe-area-inset-bottom)+1rem)] pt-4 sm:px-6 sm:pb-6">
                <Link
                  href="/tutorial"
                  onClick={completeTutorial}
                  className="mb-2.5 inline-flex h-11 w-full items-center justify-center gap-2 border-2 border-blue-200 bg-blue-50 px-4 text-sm font-bold text-blue-900 transition active:bg-blue-100"
                >
                  자세한 튜토리얼 보기
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <div
                  className={[
                    "grid gap-2.5",
                    tutorialStep > 0 ? "grid-cols-[3.5rem_1fr]" : "grid-cols-1",
                  ].join(" ")}
                >
                  {tutorialStep > 0 ? (
                    <button
                      type="button"
                      onClick={() => setTutorialStep((step) => Math.max(0, step - 1))}
                      aria-label="이전 단계"
                      className="flex h-14 items-center justify-center border-2 border-blue-200 bg-white text-blue-900 transition active:bg-blue-50"
                    >
                      <ArrowLeft className="h-5 w-5" />
                    </button>
                  ) : null}
                  <button
                    type="button"
                    onClick={() => {
                      if (isLastTutorialStep) {
                        completeTutorial();
                      } else {
                        setTutorialStep((step) => step + 1);
                      }
                    }}
                    className="inline-flex h-14 items-center justify-center gap-2 bg-blue-900 px-5 text-base font-bold text-white shadow-[0_10px_24px_rgba(30,58,138,0.24)] transition active:bg-blue-800"
                  >
                    {isLastTutorialStep ? (
                      <>
                        <Check className="h-5 w-5" />
                        내 성적 알아보기
                      </>
                    ) : (
                      <>
                        다음
                        <ArrowRight className="h-5 w-5" />
                      </>
                    )}
                  </button>
                </div>
              </footer>
            </section>
          </div>
        ) : null}
      </div>
    </main>
  );
}
