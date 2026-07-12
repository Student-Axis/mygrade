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
          본 앱(내신등급 전망대)은 사용자의 어떠한 개인정보도 수집, 저장,
          공유하지 않습니다. 앱 내에서 발생하는 모든 데이터는 사용자의 기기
          내에서만 처리되며 외부에 전송되지 않습니다. 문의 사항이 있으신 경우
          개발자 이메일로 연락 주시기 바랍니다.
        </p>
      </Panel>
    </AppFrame>
  );
}
