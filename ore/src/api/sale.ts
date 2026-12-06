import { api } from "./api";
import type { SaleCardData } from "../types/sale";

export async function createSaleCard(productId: string): Promise<SaleCardData> {
  const response = await api.post<SaleCardData>(
    `/products/${productId}/sale-card`,
  );

  return response.data;
}
