import { useState } from "react";
import type { ReactNode } from "react";

import type { ProductStatus } from "../../types/product";
import CommonButton from "../common/CommonButton";
import ProductDetailCard from "./ProductDetailCard";
import ProductDetailInfo from "./ProductDetailInfo";
import type { MaintenanceHistoryItem } from "../../utils/maintenanceDate";
import SaleCardModal from "./SaleCardModal";
import Modal from "../common/Modal";
import OwnershipTransferModal from "../transfer/OwnershipTransferModal";
import { requestOwnershipTransfer } from "../../api/ownershipTransfer";
import axios from "axios";
import { createSaleCard } from "../../api/sale";
import type { SaleCardData } from "../../types/sale";

type MaintenanceCategory = {
  id: string;
  label: string;
  replacementCycleMonths: number;
  replacementHistories: MaintenanceHistoryItem[];
};

type RepairInfoItem = {
  repairId: string;
  repairName: string;
  repairDate: string;
  price: string;
};

type ProductDetailContentProps = {
  productId: string;

  imageSrc: string | null;
  nickname: string;
  productName: string;
  category: string;
  purchaseDate: string | null;
  status: ProductStatus;
  isFavorite: boolean;

  readOnly?: boolean;

  manualContent?: string | null;
  manualPdfUrl?: string | null;
  warrantyMonths?: number | null;
  warrantyEndDate?: string;
  remainingDays?: number;

  maintenanceCategories: MaintenanceCategory[];

  notificationInfo?: ReactNode;

  repairHistories: RepairInfoItem[];

  officialUrl?: string;
  customerCenter?: string;

  repairListPath?: string;

  getRepairDetailPath?: (repairId: string) => string;

  repairNavigationState?: unknown;

  onEditClick?: () => void;
  onDeleteClick?: () => void;
  onFavoriteClick?: () => void;
};

export default function ProductDetailContent({
  productId,
  imageSrc,
  nickname,
  productName,
  category,
  purchaseDate,
  status,
  isFavorite,

  readOnly = false,

  manualContent,
  manualPdfUrl,
  warrantyMonths,
  warrantyEndDate,
  remainingDays,

  maintenanceCategories,
  notificationInfo,
  repairHistories,
  officialUrl,
  customerCenter,

  repairListPath,
  getRepairDetailPath,
  repairNavigationState,

  onEditClick,
  onDeleteClick,
  onFavoriteClick,
}: ProductDetailContentProps) {
  const [isSaleCardOpen, setIsSaleCardOpen] = useState(false);
  const [transferProductId, setTransferProductId] = useState<string | null>(
    null,
  );
  const [transferNotice, setTransferNotice] = useState<{
    productId: string;
    message: string;
  } | null>(null);

  const [saleCardData, setSaleCardData] = useState<SaleCardData | null>(null);

  const [isSaleCardLoading, setIsSaleCardLoading] = useState(false);

  const [saleCardError, setSaleCardError] = useState<string | null>(null);

  const [isMaintenanceEditing, setIsMaintenanceEditing] = useState(false);

  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);

  const showWarrantyInfo =
    purchaseDate !== null &&
    warrantyMonths !== null &&
    warrantyMonths !== undefined &&
    warrantyEndDate !== undefined &&
    remainingDays !== undefined;

  const handleSaleCardClick = async () => {
    // 가족 제품 및 중복 요청 방지
    if (readOnly || isSaleCardLoading) return;

    // 모달 열기 및 기존 상태 초기화
    setIsSaleCardOpen(true);
    setIsSaleCardLoading(true);
    setSaleCardData(null);
    setSaleCardError(null);

    try {
      const data = await createSaleCard(productId);

      setSaleCardData(data);
    } catch (error) {
      console.error("판매 카드 생성 실패:", error);

      if (axios.isAxiosError(error)) {
        const status = error.response?.status;

        switch (status) {
          case 401:
            setSaleCardError("인증 정보가 유효하지 않습니다.");
            break;

          case 403:
            setSaleCardError("제품 소유자만 판매 카드를 생성할 수 있습니다.");
            break;

          case 500:
            setSaleCardError("판매 카드 생성 중 오류가 발생했습니다.");
            break;

          default:
            setSaleCardError(
              "판매 카드를 생성하지 못했습니다. 다시 시도해 주세요.",
            );
        }
      } else {
        setSaleCardError("판매 카드 생성 중 오류가 발생했습니다.");
      }
    } finally {
      setIsSaleCardLoading(false);
    }
  };

  return (
    <div
      className="
        flex w-full
        flex-shrink-0
        flex-col items-center
        gap-[20px]
        px-[10px]
      "
    >
      <ProductDetailCard
        imageSrc={imageSrc}
        nickname={nickname}
        productName={productName}
        category={category}
        purchaseDate={purchaseDate}
        status={status}
        isFavorite={isFavorite}
        showFavorite={!readOnly}
        showSaleActions={!readOnly}
        onFavoriteClick={readOnly ? undefined : onFavoriteClick}
        onSaleCardClick={handleSaleCardClick}
        onTransferClick={
          !readOnly ? () => setTransferProductId(productId) : undefined
        }
      />

      {transferNotice?.productId === productId && (
        <p role="status" className="text-body-m-16 text-primary-01">
          {transferNotice.message}
        </p>
      )}

      <ProductDetailInfo
        productId={productId}
        manualContent={manualContent}
        manualPdfUrl={manualPdfUrl}
        purchaseDate={purchaseDate}
        status={status}
        showWarrantyInfo={showWarrantyInfo}
        warrantyMonths={warrantyMonths}
        warrantyEndDate={warrantyEndDate}
        remainingDays={remainingDays}
        maintenanceCategories={maintenanceCategories}
        notificationInfo={notificationInfo}
        repairinfos={repairHistories}
        officialUrl={officialUrl}
        customerCenter={customerCenter}
        onMaintenanceEditingChange={setIsMaintenanceEditing}
        repairListPath={repairListPath}
        getRepairDetailPath={getRepairDetailPath}
        repairNavigationState={repairNavigationState}
      />

      {/* 본인 제품일 때만 수정 / 삭제 */}
      {!readOnly && !isMaintenanceEditing && (
        <div
          className="
              flex w-full
              items-center
              justify-end
              gap-[10px]
              px-[10px]
              pb-[15px]
            "
        >
          <CommonButton variant="secondary" onClick={onEditClick}>
            수정
          </CommonButton>

          <CommonButton onClick={() => setIsDeleteModalOpen(true)}>
            삭제
          </CommonButton>
        </div>
      )}

      {!readOnly && (
        <Modal
          open={isDeleteModalOpen}
          title="해당 제품을 삭제하시겠습니까?"
          onClose={() => setIsDeleteModalOpen(false)}
          onCancel={() => setIsDeleteModalOpen(false)}
          onConfirm={() => {
            setIsDeleteModalOpen(false);
            onDeleteClick?.();
          }}
          cancelText="취소"
          confirmText="삭제"
        />
      )}

      {!readOnly && transferProductId === productId && (
        <OwnershipTransferModal
          mode="request"
          onClose={() => setTransferProductId(null)}
          onRequest={async (email) => {
            await requestOwnershipTransfer(productId, email);
            setTransferNotice({
              productId,
              message: "소유권 이전을 요청했습니다.",
            });
            setTransferProductId(null);
          }}
        />
      )}

      {!readOnly && (
        <SaleCardModal
          open={isSaleCardOpen}
          onClose={() => setIsSaleCardOpen(false)}
          data={saleCardData}
          isLoading={isSaleCardLoading}
          error={saleCardError}
          onRetry={handleSaleCardClick}
        />
      )}
    </div>
  );
}
