import type { SaleCardData, SaleCardWarrantyStatus } from "../../types/sale";

import logoIcon from "../../assets/logo_icon.svg";
import logoName from "../../assets/logo_ore.svg";

type SaleSummaryCardProps = {
  data: SaleCardData;
  side?: "front" | "back";
};

// 보증 상태 표시 문구
const warrantyStatusText: Record<SaleCardWarrantyStatus, string> = {
  ACTIVE: "유효",
  EXPIRED: "만료",
  UNKNOWN: "미등록",
};

// 날짜 표시 형식 변환
function formatDate(date: string | null): string {
  if (!date) return "정보 없음";

  return date.slice(0, 10).replace(/-/g, ".");
}

export default function SaleSummaryCard({
  data,
  side = "front",
}: SaleSummaryCardProps) {
  const isFront = side === "front";

  const productInfos = [
    ["구매일", formatDate(data.purchaseDate)],
    [
      "사용 기간",
      data.usageDays !== null ? `${data.usageDays}일` : "정보 없음",
    ],
    [
      "보증 만료일",
      data.warrantyEndDate
        ? `${formatDate(data.warrantyEndDate)} 까지`
        : "정보 없음",
    ],
    ["보증 상태", warrantyStatusText[data.warrantyStatus]],
    ["수리", `${data.repairCount}회`],
    ["리콜", data.hasRecall ? "Y" : "N"],
    ["소유권 이전", data.hasOwnershipTransfer ? "Y" : "N"],
  ];

  return (
    <div
      className="
        flex h-full w-full
        flex-col
        rounded-[20px]
        border border-primary-01 border-[2px]
        bg-neutral-04
        px-[30px] py-[20px]
      "
    >
      {/* 상단 */}
      <div className="flex items-start justify-between">
        <img src={logoIcon} alt="로고아이콘" height={15} />
        <img src={logoName} alt="로고이름" height={15} />
      </div>

      {isFront ? (
        <>
          {/* 제품명 */}
          <div>
            <p className="mt-[5px] text-body-sb-16">{data.productName}</p>
            <p className="text-body-r-12 text-gray-01">{data.category}</p>
          </div>

          {/* 점수 */}
          <div className="my-[35px] text-center">
            <span className="text-title-b-32 text-primary-02">
              {data.score}점
            </span>
          </div>

          {/* 제품 정보 */}
          <div className="flex flex-col">
            {productInfos.map(([label, value]) => (
              <div
                key={label}
                className="
                  flex justify-between
                  border-t border-dashed border-gray-01
                  py-[3px]
                "
              >
                <span className="text-body-r-16 text-gray-01">{label}</span>

                <span className="text-body-m-16">{value}</span>
              </div>
            ))}
          </div>

          {/* AI 요약 */}
          <div
            className="
              border-t border-dashed border-gray-01
              py-[3px]
            "
          >
            <p className="text-body-r-16 text-gray-01">AI 분석</p>

            <p className="mt-[5px] text-body-m-16">{data.analysis}</p>
          </div>
        </>
      ) : (
        <div className="flex flex-1 flex-col gap-[15px] py-[20px]">
          {/* AI 점수 산정 기준 */}
          <div className="flex flex-col gap-[8px] text-center">
            <p className="text-title-b-24 text-primary-02">AI 점수 산정 기준</p>

            <p className="text-body-r-14">
              제품 관리 이력을 기반으로
              <br />
              0~100점의 종합 점수를 산정합니다.
            </p>
          </div>

          {/* 주요 분석 항목 */}
          <div className="flex flex-col gap-[8px] border-t border-dashed border-gray-01 pt-[12px]">
            <p className="text-body-sb-16 text-primary-02">주요 분석 항목</p>

            <div className="flex flex-col gap-[4px] text-body-r-14">
              {[
                "제품 사용 기간",
                "보증 상태",
                "수리 이력",
                "리콜 이력",
                "소유권 이전 이력",
              ].map((item) => (
                <div key={item} className="flex items-center gap-[8px]">
                  <span className="text-primary-02">✓</span>
                  <span>{item}</span>
                </div>
              ))}
            </div>
          </div>

          {/* 분석 원칙 */}
          <div className="flex flex-col gap-[8px] border-t border-dashed border-gray-01 pt-[12px]">
            <p className="text-body-sb-16 text-primary-02">분석 원칙</p>

            <p className="text-body-r-14 leading-[1.6]">
              제공된 정보만을 기반으로 분석하며, 확인되지 않은 정보는 추측하지
              않습니다. 리콜 이력이나 소유권 이전 이력만으로 제품의 위험성 또는
              품질 저하를 단정하지 않습니다.
            </p>
          </div>

          {/* 이용 안내 */}
          <div className="flex flex-col gap-[5px] rounded-[10px] bg-primary-01/10 p-[12px]">
            <p className="text-body-sb-14 text-primary-02">이용 안내</p>

            <p className="text-body-r-12 leading-[1.6] text-gray-01">
              AI 분석 결과는 제품 관리 이력을 기반으로 제공되는 참고 정보이며,
              실제 품질, 안전성, 거래 가격 및 거래 가능 여부를 보증하지
              않습니다.
            </p>
          </div>
        </div>
      )}

      {/* 하단 */}
      <div className="mt-auto flex justify-between text-body-r-16">
        <span>판매자 : {data.sellerName}</span>
        <span>{formatDate(data.generatedAt)}</span>
      </div>
    </div>
  );
}
