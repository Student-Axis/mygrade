"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ClipboardList, LineChart, Target } from "lucide-react";
import type { ReactNode } from "react";

const tabs = [
  { href: "/", label: "입력", icon: ClipboardList },
  { href: "/analysis", label: "분석", icon: LineChart },
  { href: "/targets", label: "목표", icon: Target },
];

export function AppFrame({
  title,
  subtitle,
  children,
  action,
}: {
  title: string;
  subtitle?: string;
  children: ReactNode;
  action?: ReactNode;
}) {
  const pathname = usePathname();

  return (
    <main className="min-h-dvh w-full overflow-x-hidden text-slate-900">
      <div className="relative min-h-dvh w-full bg-white/70 shadow-[0_0_0_1px_rgba(30,64,175,0.08)] sm:mx-auto sm:max-w-3xl">
        <div className="pointer-events-none absolute inset-y-0 left-12 w-px bg-rose-200/80" />
        <header className="sticky top-0 z-20 border-b border-blue-200/70 bg-white/90 px-3 pb-3 pt-4 backdrop-blur sm:px-4">
          <div className="flex items-center justify-between gap-3">
            <Link href="/" className="flex min-w-0 items-center gap-2">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center border-b-2 border-blue-700 text-sm font-bold text-blue-800">
                내
              </span>
              <span className="min-w-0">
                <span className="block text-sm font-bold text-blue-900">내등급</span>
                <span className="block truncate text-xs font-semibold text-slate-500">MyGrade</span>
              </span>
            </Link>
            {action}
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
          </div>
        </header>

        <div className="relative px-0 pb-28 pt-3 sm:px-4 sm:pt-4">{children}</div>

        <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-blue-200/70 bg-white/95 px-0 pb-[calc(env(safe-area-inset-bottom)+0.5rem)] pt-2 shadow-[0_-10px_24px_rgba(30,64,175,0.08)] backdrop-blur sm:px-3">
          <div className="grid w-full grid-cols-3 gap-0 sm:mx-auto sm:max-w-3xl sm:gap-2">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const active =
                tab.href === "/" ? pathname === "/" : pathname.startsWith(tab.href);

              return (
                <Link
                  key={tab.href}
                  href={tab.href}
                  className={[
                    "flex h-12 items-center justify-center gap-2 border-b-2 text-sm font-bold transition",
                    active
                      ? "border-blue-700 bg-blue-50 text-blue-900"
                      : "border-transparent text-slate-500 hover:bg-blue-50/70 hover:text-blue-800",
                  ].join(" ")}
                >
                  <Icon className="h-4 w-4" />
                  {tab.label}
                </Link>
              );
            })}
          </div>
        </nav>
      </div>
    </main>
  );
}
