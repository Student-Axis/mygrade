"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BookOpen, ClipboardList, Database, FileText, LineChart, Menu, X } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";

const tabs = [
  { href: "/", label: "입력", icon: ClipboardList },
  { href: "/analysis", label: "요약", icon: FileText },
  { href: "/targets", label: "상세", icon: LineChart },
];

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

  useEffect(() => {
    document.title = `${title} | 내신등급 전망대`;
  }, [title]);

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
              className="relative flex h-full w-[min(20rem,calc(100vw-2.5rem))] flex-col border-r border-blue-200 bg-[#fbfdff] p-5 shadow-[18px_0_42px_rgba(15,23,42,0.18)]"
            >
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-bold text-blue-900">내신등급 전망대</p>
                  <p className="mt-0.5 text-xs font-semibold text-slate-500">사용 안내</p>
                </div>
                <button
                  type="button"
                  aria-label="안내 메뉴 닫기"
                  onClick={() => setSidebarOpen(false)}
                  className="flex h-9 w-9 items-center justify-center border border-blue-200 bg-white text-blue-900 transition hover:bg-blue-50"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="mt-7 grid gap-5 overflow-y-auto pr-1">
                <section>
                  <p className="flex items-center gap-2 text-sm font-bold text-blue-900">
                    <BookOpen className="h-4 w-4" />
                    추정하는 방식
                  </p>
                  <div className="mt-2 grid gap-2 border-l-2 border-blue-200 pl-3 text-xs font-semibold leading-5 text-slate-600">
                    <p>등급 배정은 10·24·32·24·10% 비율을 기준으로 계산합니다.</p>
                    <p>표준은 정규분포, 쌍봉형은 두 봉우리 분포, 혼합은 두 분포를 함께 반영합니다.</p>
                    <p>입력한 중간·기말 점수와 친구 표본으로 등수 범위와 등급 가능성을 추정합니다.</p>
                  </div>
                </section>

                <section>
                  <p className="flex items-center gap-2 text-sm font-bold text-blue-900">
                    <Database className="h-4 w-4" />
                    정보 수집
                  </p>
                  <div className="mt-2 grid gap-2 border-l-2 border-blue-200 pl-3 text-xs font-semibold leading-5 text-slate-600">
                    <p>입력한 과목, 점수, 표본 데이터는 등급 추정과 문서 저장에만 사용합니다.</p>
                    <p>Google 로그인 시 문서를 다시 열 수 있도록 계정 식별자와 입력값을 Firestore에 저장합니다.</p>
                    <Link href="/privacy" onClick={() => setSidebarOpen(false)} className="font-bold text-blue-800 underline underline-offset-2">
                      개인정보방침 보기
                    </Link>
                  </div>
                </section>
              </div>

              <div className="mt-auto border-t border-blue-200 pt-4">
                <p className="text-xs font-semibold text-slate-400">만든 사람</p>
                <p className="mt-1 text-sm font-bold text-slate-800">황현준(hwanghj09) · 이현승</p>
              </div>
            </aside>
          </div>
        ) : null}
      </div>
    </main>
  );
}
