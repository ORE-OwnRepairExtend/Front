export type SaleCardWarrantyStatus = "ACTIVE" | "EXPIRED" | "UNKNOWN";

export type SaleCardData = {
  productName: string;
  category: string;
  sellerName: string;

  score: number;

  purchaseDate: string | null;
  usageDays: number | null;

  warrantyEndDate: string | null;
  warrantyStatus: SaleCardWarrantyStatus;

  repairCount: number;
  hasRecall: boolean;
  hasOwnershipTransfer: boolean;

  analysis: string;
  generatedAt: string;
};
