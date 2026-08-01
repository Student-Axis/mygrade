"use client";

import {
  Cloud,
  FileText,
  LogOut,
  Plus,
  RefreshCw,
  RotateCcw,
  Trash2,
} from "lucide-react";
import type { GradeDocumentMeta, GradeUser } from "@/lib/use-grade-model";

function formatDocumentTime(value: number) {
  return new Intl.DateTimeFormat("ko-KR", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(value));
}

export function DocumentWorkspace({
  user,
  documents,
  activeDocumentId,
  syncStatus,
  syncMessage,
  onSignOut,
  onCreateDocument,
  onOpenDocument,
  onResetDocument,
  onDeleteDocument,
  onRefreshDocuments,
}: {
  user: GradeUser | null;
  documents: GradeDocumentMeta[];
  activeDocumentId: string | null;
  syncStatus: string;
  syncMessage: string;
  onSignOut: () => void;
  onCreateDocument: () => void;
  onOpenDocument: (documentId: string) => void;
  onResetDocument: (documentId: string) => void;
  onDeleteDocument: (documentId: string) => void;
  onRefreshDocuments: () => void;
}) {
  const statusClass =
    syncStatus === "error"
      ? "text-rose-700"
      : syncStatus === "saving" || syncStatus === "loading"
        ? "text-amber-700"
        : "text-blue-900";

  if (!user) {
    return (
      <section className="rounded-none border border-blue-200/80 bg-white/90 p-4 shadow-[0_8px_22px_rgba(30,64,175,0.06)]">
        <div className="flex items-center gap-2 text-sm font-bold text-blue-900">
          <Cloud className="h-4 w-4" />
          내신 문서함
        </div>
        <p className="mt-2 text-xs font-semibold text-slate-500">
          오른쪽 위에서 Google 로그인 후 문서를 저장할 수 있습니다.
        </p>
      </section>
    );
  }

  return (
    <section className="rounded-none border border-blue-200/80 bg-white/90 p-4 shadow-[0_8px_22px_rgba(30,64,175,0.06)]">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0">
          <p className="flex items-center gap-2 text-sm font-bold text-blue-900">
            <Cloud className="h-4 w-4" />
            {user.name}
          </p>
          {user.email ? (
            <p className="mt-0.5 truncate text-xs font-bold text-slate-500">{user.email}</p>
          ) : null}
          <p className={`mt-1 text-xs font-bold ${statusClass}`}>
            {syncMessage || "내신 문서함 준비됨"}
          </p>
        </div>
        <div className="flex shrink-0 gap-1">
          <button
            type="button"
            aria-label="문서 새로고침"
            onClick={onRefreshDocuments}
            className="flex h-9 w-9 items-center justify-center rounded-none border border-blue-200 bg-white/70 text-blue-900 transition hover:bg-blue-50"
          >
            <RefreshCw className="h-4 w-4" />
          </button>
          <button
            type="button"
            aria-label="계정 나가기"
            onClick={onSignOut}
            className="flex h-9 w-9 items-center justify-center rounded-none border border-blue-200 bg-white/70 text-blue-900 transition hover:bg-blue-50"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
      <div className="mt-3 grid gap-2">
        <button
          type="button"
          onClick={onCreateDocument}
          className="inline-flex h-11 items-center justify-center gap-2 rounded-none border border-blue-200 bg-blue-50 px-4 text-sm font-bold text-blue-900 transition hover:bg-blue-100"
        >
          <Plus className="h-4 w-4" />
          새 문서
        </button>
        <div className="grid max-h-60 gap-2 overflow-auto">
          {documents.map((documentItem) => {
            const active = documentItem.id === activeDocumentId;

            return (
              <div
                key={documentItem.id}
                className={[
                  "grid grid-cols-[1fr_auto] items-center gap-2 border px-3 py-2",
                  active ? "border-blue-900 bg-blue-50" : "border-blue-200 bg-white/70",
                ].join(" ")}
              >
                <button
                  type="button"
                  onClick={() => onOpenDocument(documentItem.id)}
                  className="min-w-0 text-left"
                >
                  <span className="flex min-w-0 items-center gap-2">
                    <FileText className="h-4 w-4 shrink-0 text-blue-900" />
                    <span className="truncate text-sm font-bold text-slate-950">
                      {documentItem.title}
                    </span>
                  </span>
                  <span className="mt-1 block truncate text-xs font-bold text-slate-500">
                    {documentItem.subject} · {formatDocumentTime(documentItem.updatedAt)}
                  </span>
                </button>
                <div className="flex shrink-0 items-center gap-1">
                  <button
                    type="button"
                    aria-label={documentItem.title + " 초기화"}
                    title="문서 초기화"
                    onClick={() => onResetDocument(documentItem.id)}
                    className="flex h-8 w-8 items-center justify-center rounded-none text-slate-400 transition hover:bg-blue-100 hover:text-blue-900"
                  >
                    <RotateCcw className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    aria-label={documentItem.title + " 삭제"}
                    title="문서 삭제"
                    onClick={() => onDeleteDocument(documentItem.id)}
                    className="flex h-8 w-8 items-center justify-center rounded-none text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
