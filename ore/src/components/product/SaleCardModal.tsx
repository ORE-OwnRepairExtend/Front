import { useRef, useState } from "react";
import { toPng } from "html-to-image";

import closeIcon from "../../assets/icons/close.svg";
import saveIcon from "../../assets/icons/save.svg";

import type { SaleCardData } from "../../types/sale";
import SaleSummaryCard from "./SaleSummaryCard";
import CommonButton from "../common/CommonButton";

type SaleCardModalProps = {
  open: boolean;
  onClose: () => void;
  data: SaleCardData | null;
  isLoading: boolean;
  error: string | null;
  onRetry: () => void;
};

export default function SaleCardModal({
  open,
  onClose,
  data,
  isLoading,
  error,
  onRetry,
}: SaleCardModalProps) {
  const [flipped, setFlipped] = useState(false);
  const exportRef = useRef<HTMLDivElement>(null);
  const [isSaving, setIsSaving] = useState(false);

  if (!open) return null;

  const handleClose = () => {
    setFlipped(false);
    onClose();
  };

  const handleSave = async () => {
    if (!exportRef.current || isSaving || !data) return;

    try {
      setIsSaving(true);

      const dataUrl = await toPng(exportRef.current, {
        pixelRatio: 3,
        backgroundColor: "#FFFFFF",
        cacheBust: true,
      });

      const link = document.createElement("a");

      link.download = `ORE_판매요약카드_${data.productName}.png`;
      link.href = dataUrl;
      link.click();
    } catch (error) {
      console.error("판매 카드 이미지 저장 실패:", error);
      alert("이미지 저장에 실패했습니다.");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div
      className="
        fixed inset-0 z-50
        flex items-center justify-center
        bg-black/20
      "
      onClick={handleClose}
    >
      <div
        className="
          relative flex w-[517px]
          max-h-[95vh]
          flex-col items-center
          overflow-y-auto
          rounded-[16px]
          bg-secondary-01
          px-[50px] py-[50px]
        "
        onClick={(e) => e.stopPropagation()}
      >
        {/* 닫기 */}
        <button
          type="button"
          onClick={handleClose}
          className="
            absolute right-[15px] top-[15px]
            cursor-pointer
          "
          aria-label="닫기"
        >
          <img src={closeIcon} alt="닫기" width={24} height={24} />
        </button>

        <h2 className="mb-[20px] text-title-b-32 text-primary-01">
          판매 요약 카드
        </h2>

        {/* 로딩 상태 */}
        {isLoading ? (
          <div
            role="status"
            className="
              flex h-[520px] w-[410px]
              flex-col items-center justify-center
              gap-[20px]
            "
          >
            <div
              className="
                h-[40px] w-[40px]
                animate-spin rounded-full
                border-[4px]
                border-primary-01
                border-t-transparent
              "
            />

            <p className="text-body-sb-16 text-primary-01">
              판매 카드를 생성하고 있습니다.
            </p>

            <p className="text-body-r-16 text-gray-01">
              AI가 제품 관리 이력을 분석하고 있습니다.
            </p>
          </div>
        ) : error ? (
          /* 오류 상태 */
          <div
            className="
              flex h-[520px] w-[410px]
              flex-col items-center justify-center
              gap-[20px]
            "
          >
            <p
              role="alert"
              className="
                text-center
                text-body-m-16
                text-gray-01
              "
            >
              {error}
            </p>

            <CommonButton onClick={onRetry}>다시 시도하기</CommonButton>
          </div>
        ) : data ? (
          /* 판매 카드 생성 완료 */
          <>
            {/* 회전 카드 */}
            <div
              className="cursor-pointer"
              style={{ perspective: "1000px" }}
              onClick={() => setFlipped((prev) => !prev)}
            >
              <div
                className="
                  relative h-[520px] w-[410px]
                  transition-transform duration-700
                "
                style={{
                  transformStyle: "preserve-3d",
                  transform: flipped ? "rotateY(180deg)" : "rotateY(0deg)",
                }}
              >
                {/* 앞면 */}
                <div
                  className="absolute inset-0"
                  style={{
                    backfaceVisibility: "hidden",
                  }}
                >
                  <SaleSummaryCard data={data} side="front" />
                </div>

                {/* 뒷면 */}
                <div
                  className="absolute inset-0"
                  style={{
                    backfaceVisibility: "hidden",
                    transform: "rotateY(180deg)",
                  }}
                >
                  <SaleSummaryCard data={data} side="back" />
                </div>
              </div>
            </div>

            {/* 이미지 저장 */}
            <div className="mt-[15px] w-full">
              <CommonButton className="w-full h-[48px]!" onClick={handleSave}>
                <img src={saveIcon} alt="저장" width={24} height={24} />

                {isSaving ? "저장 중..." : "이미지 저장하기"}
              </CommonButton>
            </div>

            {/* 이미지 저장 전용 영역 */}
            <div
              aria-hidden="true"
              className="
                pointer-events-none
                fixed left-[-10000px] top-0
              "
            >
              <div
                ref={exportRef}
                className="
                  flex w-max gap-[20px]
                  bg-white p-[20px]
                "
              >
                <div className="h-[520px] w-[410px] shrink-0">
                  <SaleSummaryCard data={data} side="front" />
                </div>

                <div className="h-[520px] w-[410px] shrink-0">
                  <SaleSummaryCard data={data} side="back" />
                </div>
              </div>
            </div>
          </>
        ) : null}
      </div>
    </div>
  );
}
