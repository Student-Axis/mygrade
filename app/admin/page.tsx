"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  ClipboardCheck,
  LockKeyhole,
  LogIn,
  RefreshCw,
  Search,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  UserPlus,
  Users,
} from "lucide-react";
import { AppFrame } from "@/components/app-frame";
import { LoadingSplash } from "@/components/loading-splash";
import { Panel } from "@/components/ui";
import {
  addSurveyAdmin,
  getAdminDashboardData,
  removeSurveyAdmin,
  type AdminDashboardData,
  type AdminUserSummary,
} from "@/lib/admin-firestore";
import { useGradeModel } from "@/lib/use-grade-model";

type AccessStatus = "signed-out" | "checking" | "allowed" | "denied" | "error";

function formatDate(value: number) {
  if (value <= 0) return "기록 없음";

  return new Intl.DateTimeFormat("ko-KR", {
    dateStyle: "short",
    timeStyle: "short",
  }).format(value);
}

export default function AdminPage() {
  const {
    user,
    authReady,
    isInitialLoading,
    signInWithGoogle,
    signOutAccount,
  } = useGradeModel();
  const [data, setData] = useState<AdminDashboardData | null>(null);
  const [status, setStatus] = useState<AccessStatus>("checking");
  const [message, setMessage] = useState("");
  const [search, setSearch] = useState("");
  const [busyUserId, setBusyUserId] = useState<string | null>(null);

  async function loadDashboard() {
    setStatus("checking");

    try {
      const nextData = await getAdminDashboardData();
      setData(nextData);
      setStatus("allowed");
      setMessage("관리자 데이터를 불러왔습니다.");
    } catch (error) {
      const errorMessage =
        error instanceof Error
          ? error.message
          : "관리자 데이터를 불러오지 못했습니다.";

      setData(null);
      setStatus(
        errorMessage.includes("관리자 권한") ? "denied" : "error",
      );
      setMessage(errorMessage);
    }
  }

  useEffect(() => {
    let cancelled = false;

    if (!user) {
      queueMicrotask(() => {
        if (cancelled) return;
        setData(null);
        setStatus("signed-out");
        setMessage("");
      });

      return () => {
        cancelled = true;
      };
    }

    void getAdminDashboardData()
      .then((nextData) => {
        if (cancelled) return;
        setData(nextData);
        setStatus("allowed");
        setMessage("관리자 데이터를 불러왔습니다.");
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        const errorMessage =
          error instanceof Error
            ? error.message
            : "관리자 데이터를 불러오지 못했습니다.";

        setData(null);
        setStatus(
          errorMessage.includes("관리자 권한") ? "denied" : "error",
        );
        setMessage(errorMessage);
      });

    return () => {
      cancelled = true;
    };
  }, [user]);

  const adminIds = useMemo(
    () => new Set(data?.admins.map((admin) => admin.uid) ?? []),
    [data?.admins],
  );
  const visibleUsers = useMemo(() => {
    const keyword = search.trim().toLocaleLowerCase("ko");

    return (data?.users ?? [])
      .filter(
        (item) =>
          !keyword ||
          item.name.toLocaleLowerCase("ko").includes(keyword) ||
          (item.email ?? "").toLocaleLowerCase("ko").includes(keyword) ||
          item.uid.toLocaleLowerCase().includes(keyword),
      )
      .slice(0, 100);
  }, [data?.users, search]);

  if (isInitialLoading || status === "checking") return <LoadingSplash />;

  async function addAdmin(item: AdminUserSummary) {
    setBusyUserId(item.uid);
    setMessage(`${item.email ?? item.name} 관리자 등록 중`);

    try {
      await addSurveyAdmin(item);
      const nextData = await getAdminDashboardData();
      setData(nextData);
      setMessage(`${item.email ?? item.name}을(를) 관리자로 등록했습니다.`);
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "관리자 등록에 실패했습니다.",
      );
    } finally {
      setBusyUserId(null);
    }
  }

  async function deleteAdmin(item: AdminUserSummary) {
    const label = item.email ?? item.name;
    if (!window.confirm(`${label}의 관리자 권한을 삭제할까요?`)) return;

    setBusyUserId(item.uid);
    setMessage(`${label} 관리자 권한 삭제 중`);

    try {
      await removeSurveyAdmin(item.uid);
      const nextData = await getAdminDashboardData();
      setData(nextData);
      setMessage(`${label}의 관리자 권한을 삭제했습니다.`);
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : "관리자 권한 삭제에 실패했습니다.",
      );
    } finally {
      setBusyUserId(null);
    }
  }

  if (status === "signed-out") {
    return (
      <AppFrame title="관리자 센터" subtitle="관리자 전용" reportsReady>
        <Panel className="py-10 text-center">
          <LockKeyhole className="mx-auto h-10 w-10 text-blue-900" />
          <h2 className="mt-4 text-xl font-bold text-slate-950">
            관리자 로그인이 필요합니다
          </h2>
          <p className="mt-2 text-sm font-semibold text-slate-500">
            관리자로 등록된 Google 계정으로 로그인하세요.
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

  if (status === "denied" || status === "error" || !data) {
    return (
      <AppFrame title="관리자 센터" subtitle="접근 제한" reportsReady>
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

  const comparedSurveyCount = data.surveys.filter(
    (survey) => survey.actualGrade !== null,
  ).length;
  const comparisonRate =
    data.surveys.length === 0
      ? 0
      : Math.round((comparedSurveyCount / data.surveys.length) * 100);

  return (
    <AppFrame
      title="관리자 센터"
      subtitle={`${data.admins.length}명의 관리자`}
      reportsReady
      action={
        <button
          type="button"
          onClick={() => void loadDashboard()}
          className="inline-flex h-9 items-center gap-1.5 border border-blue-200 bg-white px-3 text-xs font-bold text-blue-900"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          새로고침
        </button>
      }
    >
      <div className="grid gap-4">
        <Panel>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {[
              ["확인된 이용자", `${data.users.length}명`],
              ["설문 응답", `${data.surveys.length}건`],
              ["관리자", `${data.admins.length}명`],
              ["실제 등급 등록", `${comparisonRate}%`],
            ].map(([label, value]) => (
              <div key={label} className="border border-blue-100 bg-blue-50 p-3">
                <p className="text-xs font-bold text-slate-500">{label}</p>
                <p className="mt-1 text-xl font-black text-blue-950">{value}</p>
              </div>
            ))}
          </div>
          <p className="mt-3 text-xs font-semibold leading-5 text-slate-400">
            이용자 수는 로그인 방문 또는 설문 참여가 확인된 고유 계정 기준입니다.
          </p>
        </Panel>

        <Link
          href="/admin/surveys"
          className="flex items-center justify-between border border-blue-200 bg-blue-900 p-4 text-white shadow-[0_8px_22px_rgba(30,64,175,0.16)]"
        >
          <span className="inline-flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center bg-white/10">
              <ClipboardCheck className="h-5 w-5" />
            </span>
            <span>
              <span className="block text-sm font-black">설문 결과 확인</span>
              <span className="mt-0.5 block text-xs font-semibold text-blue-100">
                통계, 응답 검색, 비교 상태, CSV
              </span>
            </span>
          </span>
          <span className="text-sm font-black">{data.surveys.length}건</span>
        </Link>

        <Panel>
          <div className="mb-3 flex items-center justify-between gap-3">
            <div>
              <h2 className="inline-flex items-center gap-2 text-base font-bold text-slate-950">
                <ShieldCheck className="h-4 w-4 text-blue-900" />
                관리자 관리
              </h2>
              <p className="mt-1 text-xs font-semibold text-slate-500">
                현재 로그인한 관리자의 권한은 직접 삭제할 수 없습니다.
              </p>
            </div>
          </div>
          <div className="grid gap-2">
            {data.admins.map((admin) => {
              const isCurrentUser = admin.uid === user?.uid;

              return (
                <div
                  key={admin.uid}
                  className="flex items-center justify-between gap-3 border border-blue-100 bg-blue-50/60 p-3"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-slate-900">
                      {admin.name}
                      {isCurrentUser ? " · 현재 계정" : ""}
                    </p>
                    <p className="mt-0.5 truncate text-xs font-semibold text-slate-500">
                      {admin.email ?? admin.uid}
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={isCurrentUser || busyUserId !== null}
                    onClick={() => void deleteAdmin(admin)}
                    className="inline-flex h-9 shrink-0 items-center gap-1.5 border border-rose-200 bg-white px-3 text-xs font-bold text-rose-600 disabled:border-slate-200 disabled:text-slate-300"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    삭제
                  </button>
                </div>
              );
            })}
          </div>
        </Panel>

        <Panel>
          <div className="mb-3">
            <h2 className="inline-flex items-center gap-2 text-base font-bold text-slate-950">
              <Users className="h-4 w-4 text-blue-900" />
              이용자 관리
            </h2>
            <p className="mt-1 text-xs font-semibold text-slate-500">
              확인된 이용자를 이메일·이름·UID로 검색해 관리자로 추가할 수 있습니다.
            </p>
          </div>
          <label className="relative block">
            <Search className="pointer-events-none absolute left-3 top-3.5 h-4 w-4 text-slate-400" />
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="이메일, 이름 또는 UID 검색"
              aria-label="이용자 검색"
              className="h-11 w-full border border-blue-200 bg-white pl-9 pr-3 text-sm font-semibold outline-none focus:border-blue-700"
            />
          </label>
          <p className="mt-2 text-xs font-bold text-slate-400">
            {message} · {visibleUsers.length}명 표시
          </p>
          <div className="mt-3 grid max-h-[30rem] gap-2 overflow-y-auto">
            {visibleUsers.length === 0 ? (
              <p className="py-6 text-center text-sm font-bold text-slate-400">
                조건에 맞는 이용자가 없습니다.
              </p>
            ) : (
              visibleUsers.map((item) => {
                const isAdmin = adminIds.has(item.uid);

                return (
                  <div
                    key={item.uid}
                    className="flex items-center justify-between gap-3 border border-slate-200 bg-white p-3"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-slate-900">
                        {item.name}
                      </p>
                      <p className="mt-0.5 truncate text-xs font-semibold text-slate-500">
                        {item.email ?? item.uid}
                      </p>
                      <p className="mt-1 text-[11px] font-semibold text-slate-400">
                        최근 확인 {formatDate(item.lastSeenAt)}
                      </p>
                    </div>
                    {isAdmin ? (
                      <span className="shrink-0 border border-blue-200 bg-blue-50 px-2 py-1 text-[11px] font-bold text-blue-900">
                        관리자
                      </span>
                    ) : (
                      <button
                        type="button"
                        disabled={busyUserId !== null}
                        onClick={() => void addAdmin(item)}
                        className="inline-flex h-9 shrink-0 items-center gap-1.5 bg-blue-900 px-3 text-xs font-bold text-white disabled:bg-slate-300"
                      >
                        <UserPlus className="h-3.5 w-3.5" />
                        관리자 추가
                      </button>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </Panel>
      </div>
    </AppFrame>
  );
}
