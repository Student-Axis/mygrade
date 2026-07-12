import { AppFrame } from "@/components/app-frame";
import { Panel, PrimaryLink } from "@/components/ui";

export default function OfflinePage() {
  return (
    <AppFrame title="오프라인" subtitle="내신등급 전망대">
      <div className="grid gap-4">
        <Panel className="bg-white/80">
          <h2 className="text-3xl font-bold tracking-normal text-slate-950">
            연결이 끊겼어요
          </h2>
          <p className="mt-3 text-sm font-bold leading-6 text-slate-600">
            이미 열어둔 입력값과 캐시된 화면은 계속 볼 수 있어요. 네트워크가
            돌아오면 최신 분석 화면으로 다시 연결됩니다.
          </p>
        </Panel>
        <PrimaryLink href="/">입력 화면으로 이동</PrimaryLink>
      </div>
    </AppFrame>
  );
}
