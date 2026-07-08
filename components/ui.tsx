"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { ChevronRight } from "lucide-react";
import { clamp, type GradeScale, type NumericInput } from "@/lib/grade-analysis";

export function Panel({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <section
      className={[
        "rounded-lg border border-sky-100 bg-white p-4 shadow-[0_10px_30px_rgba(14,165,233,0.08)]",
        className,
      ].join(" ")}
    >
      {children}
    </section>
  );
}

export function SectionTitle({
  title,
  caption,
}: {
  title: string;
  caption?: string;
}) {
  return (
    <div className="mb-4">
      <h2 className="text-base font-black text-slate-950">{title}</h2>
      {caption ? <p className="mt-1 text-sm font-medium text-slate-500">{caption}</p> : null}
    </div>
  );
}

export function TextField({
  label,
  value,
  onChange,
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
}) {
  return (
    <label className="grid gap-2">
      <span className="text-sm font-bold text-slate-700">{label}</span>
      <input
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        className="h-12 rounded-md border border-sky-100 bg-sky-50 px-3 text-base font-semibold text-slate-950 outline-none transition placeholder:text-slate-400 focus:border-sky-400 focus:bg-white"
      />
    </label>
  );
}

export function SubjectSelect({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  const subjects = [
    "국어",
    "문학",
    "독서",
    "화법과 작문",
    "언어와 매체",
    "수학",
    "수학 I",
    "수학 II",
    "미적분",
    "확률과 통계",
    "기하",
    "영어",
    "한국사",
    "통합사회",
    "통합과학",
    "생활과 윤리",
    "사회문화",
    "한국지리",
    "세계사",
    "경제",
    "정치와 법",
    "물리학",
    "화학",
    "생명과학",
    "지구과학",
    "정보",
    "일본어",
    "중국어",
  ];

  return (
    <label className="grid gap-2">
      <span className="text-sm font-bold text-slate-700">{label}</span>
      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="h-12 rounded-md border border-sky-100 bg-sky-50 px-3 text-base font-semibold text-slate-950 outline-none transition focus:border-sky-400 focus:bg-white"
      >
        <option value="" disabled>
          과목 선택
        </option>
        {subjects.map((subject) => (
          <option key={subject} value={subject}>
            {subject}
          </option>
        ))}
      </select>
    </label>
  );
}

export function NumberField({
  label,
  value,
  onChange,
  min,
  max,
  step = 1,
}: {
  label: string;
  value: NumericInput;
  onChange: (value: NumericInput) => void;
  min: number;
  max: number;
  step?: number;
}) {
  return (
    <label className="grid gap-2">
      <span className="text-sm font-bold text-slate-700">{label}</span>
      <input
        type="number"
        value={value}
        min={min}
        max={max}
        step={step}
        onChange={(event) => {
          const rawValue = event.target.value;

          onChange(rawValue === "" ? "" : clamp(Number(rawValue), min, max));
        }}
        className="h-12 rounded-md border border-sky-100 bg-sky-50 px-3 text-base font-semibold text-slate-950 outline-none transition focus:border-sky-400 focus:bg-white"
      />
    </label>
  );
}

export function GradeScaleSwitch({
  value,
  onChange,
}: {
  value: GradeScale;
  onChange: (value: GradeScale) => void;
}) {
  return (
    <div className="grid gap-2">
      <span className="text-sm font-bold text-slate-700">등급제</span>
      <div className="grid h-12 grid-cols-2 rounded-md border border-sky-100 bg-sky-50 p-1">
        {[
          { value: "5" as const, label: "5등급제" },
          { value: "9" as const, label: "9등급제" },
        ].map((option) => {
          const active = value === option.value;

          return (
            <button
              key={option.value}
              type="button"
              onClick={() => onChange(option.value)}
              className={[
                "rounded-md text-sm font-black transition",
                active
                  ? "bg-sky-500 text-white shadow-sm"
                  : "text-slate-500 hover:bg-white hover:text-sky-700",
              ].join(" ")}
            >
              {option.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function ScoreSlider({
  value,
  onChange,
}: {
  value: NumericInput;
  onChange: (value: number) => void;
}) {
  const hasValue = value !== "";
  const sliderValue = hasValue ? value : 50;

  return (
    <div className="rounded-lg border border-sky-100 bg-sky-50 p-4">
      <div className="mb-3 flex items-center justify-between">
        <span className="text-sm font-bold text-slate-600">예상 기말</span>
        <span className="text-3xl font-black text-sky-600">
          {hasValue ? `${value}점` : "선택 전"}
        </span>
      </div>
      <input
        type="range"
        min={0}
        max={100}
        value={sliderValue}
        onChange={(event) => onChange(Number(event.target.value))}
        className="w-full"
      />
      <div className="mt-2 flex justify-between text-xs font-bold text-slate-400">
        <span>0</span>
        <span>50</span>
        <span>100</span>
      </div>
    </div>
  );
}

export function StatTile({
  label,
  value,
  tone = "blue",
}: {
  label: string;
  value: string;
  tone?: "blue" | "green" | "rose" | "slate";
}) {
  const tones = {
    blue: "bg-sky-50 text-sky-700 border-sky-100",
    green: "bg-emerald-50 text-emerald-700 border-emerald-100",
    rose: "bg-rose-50 text-rose-700 border-rose-100",
    slate: "bg-slate-50 text-slate-700 border-slate-100",
  };

  return (
    <div className={`rounded-lg border p-3 ${tones[tone]}`}>
      <p className="text-xs font-bold opacity-75">{label}</p>
      <p className="mt-1 text-xl font-black">{value}</p>
    </div>
  );
}

export function PrimaryLink({
  href,
  children,
}: {
  href: string;
  children: ReactNode;
}) {
  return (
    <Link
      href={href}
      className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-md bg-sky-500 px-4 text-base font-black text-white shadow-sm transition hover:bg-sky-600"
    >
      {children}
      <ChevronRight className="h-5 w-5" />
    </Link>
  );
}

export function SoftButton({
  children,
  onClick,
}: {
  children: ReactNode;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="inline-flex h-10 items-center justify-center rounded-md border border-sky-100 bg-white px-3 text-sm font-black text-sky-700 shadow-sm transition hover:bg-sky-50"
    >
      {children}
    </button>
  );
}
