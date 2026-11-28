import { api } from "./api";

export type OwnershipTransferDecision = "ACCEPTED" | "REJECTED";
export type OwnershipTransferStatus = "PENDING" | OwnershipTransferDecision;

export type OwnershipTransferNotice = {
  id: string;
  transferId: string;
  status: OwnershipTransferStatus | null;
  productName: string;
  message: string;
};

export async function requestOwnershipTransfer(productId: string, recipientEmail: string) {
  const { data } = await api.post<{ status: "PENDING" }>(
    `/products/${encodeURIComponent(productId)}/ownership-transfers`,
    { recipientEmail: recipientEmail.trim() },
  );
  return data;
}

type DecisionRequest =
  | { status: "ACCEPTED"; privacyAgreed: true }
  | { status: "REJECTED" };

export async function respondToOwnershipTransfer(transferId: string, request: DecisionRequest) {
  const { data } = await api.patch<{ status: OwnershipTransferDecision }>(
    `/ownership-transfers/${encodeURIComponent(transferId)}`,
    request,
  );
  return data;
}
