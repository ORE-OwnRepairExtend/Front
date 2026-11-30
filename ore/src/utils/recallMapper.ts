import type { RecallDetailResponse, RecallInfo } from "../types/recall";

// 문자열을 줄바꿈 기준으로 배열로 변환
const toDescriptionList = (value: string): string[] => {
  return value
    .split(/\r?\n/)
    .map((item) => item.trim())
    .filter(Boolean);
};

// 리콜 상세 API 응답을 화면 데이터로 변환
export const mapRecallDetailToInfo = (
  response: RecallDetailResponse,
): RecallInfo => {
  return {
    recallId: response.recallId,
    productId: response.productId,

    // 대상 제품
    productName: response.productNickname,
    productDescription: response.modelName,
    productImageUrl: response.productImageUrl ?? null,
    // 리콜 정보
    title: "리콜 안내",
    images: response.recallImages
      .map((image) => image.imageUrl)
      .filter((image) => image.trim() !== ""),

    riskDescription: toDescriptionList(response.hazardInfo),
    actionDescription: toDescriptionList(response.actionGuide),

    // 상세 정보
    detailUrl: response.recallDetailUrl,

    // 제품 소유자 정보
    isFamilyRecall: !response.owner.isMe,
    userName: response.owner.name,
    userNickname: response.owner.nickname,
  };
};
