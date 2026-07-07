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
    <main className="min-h-screen bg-sky-50 text-slate-950">
      <div className="mx-auto min-h-screen w-full max-w-3xl bg-sky-50">
        <header className="sticky top-0 z-20 border-b border-sky-100 bg-sky-50/95 px-4 pb-3 pt-4 backdrop-blur">
          <div className="flex items-center justify-between gap-3">
            <Link href="/" className="flex min-w-0 items-center gap-2">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-sky-500 text-sm font-black text-white shadow-sm">
                M
              </span>
              <span className="min-w-0">
                <span className="block text-sm font-bold text-sky-700">내등급</span>
                <span className="block truncate text-xs text-slate-500">MyGrade</span>
              </span>
            </Link>
            {action}
          </div>
          <div className="mt-4 flex items-end justify-between gap-3">
            <div className="min-w-0">
              <h1 className="truncate text-2xl font-black tracking-normal text-slate-950">
                {title}
              </h1>
              {subtitle ? (
                <p className="mt-1 truncate text-sm font-medium text-slate-500">{subtitle}</p>
              ) : null}
            </div>
          </div>
        </header>

        <div className="px-4 pb-28 pt-4">{children}</div>

        <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-sky-100 bg-white/95 px-3 pb-[calc(env(safe-area-inset-bottom)+0.5rem)] pt-2 shadow-[0_-12px_28px_rgba(14,165,233,0.10)] backdrop-blur">
          <div className="mx-auto grid max-w-3xl grid-cols-3 gap-2">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const active =
                tab.href === "/" ? pathname === "/" : pathname.startsWith(tab.href);

              return (
                <Link
                  key={tab.href}
                  href={tab.href}
                  className={[
                    "flex h-12 items-center justify-center gap-2 rounded-md text-sm font-bold transition",
                    active
                      ? "bg-sky-500 text-white shadow-sm"
                      : "bg-sky-50 text-slate-500 hover:bg-sky-100 hover:text-sky-700",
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
