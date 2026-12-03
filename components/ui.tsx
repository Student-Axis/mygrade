"use client";

import Link from "next/link";
import React, { useEffect, useId, useState, type ReactNode } from "react";
import { ChevronRight, X } from "lucide-react";
import {
  PREDICTION_MODEL_OPTIONS,
  clamp,
  type NumericInput,
  type PredictionModel,
  type PredictionTarget,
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
      className={["relative min-w-0 rounded-none sm:p-4", className].join(" ")}
    >
      {children}
    </section>
  );
}

function InputTabs({ children }: { children: ReactNode }) {
  const sections = [
    { id: "section-subject", title: "과목", description: "과목 및 예측 설정" },
    {
      id: "section-midterm",
      title: "예측 점수",
      description: "내 시험 점수 입력",
    },
    {
      id: "section-samples",
      title: "친구 표본",
      description: "친구 점수 추가",
    },
  ];

  const [activeTab, setActiveTab] = useState(sections[0].id);

  const content = React.Children.toArray(children);

  return (
    <div className="grid gap-4 lg:grid-cols-[200px_minmax(0,1fr)] lg:gap-6">
      {/* Navigation */}
      <nav className="flex gap-2 overflow-x-auto lg:sticky lg:top-6 lg:h-fit lg:flex-col lg:overflow-visible">
        {sections.map((section, index) => {
          const active = activeTab === section.id;

          return (
            <button
              key={section.id}
              type="button"
              onClick={() => setActiveTab(section.id)}
              className={[
                "flex shrink-0 items-center gap-3 border px-4 py-3 text-left transition",
                "lg:w-full",
                active
                  ? "border-blue-900 bg-blue-900 text-white"
                  : "border-blue-200 bg-white text-slate-600 hover:bg-blue-50",
              ].join(" ")}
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

              <span className="min-w-0">
                <span className="block whitespace-nowrap text-sm font-bold">
                  {section.title}
                </span>
                <span
                  className={[
                    "hidden text-xs lg:block",
                    active ? "text-blue-100" : "text-slate-400",
                  ].join(" ")}
                >
                  {section.description}
                </span>
              </span>
            </button>
          );
        })}
      </nav>

      {/* Content */}
      <div className="min-w-0 border border-blue-200 bg-white">
        {content.map((child, index) => (
          <div
            key={sections[index].id}
            className={activeTab === sections[index].id ? "block" : "hidden"}
          >
            {child}
          </div>
        ))}
      </div>
    </div>
  );
}

export function CircleButton({
  onClick,
  children,
  color = "red",
  bordered = true,
  label,
}: {
  onClick: () => void;
  children: ReactNode;
  color?: "blue" | "red";
  bordered?: boolean;
  label?: string;
}) {
  const colors = {
    blue: "border-blue-200 text-blue-900 hover:bg-blue-50",
    red: "border-red-200 text-red-800 hover:bg-red-50",
  };

  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 active:scale-95 ${
        bordered
          ? `border ${colors[color]}`
          : colors[color]
              .split(" ")
              .filter((c) => c.startsWith("text-") || c.startsWith("hover:"))
              .join(" ")
      }`}
    >
      {children}
    </button>
  );
}

export function SoftStatCard({
  children,
  color = "blue",
  onClick,
}: {
  children: ReactNode;
  color?: "blue" | "red";
  onClick?: () => void;
}) {
  const colors = {
    blue: "bg-blue-50 text-blue-900 hover:bg-blue-100",
    red: "bg-red-50 text-red-900 hover:bg-red-100",
  };

  return (
    <div
      onClick={onClick}
      className={`flex min-w-0 items-center gap-3 rounded-xl p-3 ${colors[color]} ${
        onClick ? "cursor-pointer transition active:scale-[0.98]" : ""
      }`}
    >
      {children}
    </div>
  );
}

export function Toast({
  message,
  visible,
}: {
  message: string;
  visible: boolean;
}) {
  if (!visible) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-24 left-1/2 z-50 flex w-max max-w-[calc(100%-2rem)] -translate-x-1/2 items-center gap-3 rounded-xl border-2 border-blue-200 bg-white px-4 py-3 text-sm font-bold text-slate-900 shadow-[0_4px_0_0_rgba(30,64,175,0.12),0_8px_20px_rgba(30,64,175,0.16)]"
    >
      <span>{message}</span>
    </div>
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
      <h2 className="border-b border-blue-200/80 pb-1 text-base font-bold text-slate-900">
        {title}
      </h2>
      {caption ? (
        <p className="mt-2 text-sm font-semibold text-slate-500">{caption}</p>
      ) : null}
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

const SUBJECT_GROUPS_2022 = [
  {
    group: "국어",
    subjects: [
      "공통국어1",
      "공통국어2",
      "화법과 언어",
      "독서와 작문",
      "문학",
      "주제 탐구 독서",
      "문학과 영상",
      "직무 의사소통",
      "독서 토론과 글쓰기",
      "매체 의사소통",
      "언어생활 탐구",
    ],
  },
  {
    group: "수학",
    subjects: [
      "공통수학1",
      "공통수학2",
      "기본수학1",
      "기본수학2",
      "대수",
      "미적분Ⅰ",
      "확률과 통계",
      "기하",
      "미적분Ⅱ",
      "경제 수학",
      "인공지능 수학",
      "직무 수학",
      "수학과 문화",
      "실용 통계",
      "수학과제 탐구",
    ],
  },
  {
    group: "영어",
    subjects: [
      "공통영어1",
      "공통영어2",
      "기본영어1",
      "기본영어2",
      "영어Ⅰ",
      "영어Ⅱ",
      "영어 독해와 작문",
      "영미 문학 읽기",
      "영어 발표와 토론",
      "심화 영어",
      "심화 영어 독해와 작문",
      "직무 영어",
      "실생활 영어 회화",
      "미디어 영어",
      "세계 문화와 영어",
    ],
  },
  {
    group: "사회",
    subjects: [
      "통합사회1",
      "통합사회2",
      "한국사1",
      "한국사2",
      "세계시민과 지리",
      "세계사",
      "사회와 문화",
      "현대사회와 윤리",
      "한국지리 탐구",
      "도시의 미래 탐구",
      "동아시아 역사 기행",
      "정치",
      "법과 사회",
      "경제",
      "윤리와 사상",
      "인문학과 윤리",
      "국제 관계의 이해",
      "여행지리",
      "역사로 탐구하는 현대 세계",
      "사회문제 탐구",
      "금융과 경제생활",
      "윤리문제 탐구",
      "기후변화와 지속가능한 세계",
    ],
  },
  {
    group: "과학",
    subjects: [
      "통합과학1",
      "통합과학2",
      "과학탐구실험1",
      "과학탐구실험2",
      "물리학",
      "화학",
      "생명과학",
      "지구과학",
      "역학과 에너지",
      "전자기와 양자",
      "물질과 에너지",
      "화학 반응의 세계",
      "세포와 물질대사",
      "생물의 유전",
      "지구시스템과학",
      "행성우주과학",
      "과학의 역사와 문화",
      "기후변화와 환경생태",
      "융합과학 탐구",
    ],
  },
  {
    group: "체육·예술",
    subjects: [
      "체육1",
      "체육2",
      "운동과 건강",
      "스포츠 문화",
      "스포츠 과학",
      "스포츠 생활1",
      "스포츠 생활2",
      "음악",
      "미술",
      "연극",
      "음악 연주와 창작",
      "음악 감상과 비평",
      "미술 창작",
      "미술 감상과 비평",
      "음악과 미디어",
      "미술과 매체",
    ],
  },
  {
    group: "기술·가정·정보",
    subjects: [
      "기술·가정",
      "정보",
      "로봇과 공학세계",
      "생활과학 탐구",
      "인공지능 기초",
      "데이터 과학",
      "창의 공학 설계",
      "지식 재산 일반",
      "생애 설계와 자립",
      "아동발달과 부모",
      "소프트웨어와 생활",
    ],
  },
  {
    group: "제2외국어·한문",
    subjects: [
      "독일어",
      "프랑스어",
      "스페인어",
      "중국어",
      "일본어",
      "러시아어",
      "아랍어",
      "베트남어",
      "독일어 회화",
      "프랑스어 회화",
      "스페인어 회화",
      "중국어 회화",
      "일본어 회화",
      "러시아어 회화",
      "아랍어 회화",
      "베트남어 회화",
      "심화 독일어",
      "심화 프랑스어",
      "심화 스페인어",
      "심화 중국어",
      "심화 일본어",
      "심화 러시아어",
      "심화 아랍어",
      "심화 베트남어",
      "독일어권 문화",
      "프랑스어권 문화",
      "스페인어권 문화",
      "중국 문화",
      "일본 문화",
      "러시아 문화",
      "아랍 문화",
      "베트남 문화",
      "한문",
      "한문 고전 읽기",
      "언어생활과 한자",
    ],
  },
  {
    group: "교양",
    subjects: [
      "진로와 직업",
      "생태와 환경",
      "인간과 철학",
      "논리와 사고",
      "인간과 심리",
      "교육의 이해",
      "삶과 종교",
      "보건",
      "인간과 경제활동",
      "논술",
    ],
  },
] as const;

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
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const optionListId = `${inputId}-2022-subjects`;

  return (
    <label htmlFor={inputId} className="grid min-w-0 flex-1 gap-2">
      <span className="text-sm font-bold text-slate-700">{label}</span>
      <input
        id={inputId}
        type="search"
        role="combobox"
        aria-autocomplete="list"
        aria-controls={optionListId}
        aria-expanded={false}
        list={optionListId}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder="과목명을 검색하세요"
        autoComplete="off"
        className={[
          "h-12 w-full min-w-0 rounded-none border border-blue-200 bg-white/70 px-3 text-base font-semibold text-slate-900 outline-none transition focus:border-blue-700 focus:bg-white",
          className,
        ].join(" ")}
      />
      <datalist id={optionListId}>
        {SUBJECT_GROUPS_2022.flatMap(({ group, subjects }) =>
          subjects.map((subject) => (
            <option key={`${group}-${subject}`} value={subject} label={group} />
          )),
        )}
      </datalist>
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
  labelClassName = "",
}: {
  label: string;
  value: NumericInput;
  onChange: (value: NumericInput) => void;
  min: number;
  max: number;
  step?: number;
  id?: string;
  className?: string;
  labelClassName?: string;
}) {
  return (
    <label className={`grid min-w-0 gap-2 ${labelClassName}`}>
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
          "h-12 w-full min-w-0 rounded-none border border-blue-200 bg-white/70 px-3 text-base font-semibold text-slate-900 outline-none transition focus:border-blue-700 focus:bg-white",
          className,
        ].join(" ")}
      />
    </label>
  );
}

export function PredictionModelSwitch({
  value,
  onChange,
  locked = false,
}: {
  value: PredictionModel;
  onChange: (value: PredictionModel) => void;
  locked?: boolean;
}) {
  return (
    <div className="grid min-w-0 grid-rows-[1fr_auto] gap-2">
      <div>
        <span className="text-sm font-bold text-slate-700">추정 방식</span>
        <p className="break-keep text-xs font-medium leading-5 text-slate-600">
          {locked
            ? "중간·기말 예측은 쌍봉형 모델만 사용합니다."
            : PREDICTION_MODEL_OPTIONS.find((option) => option.value === value)
                ?.description}
        </p>
      </div>

      <div className="grid min-h-12 grid-cols-3 border border-blue-200 bg-white/70 p-1">
        {PREDICTION_MODEL_OPTIONS.map((option) => {
          const active = value === option.value;

          return (
            <button
              key={option.value}
              type="button"
              aria-pressed={active}
              disabled={locked}
              onClick={() => onChange(option.value)}
              className={[
                "min-h-10 px-1.5 text-sm font-bold leading-tight transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-600",
                active
                  ? "bg-blue-900 text-white shadow-sm"
                  : locked
                    ? "cursor-not-allowed text-slate-300"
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

export function PredictionTargetSwitch({
  value,
  onChange,
}: {
  value: PredictionTarget;
  onChange: (value: PredictionTarget) => void;
}) {
  const options: Array<{ value: PredictionTarget; label: string }> = [
    { value: "midterm", label: "중간" },
    { value: "final", label: "기말" },
    { value: "semester", label: "학기말" },
  ];

  return (
    <div className="grid min-w-0 grid-rows-[1fr_auto] gap-2 sm:col-span-1">
      <div>
        <span className="text-sm font-bold text-slate-700">예측 대상</span>
        <p className="break-keep text-xs font-medium leading-5 text-slate-600">
          {value === "semester"
            ? "학기말 최종 등수와 등급 예측"
            : "중간 · 기말 각각에서의 등수 예측"}
        </p>
      </div>

      <div className="grid min-h-12 grid-cols-3 border border-blue-200 bg-white/70 p-1">
        {options.map((option) => {
          const active = value === option.value;

          return (
            <button
              key={option.value}
              type="button"
              aria-pressed={active}
              onClick={() => onChange(option.value)}
              className={[
                "min-h-10 px-1.5 text-sm font-bold leading-tight transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-600",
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
    <div
      className={["border border-blue-200 bg-white/70 p-4", className].join(
        " ",
      )}
    >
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
    <div
      role="progressbar"
      aria-label="리포트 신뢰도"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(percent)}
      className="relative h-2.5 overflow-hidden rounded-full bg-white shadow-inner"
    >
      <div className="absolute inset-0 rounded-full bg-gradient-to-r from-red-400 via-orange-400 to-blue-900" />

      {animated ? (
        <AnimatedConfidenceMask key={percent} percent={percent} />
      ) : (
        <div
          className="absolute inset-y-0 right-0 bg-white"
          style={{ left: `${percent}%` }}
        />
      )}
    </div>
  );
}

function AnimatedConfidenceMask({ percent }: { percent: number }) {
  const [displayPercent, setDisplayPercent] = useState(0);

  useEffect(() => {
    const animationFrame = requestAnimationFrame(() =>
      setDisplayPercent(percent),
    );

    return () => cancelAnimationFrame(animationFrame);
  }, [percent]);

  return (
    <div
      className="absolute inset-y-0 right-0 bg-white transition-[left] duration-900 ease-out motion-reduce:transition-none"
      style={{ left: `${displayPercent}%` }}
    />
  );
}

export function StatTile({ label, value }: { label: string; value: string }) {
  return (
    <div className={`border p-3 bg-white/80 text-blue-900 border-blue-200`}>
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
      className="inline-flex h-11 w-full items-center justify-center gap-2 border border-blue-900 bg-blue-900 px-4 text-base font-bold text-white shadow-sm transition hover:bg-blue-800"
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
