import type {
  RecallDetailResponse,
  RecallInfo,
  RecallNotification,
  RecallNotificationResponse,
} from "../types/recall";
import { mockRecalls } from "../mocks/recallMock";
import { api } from "./api";

// 기존 Mock 리콜 목록 조회
// TODO: 알림 페이지 API 연동 완료 후 제거
export const getRecalls = async (): Promise<RecallInfo[]> => {
  return mockRecalls;
};

// 읽지 않은 리콜 알림 목록 조회
export const getUnreadRecallNotifications = async (): Promise<
  RecallNotification[]
> => {
  const response =
    await api.get<RecallNotificationResponse[]>("/notifications");

  return response.data
    .filter(
      (notification) =>
        notification.notificationType === "RECALL" &&
        notification.referenceType === "RECALL" &&
        !notification.isRead,
    )
    .flatMap((notification) => {
      if (!notification.productId || !notification.referenceId) {
        return [];
      }

      return [
        {
          notificationId: notification.notificationId,
          productId: notification.productId,
          recallId: notification.referenceId,
        },
      ];
    });
};

// 리콜 상세 조회
export const getRecallDetail = async (
  productId: string,
  recallId: string,
): Promise<RecallDetailResponse> => {
  const response = await api.get<RecallDetailResponse>(
    `/products/${productId}/recalls/${recallId}`,
  );

  return response.data;
};
