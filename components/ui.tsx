"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { ChevronRight } from "lucide-react";
import {
  DIFFICULTY_MODEL_OPTIONS,
  PREDICTION_MODEL_OPTIONS,
  clamp,
  type DifficultyModel,
  type GradeScale,
  type NumericInput,
  type PredictionModel,
} from "@/lib/grade-analysis";

export function Panel({
  children,
  className = "",
  id,
}: {
  children: ReactNode;
  className?: string;
  id?: string;
}) {
  return (
    <section
      id={id}
      className={[
        "relative min-w-0 rounded-none border border-blue-200/80 bg-white/90 p-3 shadow-[0_8px_22px_rgba(30,64,175,0.06)] sm:p-4",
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
      <h2 className="border-b border-blue-200/80 pb-1 text-base font-bold text-slate-900">{title}</h2>
      {caption ? <p className="mt-2 text-sm font-semibold text-slate-500">{caption}</p> : null}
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
        className="h-12 rounded-none border border-blue-200 bg-white/70 px-3 text-base font-semibold text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-blue-700 focus:bg-white"
      />
    </label>
  );
}

export function SubjectSelect({
  label,
  value,
  onChange,
  id,
  className = "",
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  id?: string;
  className?: string;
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
        id={id}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className={[
          "h-12 rounded-none border border-blue-200 bg-white/70 px-3 text-base font-semibold text-slate-900 outline-none transition focus:border-blue-700 focus:bg-white",
          className,
        ].join(" ")}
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
  id,
  className = "",
}: {
  label: string;
  value: NumericInput;
  onChange: (value: NumericInput) => void;
  min: number;
  max: number;
  step?: number;
  id?: string;
  className?: string;
}) {
  return (
    <label className="grid gap-2">
      <span className="text-sm font-bold text-slate-700">{label}</span>
      <input
        id={id}
        type="number"
        value={value}
        min={min}
        max={max}
        step={step}
        onChange={(event) => {
          const rawValue = event.target.value;

          onChange(rawValue === "" ? "" : clamp(Number(rawValue), min, max));
        }}
        className={[
          "h-12 rounded-none border border-blue-200 bg-white/70 px-3 text-base font-semibold text-slate-900 outline-none transition focus:border-blue-700 focus:bg-white",
          className,
        ].join(" ")}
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
      <div className="grid h-12 grid-cols-2 border border-blue-200 bg-white/70 p-1">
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
                "text-sm font-bold transition",
                active
                  ? "bg-blue-900 text-white shadow-sm"
                  : "text-slate-500 hover:bg-blue-50 hover:text-blue-900",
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

export function PredictionModelSwitch({
  value,
  onChange,
}: {
  value: PredictionModel;
  onChange: (value: PredictionModel) => void;
}) {
  return (
    <div className="grid gap-2">
      <span className="text-sm font-bold text-slate-700">추정 방식</span>
      <div className="grid min-h-12 grid-cols-2 border border-blue-200 bg-white/70 p-1">
        {PREDICTION_MODEL_OPTIONS.map((option) => {
          const active = value === option.value;

          return (
            <button
              key={option.value}
              type="button"
              onClick={() => onChange(option.value)}
              className={[
                "min-h-10 px-1.5 text-sm font-bold leading-tight tracking-normal transition",
                active
                  ? "bg-blue-900 text-white shadow-sm"
                  : "text-slate-500 hover:bg-blue-50 hover:text-blue-900",
              ].join(" ")}
            >
              {option.shortLabel}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function DifficultyModelSwitch({
  value,
  onChange,
}: {
  value: DifficultyModel;
  onChange: (value: DifficultyModel) => void;
}) {
  return (
    <div className="grid gap-2">
      <span className="text-sm font-bold text-slate-700">시험 가정</span>
      <div className="grid min-h-12 grid-cols-2 border border-blue-200 bg-white/70 p-1">
        {DIFFICULTY_MODEL_OPTIONS.map((option) => {
          const active = value === option.value;

          return (
            <button
              key={option.value}
              type="button"
              onClick={() => onChange(option.value)}
              className={[
                "min-h-10 px-1 text-sm font-bold leading-tight tracking-normal transition",
                active
                  ? "bg-blue-900 text-white shadow-sm"
                  : "text-slate-500 hover:bg-blue-50 hover:text-blue-900",
              ].join(" ")}
            >
              {option.shortLabel}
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
  id,
  className = "",
}: {
  value: NumericInput;
  onChange: (value: number) => void;
  id?: string;
  className?: string;
}) {
  const hasValue = value !== "";
  const sliderValue = hasValue ? value : 50;

  return (
    <div className={["border border-blue-200 bg-white/70 p-4", className].join(" ")}>
      <div className="mb-3 flex items-center justify-between">
        <span className="text-sm font-bold text-slate-600">기말 점수</span>
        <span className="text-3xl font-bold text-blue-900">
          {hasValue ? `${value}점` : "선택 전"}
        </span>
      </div>
      <input
        id={id}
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

export function getConfidenceTextClass(value: number) {
  const percent = clamp(value, 0, 100);

  if (percent < 45) return "text-rose-600";
  if (percent < 72) return "text-orange-600";

  return "text-blue-900";
}

export function ConfidenceMeter({
  value,
  animated = false,
}: {
  value: number;
  animated?: boolean;
}) {
  const percent = clamp(value, 0, 100);

  return (
    <div className="relative h-3 overflow-hidden rounded-none bg-white">
      <div className="absolute inset-0 bg-[linear-gradient(90deg,#ef4444_0%,#f97316_45%,#2563eb_100%)]" />
      <div
        className={[
          "absolute inset-y-0 right-0 bg-white transition-all",
          animated ? "duration-700 ease-out" : "",
        ].join(" ")}
        style={{ left: `${percent}%` }}
      />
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
    blue: "bg-white/80 text-blue-900 border-blue-200",
    green: "bg-white/80 text-emerald-800 border-emerald-200",
    rose: "bg-white/80 text-rose-800 border-rose-200",
    slate: "bg-white/80 text-slate-700 border-slate-200",
  };

  return (
    <div className={`border p-3 ${tones[tone]}`}>
      <p className="text-xs font-bold opacity-75">{label}</p>
      <p className="mt-1 text-xl font-bold">{value}</p>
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
      className="inline-flex h-12 w-full items-center justify-center gap-2 border border-blue-900 bg-blue-900 px-4 text-base font-bold text-white shadow-sm transition hover:bg-blue-800"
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
      className="inline-flex h-10 items-center justify-center border border-blue-200 bg-white/80 px-3 text-sm font-bold text-blue-900 shadow-sm transition hover:bg-blue-50"
    >
      {children}
    </button>
  );
}
