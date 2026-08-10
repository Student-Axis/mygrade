"use client";

import { useEffect, useState } from "react";
import {
  Check,
  ClipboardCheck,
  Cloud,
  LogIn,
  Save,
} from "lucide-react";
import Link from "next/link";
import { AppFrame } from "@/components/app-frame";
import { LoadingSplash } from "@/components/loading-splash";
import { Panel } from "@/components/ui";
import { round } from "@/lib/grade-analysis";
import { createSurveyResponse } from "@/lib/survey-firestore";
import type { SurveyRecord } from "@/lib/survey-results";
import { useGradeModel } from "@/lib/use-grade-model";

const gradeOptions = [1, 2, 3, 4, 5] as const;

function GradeSelect({
  label,
  value,
  onChange,
  optional = false,
}: {
  label: string;
  value: number | null;
  onChange: (value: number | null) => void;
  optional?: boolean;
}) {
  return (
    <label className="grid gap-2">
      <span className="text-sm font-bold text-slate-700">{label}</span>
      <select
        value={value ?? ""}
        onChange={(event) =>
          onChange(event.target.value === "" ? null : Number(event.target.value))
        }
        className="h-12 border border-blue-200 bg-white px-3 text-base font-bold text-slate-900 outline-none focus:border-blue-700"
      >
        {optional ? <option value="">나중에 입력</option> : null}
        {gradeOptions.map((grade) => (
          <option key={grade} value={grade}>
            {grade}등급
          </option>
        ))}
      </select>
    </label>
  );
}

function SatisfactionPicker({
  value,
  onChange,
}: {
  value: number;
  onChange: (value: number) => void;
}) {
  return (
    <fieldset>
      <legend className="text-sm font-bold text-slate-700">
        예측 결과가 얼마나 만족스러웠나요?
      </legend>
      <div className="mt-2 grid grid-cols-5 gap-1.5">
        {gradeOptions.map((score) => (
          <button
            key={score}
            type="button"
            aria-pressed={value === score}
            onClick={() => onChange(score)}
            className={[
              "flex h-12 flex-col items-center justify-center border-2 text-sm font-black transition",
              value === score
                ? "border-blue-900 bg-blue-900 text-white"
                : "border-blue-100 bg-white text-blue-900 hover:border-blue-300",
            ].join(" ")}
          >
            {score}
            <span className="text-[10px] font-semibold opacity-75">
              {score === 1 ? "낮음" : score === 5 ? "높음" : ""}
            </span>
          </button>
        ))}
      </div>
    </fieldset>
  );
}

export default function SurveyPage() {
  const {
    input,
    analysis,
    user,
    authReady,
    isInitialLoading,
    signInWithGoogle,
  } = useGradeModel();
  const [subject, setSubject] = useState("");
  const [predictedGrade, setPredictedGrade] = useState<number>(3);
  const [actualGrade, setActualGrade] = useState<number | null>(null);
  const [satisfaction, setSatisfaction] = useState(3);
  const [submitted, setSubmitted] = useState(false);
  const [saving, setSaving] = useState(false);
  const [syncMessage, setSyncMessage] = useState("");

  useEffect(() => {
    let cancelled = false;

    queueMicrotask(() => {
      if (cancelled) return;
      if (input.subject.trim()) setSubject(input.subject.trim());
      if (analysis.isReady) setPredictedGrade(analysis.likelyGrade);
    });

    return () => {
      cancelled = true;
    };
  }, [analysis.isReady, analysis.likelyGrade, input.subject]);

  if (isInitialLoading) return <LoadingSplash />;

  async function addRecord() {
    const recordOwner = user ?? (await signInWithGoogle());
    if (!recordOwner) return;

    const now = Date.now();
    const nextRecord: Omit<SurveyRecord, "id"> = {
      subject: subject.trim().slice(0, 100) || "과목 미정",
      predictedGrade,
      actualGrade,
      satisfaction,
      confidencePercent: analysis.isReady ? analysis.confidencePercent : null,
      createdAt: now,
      updatedAt: now,
    };

    setSaving(true);
    setSyncMessage("DB에 저장 중");

    try {
      await createSurveyResponse(nextRecord, recordOwner);
      setSubmitted(true);
      setSyncMessage("");
    } catch {
      setSyncMessage("설문을 저장하지 못했습니다.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <AppFrame
      title="예측 검증"
      subtitle="만족도와 실제 등급 비교"
      reportsReady={analysis.isReady}
    >
      <div className="grid gap-4">
        {submitted ? (
          <Panel className="py-10 text-center">
            <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
              <Check className="h-7 w-7" />
            </span>
            <h2 className="mt-5 text-2xl font-bold text-slate-950">
              설문에 참여해 주셔서 감사합니다
            </h2>
            <p className="mt-2 break-keep text-sm font-semibold leading-6 text-slate-600">
              제출한 응답은 서비스 개선을 위한 자료로 활용됩니다.
            </p>
            <Link
              href="/targets"
              className="mt-6 inline-flex h-12 w-full items-center justify-center bg-blue-900 px-5 text-base font-bold text-white"
            >
              상세 결과로 돌아가기
            </Link>
          </Panel>
        ) : (
          <>
        <Panel className="bg-blue-50/70">
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center bg-blue-900 text-white">
              <ClipboardCheck className="h-5 w-5" />
            </span>
            <div>
              <h2 className="text-base font-bold text-slate-950">
                예측 직후 기록하고, 성적 발표 후 비교하세요
              </h2>
              <p className="mt-1 break-keep text-sm font-semibold leading-6 text-slate-600">
                실제 등급을 아직 모르면 비워 두고 제출해도 됩니다. 성적 발표 후
                다시 참여하면 예측과 실제 결과를 함께 남길 수 있어요.
              </p>
              <p className="mt-2 inline-flex items-center gap-1.5 text-xs font-bold text-blue-900">
                <Cloud className="h-3.5 w-3.5" />
                {user
                  ? `${user.name} 계정의 DB에 저장됩니다.`
                  : "Google 로그인 후 DB에 안전하게 저장됩니다."}
              </p>
            </div>
          </div>
        </Panel>

        <Panel>
          <div className="grid gap-4">
            <label className="grid gap-2">
              <span className="text-sm font-bold text-slate-700">과목</span>
              <input
                value={subject}
                onChange={(event) => setSubject(event.target.value)}
                maxLength={100}
                placeholder="예: 공통수학1"
                className="h-12 border border-blue-200 bg-white px-3 text-base font-semibold text-slate-900 outline-none placeholder:text-slate-400 focus:border-blue-700"
              />
            </label>

            <div className="grid grid-cols-2 gap-3">
              <GradeSelect
                label="예상 등급"
                value={predictedGrade}
                onChange={(value) => setPredictedGrade(value ?? 3)}
              />
              <GradeSelect
                label="실제 등급"
                value={actualGrade}
                onChange={setActualGrade}
                optional
              />
            </div>

            <SatisfactionPicker
              value={satisfaction}
              onChange={setSatisfaction}
            />

            {analysis.isReady ? (
              <p className="border-l-2 border-blue-700 bg-blue-50 px-3 py-2 text-xs font-bold leading-5 text-blue-900">
                현재 {input.subject || "과목"} 예측 결과인 {analysis.likelyGrade}
                등급과 신뢰도 {round(analysis.confidencePercent, 0)}%를 자동으로
                가져왔습니다.
              </p>
            ) : null}

            <button
              type="button"
              onClick={() => void addRecord()}
              disabled={saving || !authReady}
              className="inline-flex h-12 items-center justify-center gap-2 bg-blue-900 px-4 text-base font-bold text-white shadow-sm transition hover:bg-blue-800"
            >
              {!user ? (
                <LogIn className="h-5 w-5" />
              ) : (
                <Save className="h-5 w-5" />
              )}
              {!user
                ? "Google 로그인하고 저장하기"
                : saving
                  ? "제출 중"
                  : "설문 제출하기"}
            </button>
            {syncMessage ? (
              <p
                role="status"
                className="text-center text-xs font-bold text-slate-500"
              >
                {syncMessage}
              </p>
            ) : null}
          </div>
        </Panel>
          </>
        )}
      </div>
    </AppFrame>
  );
}
