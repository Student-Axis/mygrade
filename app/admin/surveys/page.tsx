"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  Download,
  LockKeyhole,
  LogIn,
  RefreshCw,
  ShieldAlert,
} from "lucide-react";
import { AppFrame } from "@/components/app-frame";
import { LoadingSplash } from "@/components/loading-splash";
import { Panel } from "@/components/ui";
import { round } from "@/lib/grade-analysis";
import {
  getAdminSurveyResponses,
  type AdminSurveyRecord,
} from "@/lib/survey-firestore";
import { summarizeSurveyRecords } from "@/lib/survey-results";
import { useGradeModel } from "@/lib/use-grade-model";

type AccessStatus = "signed-out" | "checking" | "allowed" | "denied" | "error";

function formatDate(value: number) {
  return new Intl.DateTimeFormat("ko-KR", {
    dateStyle: "short",
    timeStyle: "short",
  }).format(value);
}

function escapeCsv(value: string | number | null) {
  const text = value === null ? "" : String(value);
  return `"${text.replaceAll('"', '""')}"`;
}

export default function AdminSurveysPage() {
  const {
    user,
    authReady,
    isInitialLoading,
    signInWithGoogle,
    signOutAccount,
  } = useGradeModel();
  const [records, setRecords] = useState<AdminSurveyRecord[]>([]);
  const [status, setStatus] = useState<AccessStatus>("checking");
  const [message, setMessage] = useState("");
  const [search, setSearch] = useState("");
  const [comparisonFilter, setComparisonFilter] = useState<
    "all" | "compared" | "pending"
  >("all");
  const summary = useMemo(() => summarizeSurveyRecords(records), [records]);
  const filteredRecords = useMemo(() => {
    const keyword = search.trim().toLocaleLowerCase("ko");

    return records.filter((record) => {
      const matchesSearch =
        !keyword ||
        record.subject.toLocaleLowerCase("ko").includes(keyword) ||
        record.ownerName.toLocaleLowerCase("ko").includes(keyword) ||
        (record.ownerEmail ?? "").toLocaleLowerCase("ko").includes(keyword);
      const matchesComparison =
        comparisonFilter === "all" ||
        (comparisonFilter === "compared" && record.actualGrade !== null) ||
        (comparisonFilter === "pending" && record.actualGrade === null);

      return matchesSearch && matchesComparison;
    });
  }, [comparisonFilter, records, search]);

  useEffect(() => {
    let cancelled = false;

    if (!user) {
      queueMicrotask(() => {
        if (cancelled) return;
        setRecords([]);
        setStatus("signed-out");
        setMessage("");
      });

      return () => {
        cancelled = true;
      };
    }

    queueMicrotask(() => {
      if (cancelled) return;
      setStatus("checking");
      setMessage("관리자 권한 확인 중");
    });

    void getAdminSurveyResponses()
      .then((nextRecords) => {
        if (cancelled) return;
        setRecords(nextRecords);
        setStatus("allowed");
        setMessage(`${nextRecords.length}건을 불러왔습니다.`);
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        const errorMessage =
          error instanceof Error ? error.message : "설문을 불러오지 못했습니다.";
        setStatus(
          errorMessage.includes("관리자 권한") ? "denied" : "error",
        );
        setMessage(errorMessage);
      });

    return () => {
      cancelled = true;
    };
  }, [user]);

  if (isInitialLoading || status === "checking") return <LoadingSplash />;

  async function refresh() {
    setStatus("checking");
    try {
      const nextRecords = await getAdminSurveyResponses();
      setRecords(nextRecords);
      setStatus("allowed");
      setMessage(`${nextRecords.length}건을 새로 불러왔습니다.`);
    } catch (error) {
      setStatus("error");
      setMessage(
        error instanceof Error ? error.message : "새로고침하지 못했습니다.",
      );
    }
  }

  function exportCsv() {
    const header = [
      "응답 ID",
      "작성일",
      "사용자명",
      "이메일",
      "과목",
      "예상 등급",
      "실제 등급",
      "만족도",
      "예측 신뢰도",
      "등급 오차",
    ];
    const rows = filteredRecords.map((record) => [
      record.id,
      new Date(record.createdAt).toISOString(),
      record.ownerName,
      record.ownerEmail,
      record.subject,
      record.predictedGrade,
      record.actualGrade,
      record.satisfaction,
      record.confidencePercent,
      record.actualGrade === null
        ? null
        : Math.abs(record.predictedGrade - record.actualGrade),
    ]);
    const csv = [header, ...rows]
      .map((row) => row.map(escapeCsv).join(","))
      .join("\n");
    const url = URL.createObjectURL(
      new Blob([`\uFEFF${csv}`], { type: "text/csv;charset=utf-8" }),
    );
    const anchor = document.createElement("a");

    anchor.href = url;
    anchor.download = `mygrade-surveys-${new Date().toISOString().slice(0, 10)}.csv`;
    anchor.click();
    URL.revokeObjectURL(url);
  }

  if (status === "signed-out") {
    return (
      <AppFrame title="설문 관리자" subtitle="관리자 전용" reportsReady>
        <Panel className="py-10 text-center">
          <LockKeyhole className="mx-auto h-10 w-10 text-blue-900" />
          <h2 className="mt-4 text-xl font-bold text-slate-950">
            관리자 로그인이 필요합니다
          </h2>
          <p className="mt-2 text-sm font-semibold text-slate-500">
            설문 관리자로 등록된 Google 계정으로 로그인하세요.
          </p>
          <button
            type="button"
            disabled={!authReady}
            onClick={() => void signInWithGoogle()}
            className="mt-5 inline-flex h-12 items-center justify-center gap-2 bg-blue-900 px-5 font-bold text-white disabled:bg-slate-300"
          >
            <LogIn className="h-5 w-5" />
            Google 관리자 로그인
          </button>
        </Panel>
      </AppFrame>
    );
  }

  if (status === "denied" || status === "error") {
    return (
      <AppFrame title="설문 관리자" subtitle="접근 제한" reportsReady>
        <Panel className="py-10 text-center">
          <ShieldAlert className="mx-auto h-10 w-10 text-rose-600" />
          <h2 className="mt-4 text-xl font-bold text-slate-950">
            {status === "denied" ? "관리자 권한이 없습니다" : "연결 오류"}
          </h2>
          <p className="mt-2 text-sm font-semibold text-slate-500">{message}</p>
          <button
            type="button"
            onClick={() => void signOutAccount()}
            className="mt-5 h-11 border border-blue-200 bg-white px-4 text-sm font-bold text-blue-900"
          >
            다른 계정으로 로그인
          </button>
        </Panel>
      </AppFrame>
    );
  }

  return (
    <AppFrame
      title="설문 관리자"
      subtitle={`${records.length}건의 DB 응답`}
      reportsReady
      action={
        <div className="flex gap-2">
          <Link
            href="/admin"
            className="inline-flex h-9 items-center gap-1.5 border border-blue-200 bg-white px-3 text-xs font-bold text-blue-900"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            관리자 센터
          </Link>
          <button
            type="button"
            onClick={() => void refresh()}
            className="inline-flex h-9 items-center gap-1.5 border border-blue-200 bg-white px-3 text-xs font-bold text-blue-900"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            새로고침
          </button>
          <button
            type="button"
            onClick={exportCsv}
            disabled={filteredRecords.length === 0}
            className="inline-flex h-9 items-center gap-1.5 bg-blue-900 px-3 text-xs font-bold text-white disabled:bg-slate-300"
          >
            <Download className="h-3.5 w-3.5" />
            CSV
          </button>
        </div>
      }
    >
      <div className="grid gap-4">
        <Panel>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {[
              ["전체 응답", `${summary.totalCount}건`],
              [
                "평균 만족도",
                summary.averageSatisfaction === null
                  ? "-"
                  : `${round(summary.averageSatisfaction, 1)} / 5`,
              ],
              [
                "정확히 일치",
                summary.exactMatchRate === null
                  ? "-"
                  : `${round(summary.exactMatchRate, 0)}%`,
              ],
              [
                "평균 등급 오차",
                summary.averageGradeError === null
                  ? "-"
                  : `${round(summary.averageGradeError, 1)}등급`,
              ],
            ].map(([label, value]) => (
              <div key={label} className="border border-blue-100 bg-blue-50 p-3">
                <p className="text-xs font-bold text-slate-500">{label}</p>
                <p className="mt-1 text-xl font-black text-blue-950">{value}</p>
              </div>
            ))}
          </div>
        </Panel>

        <Panel>
          <div className="grid gap-2 sm:grid-cols-[1fr_12rem]">
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="과목, 이름, 이메일 검색"
              aria-label="설문 검색"
              className="h-11 border border-blue-200 bg-white px-3 text-sm font-semibold outline-none focus:border-blue-700"
            />
            <select
              value={comparisonFilter}
              onChange={(event) =>
                setComparisonFilter(
                  event.target.value as "all" | "compared" | "pending",
                )
              }
              aria-label="비교 상태"
              className="h-11 border border-blue-200 bg-white px-3 text-sm font-bold outline-none focus:border-blue-700"
            >
              <option value="all">전체 상태</option>
              <option value="compared">비교 완료</option>
              <option value="pending">실제 등급 대기</option>
            </select>
          </div>
          <p className="mt-2 text-xs font-bold text-slate-400">
            {message} · 현재 {filteredRecords.length}건 표시
          </p>
        </Panel>

        <section className="grid gap-2">
          {filteredRecords.length === 0 ? (
            <Panel className="py-8 text-center">
              <p className="text-sm font-bold text-slate-500">
                조건에 맞는 설문이 없습니다.
              </p>
            </Panel>
          ) : (
            filteredRecords.map((record) => {
              const difference =
                record.actualGrade === null
                  ? null
                  : Math.abs(record.predictedGrade - record.actualGrade);

              return (
                <Panel key={record.id}>
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <h2 className="text-base font-bold text-slate-950">
                        {record.subject}
                      </h2>
                      <p className="mt-1 text-xs font-semibold text-slate-500">
                        {record.ownerName}
                        {record.ownerEmail ? ` · ${record.ownerEmail}` : ""}
                      </p>
                    </div>
                    <time className="text-xs font-bold text-slate-400">
                      {formatDate(record.createdAt)}
                    </time>
                  </div>
                  <div className="mt-3 grid grid-cols-2 gap-2 border-t border-blue-100 pt-3 sm:grid-cols-4">
                    {[
                      ["예상", `${record.predictedGrade}등급`],
                      [
                        "실제",
                        record.actualGrade === null
                          ? "입력 대기"
                          : `${record.actualGrade}등급`,
                      ],
                      ["만족도", `${record.satisfaction} / 5`],
                      [
                        "오차",
                        difference === null
                          ? "-"
                          : difference === 0
                            ? "일치"
                            : `${difference}등급`,
                      ],
                    ].map(([label, value]) => (
                      <div key={label} className="bg-slate-50 px-3 py-2">
                        <p className="text-[11px] font-bold text-slate-400">
                          {label}
                        </p>
                        <p className="mt-0.5 text-sm font-black text-slate-800">
                          {value}
                        </p>
                      </div>
                    ))}
                  </div>
                </Panel>
              );
            })
          )}
        </section>
      </div>
    </AppFrame>
  );
}
