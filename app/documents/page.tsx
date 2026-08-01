"use client";

import Link from "next/link";
import { LogIn, LogOut } from "lucide-react";
import { DocumentWorkspace } from "@/components/document-workspace";
import { AppFrame } from "@/components/app-frame";
import { LoadingSplash } from "@/components/loading-splash";
import { useGradeModel } from "@/lib/use-grade-model";
import { useRouter } from "next/navigation";

export default function DocumentsPage() {
  const router = useRouter();
  const {
    user,
    authReady,
    signInWithGoogle,
    signOutAccount,
    documents,
    activeDocumentId,
    createDocument,
    openDocument,
    resetDocument,
    deleteDocument,
    refreshDocuments,
    syncStatus,
    syncMessage,
    isInitialLoading,
  } = useGradeModel();

  if (isInitialLoading) return <LoadingSplash message="문서함을 불러오는 중" />;

  async function handleCreateDocument() {
    await createDocument();
    router.push("/");
  }

  function handleOpenDocument(documentId: string) {
    openDocument(documentId);
    router.push("/");
  }

  async function handleResetDocument(documentId: string) {
    const targetDocument = documents.find((documentItem) => documentItem.id === documentId);
    const documentTitle = targetDocument?.title || "이 문서";

    if (
      !window.confirm(
        documentTitle + "의 과목, 점수와 친구 표본을 모두 초기화할까요?",
      )
    ) {
      return;
    }

    const resetSucceeded = await resetDocument(documentId);
    if (resetSucceeded && documentId === activeDocumentId) {
      window.localStorage.removeItem("mygrade.friendDrafts.v1");
    }
  }

  return (
    <AppFrame
      title="문서함"
      subtitle="저장한 성적 문서"
      action={
        <div className="flex shrink-0 items-center gap-1.5">
          <Link
            href="/"
            className="inline-flex h-8 items-center rounded-md border border-blue-200 bg-blue-50 px-2.5 text-xs font-bold text-blue-900 transition hover:bg-blue-100"
          >
            입력 화면
          </Link>
          {!user ? (
            <button
              type="button"
              onClick={signInWithGoogle}
              disabled={!authReady}
              className="inline-flex h-8 items-center gap-1 rounded-md bg-blue-900 px-2.5 text-xs font-bold text-white transition hover:bg-blue-800 disabled:cursor-not-allowed disabled:bg-slate-300"
            >
              <LogIn className="h-3.5 w-3.5" />
              {authReady ? "Google 로그인" : "준비 중"}
            </button>
          ) : (
            <button
              type="button"
              onClick={signOutAccount}
              className="inline-flex h-8 items-center gap-1 rounded-md border border-blue-200 bg-blue-50 px-2.5 text-xs font-bold text-blue-900 transition hover:bg-blue-100"
            >
              <LogOut className="h-3.5 w-3.5" />
              로그아웃
            </button>
          )}
        </div>
      }
    >
      <div className="grid gap-4">
        <DocumentWorkspace
          user={user}
          documents={documents}
          activeDocumentId={activeDocumentId}
          syncStatus={syncStatus}
          syncMessage={syncMessage}
          onSignOut={signOutAccount}
          onCreateDocument={handleCreateDocument}
          onOpenDocument={handleOpenDocument}
          onResetDocument={handleResetDocument}
          onDeleteDocument={deleteDocument}
          onRefreshDocuments={refreshDocuments}
        />
      </div>
    </AppFrame>
  );
}
