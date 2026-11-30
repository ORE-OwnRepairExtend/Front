export type RecallInfo = {
  recallId: string;
  productId: string;

  // 대상 제품
  productName: string;
  productDescription: string;
  productImageUrl: string | null;

  // 리콜 정보
  title: string;
  images: string[];
  riskDescription: string[];
  actionDescription: string[];

  // 상세 정보
  detailUrl: string;

  // 가족 제품 리콜 여부
  isFamilyRecall?: boolean;

  // 제품 소유자 정보
  userName?: string;
  userNickname?: string;

  // 알림 생성 날짜
  createdAt?: string;
};

// 리콜 대상 제품의 소유자 정보
export type RecallOwner = {
  userId: string;
  name: string;
  nickname: string;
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

  // TODO: 백엔드 응답 필드 추가 확인
  productImageUrl?: string | null;

  owner: RecallOwner;

  hazardInfo: string;
  actionGuide: string;

  recallImages: RecallImage[];
  recallDetailUrl: string;
};

// 리콜 알림 목록 조회에 필요한 응답 정보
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

// 상세 조회에 필요한 리콜 알림 식별 정보
export type RecallNotification = {
  notificationId: string;
  productId: string;
  recallId: string;
};
