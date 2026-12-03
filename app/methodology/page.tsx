"use client";

import Link from "next/link";
import {
  AlertTriangle,
  ArrowLeft,
  BarChart3,
  Binary,
  Calculator,
  ChartNoAxesCombined,
  Database,
  Gauge,
  Sigma,
  Target,
} from "lucide-react";
import { AppFrame } from "@/components/app-frame";
import { Panel } from "@/components/ui";

function Formula({ children }: { children: string }) {
  return (
    <div className="my-3 overflow-x-auto border-l-4 border-blue-900 bg-blue-50 px-4 py-3 font-mono text-sm font-bold leading-6 text-blue-950">
      {children}
    </div>
  );
}

function MethodSection({
  number,
  title,
  icon: Icon,
  children,
}: {
  number: string;
  title: string;
  icon: typeof Calculator;
  children: React.ReactNode;
}) {
  return (
    <Panel>
      <div className="flex items-start gap-3">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center bg-blue-900 text-white">
          <Icon className="h-5 w-5" />
        </span>
        <div className="min-w-0">
          <p className="text-xs font-bold text-blue-700">METHOD {number}</p>
          <h2 className="mt-1 break-keep text-xl font-bold leading-snug text-slate-950">
            {title}
          </h2>
        </div>
      </div>
      <div className="mt-4 break-keep text-sm font-semibold leading-7 text-slate-600">
        {children}
      </div>
    </Panel>
  );
}

export default function MethodologyPage() {
  return (
    <AppFrame
      title="추정 방식 자세히 보기"
      subtitle="계산 원리와 해석 방법"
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
          <p className="text-sm font-bold text-blue-100">계산 방법론</p>
          <h2 className="mt-2 break-keep text-3xl font-bold leading-tight">
            입력한 점수가
            <br />
            예상 등수로 바뀌는 과정
          </h2>
          <p className="mt-3 break-keep text-sm font-semibold leading-6 text-blue-100">
            이 서비스는 실제 학교 전체 성적표를 조회하지 않습니다. 사용자가
            입력한 점수와 친구 표본을 바탕으로 점수 누적분포를 만들고, 그 분포
            안에서 등수와 등급 가능성을 추정합니다.
          </p>
        </Panel>

        <MethodSection
          number="01"
          title="예측할 점수를 먼저 결정합니다"
          icon={Target}
        >
          <p>
            선택한 예측 대상에 따라 본인 점수와 친구 표본에서 사용하는 값이
            달라집니다. 모든 점수는 0점에서 100점 사이로 제한합니다.
          </p>
          <Formula>{"중간 예측 점수 = M"}</Formula>
          <Formula>{"기말 예측 점수 = F"}</Formula>
          <Formula>{"학기말 합산 점수 S = (M + F) / 2"}</Formula>
          <p>
            중간 예측에는 친구들의 중간 점수, 기말 예측에는 친구들의 기말 점수를
            사용합니다. 학기말 예측에서는 각 친구의 중간·기말 평균을 사용합니다.
            대상 전용으로 추가한 표본은 다른 시험의 계산에 섞지 않습니다.
          </p>
        </MethodSection>

        <MethodSection
          number="02"
          title="학기말 평균과 분산을 구성합니다"
          icon={Sigma}
        >
          <p>
            학기말 예측에서는 중간과 기말의 평균을 같은 비율로 결합합니다.
            친구들의 중간·기말 점수 변화로 기말 평균을 보정합니다. 친구 표본이
            적을 때는 관측값이 지나치게 흔들리지 않도록 기본 분포의 영향력을 더
            크게 두는 안정화 보정을 적용합니다.
          </p>
          <Formula>{"학기말 평균 μS = (μM + μF) / 2"}</Formula>
          <Formula>{"Var(S) = {σM² + σF² + 2ρσMσF} / 4"}</Formula>
          <p>
            여기서 ρ는 같은 친구의 중간·기말 점수가 함께 오르내리는 정도입니다.
            표본이 적으면 이 값이 한쪽으로 지나치게 치우칠 수 있으므로 표본 수에
            따라 중립값에 가깝게 보정합니다. 두 시험을 무조건 별개라고 가정하는
            것보다 합산 점수의 퍼진 정도를 현실적으로 유지하기 위한 장치입니다.
          </p>
        </MethodSection>

        <MethodSection
          number="03"
          title="세 가지 분포 모델을 만듭니다"
          icon={Binary}
        >
          <p className="font-bold text-slate-900">표준 모델</p>
          <p className="mt-1">
            입력한 평균 μ와 표준편차 σ를 사용하는 정규분포입니다. 시험 점수는
            0~100점만 가능하므로 일반 정규분포를 그대로 쓰지 않고, 해당 구간
            안의 확률의 합이 다시 100%가 되도록 0~100점 구간에 맞춰 보정합니다.
          </p>
          <Formula>
            {"F(x) = {Φ((x-μ)/σ) - Φ((0-μ)/σ)} / {Φ((100-μ)/σ) - Φ((0-μ)/σ)}"}
          </Formula>

          <p className="mt-5 font-bold text-slate-900">쌍봉형 모델</p>
          <p className="mt-1">
            약 20점과 70점 부근에 두 개의 봉우리를 둔 혼합 형태입니다. 평균에
            따라 두 봉우리의 중심을 조금 이동시키고, 표준편차 추정값에 따라
            봉우리 폭을 조절합니다. 두 봉우리 사이가 완전히 0명이 되지 않도록
            작은 균등 확률질량도 추가합니다. 중간·기말 단독 예측에서는 이 모델만
            사용합니다.
          </p>
          <Formula>
            {"f(x) ∝ 0.08 + 0.88·G(x; 왼쪽 봉우리) + G(x; 오른쪽 봉우리)"}
          </Formula>

          <p className="mt-5 font-bold text-slate-900">혼합 모델</p>
          <p className="mt-1">
            쌍봉형 누적분포와 표준 누적분포를 결합합니다. 현재 계산에서는
            쌍봉형을 72%, 표준 모델을 28% 반영합니다.
          </p>
          <Formula>{"F혼합(x) = 0.72·F쌍봉(x) + 0.28·F표준(x)"}</Formula>
        </MethodSection>

        <MethodSection
          number="04"
          title="친구 표본으로 분포를 보정합니다"
          icon={Database}
        >
          <p>
            친구 점수를 낮은 점수부터 정렬하고 각 점수의 경험적 백분위를
            계산합니다. 동점은 같은 점수 구간의 중앙 위치를 사용합니다. 이렇게
            얻은 ‘점수–백분위’ 쌍을 분포의 관측 앵커로 사용합니다.
          </p>
          <Formula>
            {
              "경험적 백분위 = (더 낮은 표본 수 + 동점 구간의 중앙) / 표본 수 × 100"
            }
          </Formula>
          <p>
            각 친구 점수는 가까운 점수 구간에 더 큰 영향을 주고, 멀어질수록
            영향이 부드럽게 줄어들도록 반영됩니다. 표본 영향력은 표본 수가
            늘수록 커지지만 최대치를 제한해 작은 표본이 전체 분포를 완전히
            뒤집지 않게 합니다. 보정 후에는 누적분포가 점수와 함께 감소하지
            않도록 단조화하고, 0점에서 0%, 100점에서 100%가 되도록 끝점을
            고정합니다.
          </p>
        </MethodSection>

        <MethodSection
          number="05"
          title="백분위를 등수로 변환합니다"
          icon={Calculator}
        >
          <p>
            완성된 누적분포 F(x)는 ‘x점 이하인 학생의 비율’을 뜻합니다. 따라서
            내 점수보다 높은 학생의 비율은 1-F(x)입니다. 수강자 수 N을 곱하고
            올림해 예상 등수를 구합니다.
          </p>
          <Formula>{"예상 등수 = ceil({1 - F(내 점수)} × N)"}</Formula>
          <p>
            친구 표본 중 실제로 내 점수보다 높은 친구가 k명 관측됐다면 내 등수를
            최소 k+1등으로 제한합니다. 분포 추정치가 관측 사실보다 지나치게 좋은
            등수를 제시하지 못하게 하는 보수적인 하한입니다.
          </p>
        </MethodSection>

        <MethodSection
          number="06"
          title="등급 컷을 정수 등수로 배정합니다"
          icon={BarChart3}
        >
          <p>
            5등급제의 배정 비율은 10%·24%·32%·24%·10%입니다. 누적 기준은 상위
            10%·34%·66%·90%·100%가 됩니다. 수강자 수를 곱해 컷 등수를
            반올림하고, 앞 등급의 컷보다 작아지지 않도록 순서대로 보정합니다.
          </p>
          <Formula>{"등급 누적 컷 = N × {10%, 34%, 66%, 90%, 100%}"}</Formula>
          <p>
            각 등급의 점수 컷은 누적 점수 분포를 거꾸로 읽어 계산합니다. 예를
            들어 상위 10% 컷은 낮은 점수부터 90%가 쌓이는 지점의 점수입니다.
            학기말 예측에서 필요한 기말 점수는 합산식에서 역산합니다.
          </p>
          <Formula>{"필요 기말 점수 = 2 × 학기말 컷 - 내 중간 점수"}</Formula>
        </MethodSection>

        <MethodSection
          number="07"
          title="등수 범위와 등급 가능성을 계산합니다"
          icon={ChartNoAxesCombined}
        >
          <p>
            한 개의 예상 등수만 보여주면 표본 오차가 숨겨지므로, 평균 추정
            오차와 기본 분포에 의존하는 정도를 점수 불확실성으로 변환합니다.
            불확실성은 낮은 점수 방향을 조금 더 넓게 둔 비대칭 형태입니다.
          </p>
          <p className="mt-3">
            가능한 오차 범위를 확률이 고르게 나뉘도록 401개의 점수 경우로 만들고
            각각을 등수로 변환합니다. 정렬된 등수 경우의 12.5% 지점부터 87.5%
            지점까지를 화면의 예상 등수 범위로 사용합니다. 즉, 표시되는 범위는
            현재 모델 아래에서 약 75%의 질량을 포함하도록 설계됐습니다.
          </p>
          <p className="mt-3">
            등급 가능성은 각 등수 표본이 어느 등급 구간에 들어가는지 평균내어
            계산합니다. 컷 바로 근처에서는 반올림과 동점 불확실성을 반영하기
            위해 컷 근처의 값을 부드럽게 나누는 보정을 적용하므로, 컷을 조금
            넘었다고 특정 등급 확률이 즉시 100%가 되지는 않습니다.
          </p>
        </MethodSection>

        <MethodSection
          number="08"
          title="화면의 신뢰도 점수를 만듭니다"
          icon={Gauge}
        >
          <p>
            신뢰도 막대는 ‘결과가 맞을 확률’이 아닙니다. 표본 수가 많을수록
            높아지고, 표본 평균의 예상 흔들림이 클수록 낮아지는 근거 점수입니다.
          </p>
          <Formula>{"평균의 예상 흔들림 = 추정 표준편차 / √표본 수"}</Formula>
          <Formula>
            {
              "신뢰도 = 18 + {n/(n+8)}×82 - 0.45×(1.96×평균의 예상 흔들림), 8~96%로 제한"
            }
          </Formula>
          <p>
            친구 표본이 같은 반 전체를 무작위로 대표하지 않거나,
            수행평가·가산점·동점 처리처럼 입력하지 않은 규칙이 있다면 신뢰도가
            높게 표시돼도 실제 결과는 달라질 수 있습니다.
          </p>
        </MethodSection>

        <MethodSection
          number="09"
          title="기말 평균 추정값을 역산합니다"
          icon={Sigma}
        >
          <p>
            학기말 예측에서 사용자가 중간고사 평균을 입력한 경우에만 기말 평균
            추정값을 제공합니다. 누적 50% 컷을 학기말 중앙값으로 보고, 중간과
            기말이 같은 비율로 반영된다는 가정에서 역산합니다.
          </p>
          <Formula>
            {"기말 평균 추정 = 2 × 학기말 누적 50% 컷 - 중간 평균"}
          </Formula>
          <p>
            중간 평균을 입력하지 않으면 이 값을 표시하지 않습니다. 이는 실제
            기말 평균을 직접 관측한 값이 아니라 현재 분포 모델의 중앙 컷에서
            계산한 추정치입니다.
          </p>
        </MethodSection>

        <Panel className="!border-amber-300 !bg-amber-50">
          <div className="flex items-start gap-3">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" />
            <div>
              <h2 className="text-base font-bold text-amber-950">
                해석할 때 주의하세요
              </h2>
              <ul className="mt-2 grid gap-2 border-l-2 border-amber-300 pl-3 text-sm font-semibold leading-6 text-amber-900">
                <li>
                  공식 성적이나 학교가 확정한 등수가 아닌 통계적 추정입니다.
                </li>
                <li>친한 친구만 입력하면 표본 선택 편향이 생길 수 있습니다.</li>
                <li>
                  결시자, 동점자 처리, 수행평가와 가중치는 별도로 반영되지
                  않습니다.
                </li>
                <li>
                  표본이 적을수록 기본 분포와 모델 선택의 영향이 커집니다.
                </li>
                <li>
                  결과는 학습 계획을 위한 참고 자료로 사용하는 것이 적절합니다.
                </li>
              </ul>
            </div>
          </div>
        </Panel>

        <Link
          href="/"
          className="inline-flex h-14 w-full items-center justify-center gap-2 bg-blue-900 px-5 text-base font-bold text-white shadow-[0_10px_24px_rgba(30,58,138,0.24)] transition active:bg-blue-800"
        >
          <ArrowLeft className="h-5 w-5" />
          성적 입력으로 돌아가기
        </Link>
      </div>
    </AppFrame>
  );
}
