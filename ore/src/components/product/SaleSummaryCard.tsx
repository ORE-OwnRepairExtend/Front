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
        <div className="flex-1" />
      )}

      {/* 하단 */}
      <div className="mt-auto flex justify-between text-body-r-16">
        <span>판매자 : {data.sellerName}</span>
        <span>{formatDate(data.generatedAt)}</span>
      </div>
    </div>
  );
}
