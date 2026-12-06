import type { RecallDetailResponse, RecallInfo } from "../types/recall";

// 문자열을 줄바꿈 기준으로 배열 변환
const toDescriptionList = (value: string): string[] => {
  return value
    .split(/\r?\n/)
    .map((item) => item.trim())
    .filter(Boolean);
};

// 리콜 상세 API 응답을 UI 데이터로 변환
export const mapRecallDetailToInfo = (
  response: RecallDetailResponse,
): RecallInfo => {
  return {
    recallId: response.recallId,
    productId: response.productId,

    productName: response.productNickname,
    productDescription: response.modelName,
    productImageUrl: response.productImageUrl ?? null,

    images: response.recallImages
      .map((image) => image.imageUrl)
      .filter((image) => image.trim() !== ""),

    riskDescription: toDescriptionList(response.hazardInfo),

    actionDescription: toDescriptionList(response.actionGuide),

    detailUrl: response.recallDetailUrl,

    isFamilyRecall: !response.owner.isMe,
    userName: response.owner.name,
    userNickname: response.owner.nickname,
    ownerUserId: response.owner.userId,
  };
};
