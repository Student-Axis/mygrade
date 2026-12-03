import type { Metadata } from "next";
import { AppFrame } from "@/components/app-frame";
import { Panel } from "@/components/ui";

export const metadata: Metadata = {
  title: "개인정보방침 | 내신등급 전망대",
  robots: {
    index: false,
    follow: false,
  },
};

export default function PrivacyPage() {
  return (
    <AppFrame title="개인정보방침" subtitle="내신등급 전망대">
      <Panel>
        <p className="text-sm font-semibold leading-6 text-slate-600">
          본 앱(내신등급 전망대)은 Google 로그인 식별자와 사용자가 입력한
          과목명, 점수, 표본 데이터를 내신 문서함에 저장하여 여러 문서를 다시 열
          수 있도록 합니다. 저장된 데이터는 성적 산출과 문서 동기화 용도로만
          사용되며, 문의 사항이 있으신 경우 아래 문의 이메일로 연락 주시기
          바랍니다.
        </p>
        <p className="mt-4 text-sm font-bold text-blue-900">문의 이메일:</p>
        <p className="text-sm font-bold text-blue-900">
          <a
            href="mailto:hwanghj09@naver.com"
            className="underline underline-offset-2"
          >
            hwanghj09@naver.com
          </a>
        </p>
        <p className="text-sm font-bold text-blue-900">
          <a
            href="mailto:hyunseunglee2008@gmail.com"
            className="underline underline-offset-2"
          >
            hyunseunglee2008@gmail.com
          </a>
        </p>
      </Panel>
    </AppFrame>
  );
}
