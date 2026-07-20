"use client";

import Image from "next/image";

export function LoadingSplash({ message = "성적 데이터를 불러오는 중" }: { message?: string }) {
  return (
    <main className="flex min-h-dvh items-center justify-center bg-[#f8fbff] px-6 text-center">
      <div className="w-full max-w-xs">
        <Image
          src="/images/grade-loading.gif"
          alt="성적 리포트를 확인하는 학생 일러스트"
          width={460}
          height={460}
          unoptimized
          className="mx-auto w-52 mix-blend-multiply sm:w-60"
        />
        <p className="mt-2 text-lg font-bold text-blue-950">내신등급 전망대</p>
        <p className="mt-1 text-sm font-semibold text-slate-500">{message}</p>
        <div className="mx-auto mt-5 h-1.5 w-28 overflow-hidden bg-blue-100">
          <div className="h-full w-1/2 animate-[loading-bar_1s_ease-in-out_infinite] bg-blue-800" />
        </div>
      </div>
    </main>
  );
}
