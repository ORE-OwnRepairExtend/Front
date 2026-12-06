// 리콜 팝업 UI 데이터
export type RecallInfo = {
  recallId: string;
  productId: string;

  // 대상 제품
  productName: string;
  productDescription: string;
  productImageUrl: string | null;

  // 리콜 정보
  images: string[];
  riskDescription: string[];
  actionDescription: string[];
  detailUrl: string;

  // 제품 소유자 정보
  isFamilyRecall: boolean;
  userName: string;
  userNickname: string | null;
  ownerUserId: string;
};

// 리콜 대상 제품의 소유자 정보
export type RecallOwner = {
  userId: string;
  name: string;
  nickname: string | null;
  isMe: boolean;
};

// 리콜 관련 이미지
export type RecallImage = {
  type: string;
  imageUrl: string;
};

// 리콜 상세 조회 API 응답
export type RecallDetailResponse = {
  recallId: string;
  productId: string;
  productNickname: string;
  modelName: string;

  // TODO: 백엔드 응답 추가 확인
  productImageUrl?: string | null;

  owner: RecallOwner;

  hazardInfo: string;
  actionGuide: string;

  recallImages: RecallImage[];
  recallDetailUrl: string;
};

// 알림 목록 조회 응답
export type RecallNotificationResponse = {
  notificationId: string;
  productId: string | null;
  productName: string | null;
  productNickname: string | null;

  notificationType: string;
  referenceType: string | null;
  referenceId: string | null;

  message: string;
  isRead: boolean;
  createdAt: string;
};

// 리콜 알림 식별 정보
export type RecallNotification = {
  notificationId: string;
  productId: string;
  recallId: string;
};
