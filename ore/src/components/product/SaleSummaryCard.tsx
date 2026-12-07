import type { SaleCardData } from "../../types/sale";
import { CATEGORY_LABEL_MAP } from "../../constants/productCategories";

import logoIcon from "../../assets/logo_icon.svg";
import logoName from "../../assets/logo_ore.svg";

type SaleSummaryCardProps = {
  data: SaleCardData;
  side?: "front" | "back";
  isExport?: boolean;
};

// 날짜 표시 형식 변환
function formatDate(date: string | null): string {
  if (!date) return "정보 없음";

  return date.slice(0, 10).replace(/-/g, ".");
}

export default function SaleSummaryCard({
  data,
  side = "front",
  isExport = false,
}: SaleSummaryCardProps) {
  const isFront = side === "front";

  const productInfos = [
    [
      "구매일",
      `${formatDate(data.purchaseDate)}${
        data.usageDays !== null ? ` (${data.usageDays}일 사용)` : ""
      }`,
    ],
    [
      "보증기간",
      data.warrantyEndDate
        ? `${formatDate(data.warrantyEndDate)} 까지`
        : "정보 없음",
    ],
    ["수리", `${data.repairCount}회`],
    ["리콜", data.hasRecall ? "Y" : "N"],
    ["소유권 이전", data.hasOwnershipTransfer ? "Y" : "N"],
  ];

  return (
    <div
      className={`
    flex w-full flex-col
    rounded-[20px]
    border border-primary-01 border-[2px]
    bg-neutral-04
    px-[30px] py-[20px]
    ${isExport ? "h-auto min-h-full" : "h-full min-h-0 overflow-hidden"}
  `}
    >
      {/* 상단 */}
      <div className="flex shrink-0 items-start justify-between">
        <img src={logoIcon} alt="로고아이콘" height={15} />
        <img src={logoName} alt="로고이름" height={15} />
      </div>

      {isFront ? (
        <>
          {/* 제품명 및 카테고리 */}
          <div className="mt-[5px] flex shrink-0 flex-col gap-[3px]">
            <p className="mt-[5px] text-body-sb-16">{data.productName}</p>
            <p className="text-body-r-12 text-gray-01">
              {CATEGORY_LABEL_MAP[data.category]}
            </p>
          </div>

          {/* 점수 */}
          <div className="my-[35px] shrink-0 text-center">
            <span className="text-title-b-32 text-primary-02">
              {data.score}점
            </span>
          </div>

          {/* 제품 정보 */}
          <div className="flex shrink-0 flex-col">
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

          {/* AI 분석 */}
          <div
            className={`
    flex flex-col
    border-t border-dashed border-gray-01
    pt-[3px]
    ${isExport ? "shrink-0" : "min-h-0 flex-1"}
  `}
          >
            <p className="shrink-0 text-body-r-16 text-gray-01">AI 분석</p>

            <div
              className={`
      mt-[5px]
      text-body-m-16
      whitespace-pre-wrap
      break-words
      ${
        isExport
          ? "overflow-visible"
          : "min-h-0 flex-1 overflow-y-auto no-scrollbar"
      }
    `}
            >
              {data.analysis}
            </div>
          </div>
        </>
      ) : (
        <div className="flex flex-1 flex-col gap-[15px] py-[20px]">
          {/* AI 점수 산정 기준 */}
          <div className="flex flex-col gap-[4px] text-center">
            <p className="text-body-sb-20 text-primary-02">AI 점수 산정 기준</p>

            <p className="text-body-r-15 text-gray-01">
              제품 관리 이력을 기반으로 종합 점수를 산정합니다.
            </p>
          </div>

          {/* 주요 분석 항목 */}
          <div className="flex flex-col gap-[8px] border-t border-dashed border-gray-01 pt-[12px]">
            <p className="text-body-sb-16 text-primary-02">주요 분석 항목</p>

            <div className="grid grid-cols-2 gap-x-[20px] gap-y-[4px] text-body-r-14">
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

          {/* 이용 안내 */}
          <div className="flex flex-col gap-[8px] border-t border-dashed border-gray-01 pt-[12px]">
            <div className="flex flex-col gap-[5px] rounded-[10px] bg-primary-01/10 p-[12px]">
              <p className="text-body-sb-14 text-primary-02">이용 안내</p>

              <p className="text-body-r-14 leading-[1.6]">
                AI 분석 결과는 제품 관리 이력을 기반으로 제공되는 참고 정보이며,
                실제 품질, 안전성, 거래 가격 및 거래 가능 여부를 보증하지
                않습니다.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* 하단 */}
      <div
        className="
    mt-auto flex shrink-0
    justify-between
    pt-[20px]
    text-body-r-16
  "
      >
        <span>판매자 : {data.sellerName}</span>
        <span>{formatDate(data.generatedAt)}</span>
      </div>
    </div>
  );
}
