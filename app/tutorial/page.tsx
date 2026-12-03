"use client";

import Link from "next/link";
import {
  ArrowLeft,
  BarChart3,
  BookOpen,
  Calculator,
  CheckCircle2,
  Cloud,
  FileText,
  FolderOpen,
  Gauge,
  Link2,
  Menu,
  RotateCcw,
  SlidersHorizontal,
  Users,
  WifiOff,
} from "lucide-react";
import { AppFrame } from "@/components/app-frame";
import { Panel } from "@/components/ui";

const tutorialSections = [
  {
    number: "01",
    title: "예측 대상을 선택할 수 있어요",
    description:
      "중간, 기말, 학기말 중 확인하려는 결과를 먼저 선택합니다. 선택한 대상에 맞춰 필요한 점수와 친구 표본 입력칸이 자동으로 바뀝니다.",
    icon: BookOpen,
    points: [
      "중간: 중간 점수만 입력",
      "기말: 기말 점수만 입력",
      "학기말: 중간·기말 점수를 모두 입력",
    ],
  },
  {
    number: "02",
    title: "예측 모델을 선택할 수 있어요",
    description:
      "점수 분포를 어떤 모양으로 추정할지 선택합니다. 중간과 기말은 쌍봉형 모델로 고정되고, 학기말에서는 세 가지 모델을 비교해 선택할 수 있습니다.",
    icon: SlidersHorizontal,
    points: [
      "표준: 평균과 표준편차를 사용하는 종 모양 분포",
      "쌍봉형: 낮은 점수대와 높은 점수대가 나뉜 분포",
      "혼합: 표준 분포와 쌍봉형 분포를 함께 반영",
    ],
  },
  {
    number: "03",
    title: "과목과 내 점수를 입력할 수 있어요",
    description:
      "과목명과 수강자 수를 입력한 뒤 내 시험 점수를 적습니다. 학기말 예측은 중간과 기말을 같은 비율로 합산합니다.",
    icon: Calculator,
    points: [
      "점수는 0점부터 100점까지 입력",
      "중간·기말 예측은 쌍봉형 모델로 자동 계산",
      "학기말에서는 원하는 분포 모델 선택 가능",
    ],
  },
  {
    number: "04",
    title: "친구 표본을 추가하고 관리할 수 있어요",
    description:
      "같은 과목을 듣는 친구들의 점수를 추가하면 실제 점수 분포에 가까운 예측을 만들 수 있습니다. 표본이 많을수록 결과가 안정적입니다.",
    icon: Users,
    points: [
      "중간 예측에는 친구 중간 점수",
      "기말 예측에는 친구 기말 점수",
      "학기말 예측에는 친구의 중간·기말 점수 한 쌍",
      "잘못 추가한 표본은 오른쪽 삭제 버튼으로 제거",
    ],
  },
  {
    number: "05",
    title: "입력 진행 상태를 확인할 수 있어요",
    description:
      "화면 위쪽의 원형 진행 표시가 과목, 점수, 친구 표본의 입력 완료 여부를 보여줍니다. 입력이 부족할 때 누르면 아직 작성하지 않은 항목으로 바로 이동합니다.",
    icon: Gauge,
    points: [
      "필수 입력 완료 개수를 원형 표시로 확인",
      "누락된 입력칸으로 자동 이동",
      "모든 입력이 끝나면 표시를 눌러 요약 리포트 열기",
    ],
  },
  {
    number: "06",
    title: "공통 입력값을 공유할 수 있어요",
    description:
      "공유 링크를 복사해 같은 과목을 듣는 친구에게 보낼 수 있습니다. 링크를 열면 과목, 수강자 수, 모델, 통계와 친구 표본 같은 공통 값이 자동으로 적용됩니다.",
    icon: Link2,
    points: [
      "내 개인 시험 점수는 공유 링크에 포함하지 않음",
      "공유 링크를 열면 ‘공유 데이터 적용됨’ 표시",
      "받은 사람은 자기 점수만 추가해 바로 예측 가능",
    ],
  },
  {
    number: "07",
    title: "입력을 초기화할 수 있어요",
    description:
      "문서함에서 문서 오른쪽의 초기화 버튼을 누르면 해당 문서의 과목, 점수와 친구 표본을 처음 상태로 되돌릴 수 있습니다.",
    icon: RotateCcw,
    points: [
      "새 과목을 처음부터 입력할 때 사용",
      "열려 있지 않은 문서도 문서함에서 바로 초기화",
      "저장해 둔 다른 문서는 문서함에서 다시 열기 가능",
    ],
  },
  {
    number: "08",
    title: "요약 리포트를 확인할 수 있어요",
    description:
      "입력이 완료되면 예상 등급, 등급 가능성, 예상 등수 범위를 한 화면에서 확인할 수 있습니다.",
    icon: CheckCircle2,
    points: [
      "가장 가능성 높은 등급",
      "예상 등수 범위와 신뢰도",
      "등급별 가능성 비교",
    ],
  },
  {
    number: "09",
    title: "상세 리포트를 살펴볼 수 있어요",
    description:
      "상세 리포트에서는 등급별 추정 컷과 전체 점수 분포에서 내 위치를 확인할 수 있습니다.",
    icon: BarChart3,
    points: [
      "등급별 중앙 추정 컷",
      "점수 분포와 내 위치",
      "표본 수와 적용된 예측 모델",
      "등급별 확률과 예상 등수 배정 범위",
      "중간 평균 입력 시 학기말 50% 컷에서 기말 평균 추정",
      "요약 리포트로 돌아가기",
    ],
  },
  {
    number: "10",
    title: "아래 메뉴로 화면을 이동할 수 있어요",
    description:
      "화면 아래에는 입력, 요약, 상세 메뉴가 항상 표시됩니다. 필수 입력이 끝나기 전에는 결과 메뉴가 잠겨 잘못된 빈 리포트가 열리지 않습니다.",
    icon: BarChart3,
    points: [
      "입력: 점수와 친구 표본 작성",
      "요약: 핵심 예상 결과 확인",
      "상세: 등급 컷과 분포 그래프 확인",
    ],
  },
  {
    number: "11",
    title: "내신 문서를 저장할 수 있어요",
    description:
      "Google 로그인 후 과목별 입력값을 내신 문서로 저장하고 여러 기기에서 다시 열 수 있습니다. 로그인하지 않아도 현재 기기에는 작성 중인 입력값이 보관됩니다.",
    icon: Cloud,
    points: [
      "Google 로그인과 로그아웃",
      "과목별 내신 문서 자동 저장",
      "현재 기기에서 작성 중인 내용 자동 보관",
    ],
  },
  {
    number: "12",
    title: "문서함에서 여러 과목을 관리할 수 있어요",
    description:
      "입력 화면의 문서함 버튼에서 저장된 과목을 관리합니다. 새 문서를 만들거나 기존 문서를 열고, 필요 없는 문서를 삭제하거나 최신 상태로 새로고침할 수 있습니다.",
    icon: FolderOpen,
    points: [
      "새 내신 문서 만들기",
      "저장된 과목 선택해서 열기",
      "문서 삭제와 목록 새로고침",
      "현재 선택된 문서 강조 표시",
    ],
  },
  {
    number: "13",
    title: "사이드 메뉴에서 도움말을 볼 수 있어요",
    description:
      "왼쪽 위 메뉴 버튼을 누르면 앱 사용법과 정보 안내가 열립니다. 처음 안내를 다시 보거나 상세 튜토리얼과 계산 원리 페이지로 이동할 수 있습니다.",
    icon: Menu,
    points: [
      "처음 접속 안내 다시 보기",
      "앱 전체 기능을 설명하는 상세 튜토리얼",
      "수식까지 설명하는 추정 방식 자세히 보기",
      "개인정보방침 확인",
    ],
  },
  {
    number: "14",
    title: "연결이 끊겨도 일부 화면을 볼 수 있어요",
    description:
      "인터넷 연결이 잠시 끊겨도 이미 열어 둔 입력값과 저장된 화면은 계속 확인할 수 있습니다. 연결이 돌아오면 최신 분석과 내신 문서함을 다시 불러옵니다.",
    icon: WifiOff,
    points: [
      "현재 기기에 저장된 입력값 유지",
      "미리 불러온 화면 확인",
      "인터넷 복구 후 최신 내용으로 다시 연결",
    ],
  },
  {
    number: "15",
    title: "결과의 의미를 함께 확인할 수 있어요",
    description:
      "신뢰도는 정답 확률이 아니라 표본 수와 예상 흔들림을 바탕으로 만든 참고 지표입니다. 더 자세한 계산 과정은 ‘추정 방식 자세히 보기’에서 확인할 수 있습니다.",
    icon: FileText,
    points: [
      "예상값은 학교가 확정한 공식 성적이 아님",
      "친구 표본이 다양하고 많을수록 결과가 안정적",
      "학습 계획을 세우는 참고 자료로 활용",
    ],
  },
] as const;

export default function TutorialPage() {
  return (
    <AppFrame
      title="자세한 튜토리얼"
      subtitle="앱 전체 기능 안내"
      reportsReady={false}
    >
      <div className="grid gap-4">
        <Link
          href="/"
          className="inline-flex h-11 w-fit items-center justify-center gap-2 border border-blue-200 bg-white px-4 text-sm font-bold text-blue-900 shadow-sm transition hover:bg-blue-50"
        >
          <ArrowLeft className="h-4 w-4" />
          돌아가기
        </Link>

        <Panel className="!border-blue-900 !bg-blue-900 text-white p-4 rounded-lg">
          <p className="text-sm font-bold text-blue-100">전체 사용 설명서</p>
          <h2 className="mt-2 break-keep text-3xl font-bold leading-tight">
            앱의 모든 기능을
            <br />한 번에 알아보세요
          </h2>
          <p className="mt-3 break-keep text-sm font-semibold leading-6 text-blue-100">
            입력과 예측부터 공유, 리포트, 내신 문서함과 도움말까지 순서대로
            설명합니다.
          </p>
        </Panel>

        <div className="grid gap-3">
          {tutorialSections.map((section) => {
            const Icon = section.icon;

            return (
              <Panel key={section.number}>
                <div className="flex items-start gap-3">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center bg-blue-900 text-white">
                    <Icon className="h-5 w-5" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-blue-700">
                      STEP {section.number}
                    </p>
                    <h2 className="mt-1 break-keep text-xl font-bold leading-snug text-slate-950">
                      {section.title}
                    </h2>
                  </div>
                </div>
                <p className="mt-4 break-keep text-sm font-semibold leading-6 text-slate-600">
                  {section.description}
                </p>
                <ul className="mt-3 grid gap-2 border-l-2 border-blue-200 pl-3">
                  {section.points.map((point) => (
                    <li
                      key={point}
                      className="text-sm font-bold leading-5 text-slate-700"
                    >
                      {point}
                    </li>
                  ))}
                </ul>
              </Panel>
            );
          })}
        </div>

        <Link
          href="/"
          className="inline-flex h-14 w-full items-center justify-center gap-2 bg-blue-900 px-5 text-base font-bold text-white shadow-[0_10px_24px_rgba(30,58,138,0.24)] transition active:bg-blue-800"
        >
          <ArrowLeft className="h-5 w-5" />
          성적 입력 시작하기
        </Link>
      </div>
    </AppFrame>
  );
}
