import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";

import MainLayout from "../../layout/MainLayout";
import NotificationCard from "../../components/common/NotificationCard";
import Header from "../../components/header/Header";
import CommonButton from "../../components/common/CommonButton";
import Modal from "../../components/common/Modal";
import FamilyAcceptModal from "../../components/my/FamilyAcceptModal";
import OwnershipTransferModal from "../../components/transfer/OwnershipTransferModal";

import {
  respondToOwnershipTransfer,
  type OwnershipTransferDecision,
  type OwnershipTransferNotice,
  type OwnershipTransferStatus,
} from "../../api/ownershipTransfer";

import { useNotificationStore } from "../../store/notificationStore";
import { api } from "../../api/api";
import { readNotification } from "../../api/notification";
import {
  getFamilyErrorMessage,
  respondFamilyInvitation,
  type FamilyInvitationStatus,
} from "../../api/family";

import RecallModal from "../../components/recall/RecallModal";
import type { RecallInfo } from "../../types/recall";
import { getRecallDetail } from "../../api/recall";
import { mapRecallDetailToInfo } from "../../utils/recallMapper";

import checkedIcon from "../../assets/checked.svg";
import uncheckedIcon from "../../assets/unchecked.svg";

type ApiNotificationStatus = "IMMINENT" | "DANGER" | "EXPIRED";
type ApiInvitationStatus = "PENDING" | FamilyInvitationStatus;

type ApiNotification = {
  notificationId: string;
  productId: string | null;
  productName: string | null;
  productNickname: string | null;
  reminderId: string | null;

  notificationType: string;
  referenceId: string | null;
  referenceType: string | null;

  status: ApiNotificationStatus | null;
  invitationStatus: ApiInvitationStatus | null;
  ownershipTransferStatus?: OwnershipTransferStatus | null;

  message: string;
  isRead: boolean;
  createdAt: string;

  isFamilyRecall?: boolean | null;
  ownerName?: string | null;
};

type Invitation = {
  notificationId: string;
  invitationId: string;
  status: ApiInvitationStatus;
};

type NotificationStatus = "imminent" | "danger" | "expired";

const statusMap: Record<ApiNotificationStatus, NotificationStatus> = {
  IMMINENT: "imminent",
  DANGER: "danger",
  EXPIRED: "expired",
};

// 서버에는 알림 삭제 API가 없어, 이 브라우저에서만 숨김 상태를 저장합니다.
// 계정별로 분리하여 다른 계정의 알림에 영향을 주지 않게 합니다.
function getHiddenNotificationsStorageKey(): string | null {
  try {
    const raw = localStorage.getItem("user");
    if (!raw) return null;

    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== "object" || parsed === null) return null;
    if (!("userId" in parsed)) return null;

    const userId = parsed.userId;
    if (typeof userId !== "string" || !userId.trim()) return null;

    return `ore:hidden-notifications:${userId}`;
  } catch {
    return null;
  }
}

function readHiddenNotificationIds(storageKey: string | null): string[] {
  if (!storageKey) return [];

  try {
    const raw = localStorage.getItem(storageKey);
    if (!raw) return [];

    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((value): value is string => typeof value === "string")
      : [];
  } catch {
    return [];
  }
}

export default function NotificationPage() {
  const navigate = useNavigate();

  const { notifications, setNotifications, markAsRead, deleteNotifications } =
    useNotificationStore();

  const [invitations, setInvitations] = useState<Record<string, Invitation>>(
    {},
  );

  // 선택된 리콜 알림 및 상세 정보
  const [selectedRecall, setSelectedRecall] = useState<{
    notificationId: string;
    recall: RecallInfo;
  } | null>(null);

  // 리콜 상세 조회 및 읽음 처리 상태
  const [isRecallHiding, setIsRecallHiding] = useState(false);

  // 중복 API 요청 방지
  const recallLoadingRef = useRef(false);
  const recallHidingRef = useRef(false);

  // 상세 조회 응답 순서 관리
  const recallRequestSequenceRef = useRef(0);

  const [selectedInvitation, setSelectedInvitation] =
    useState<Invitation | null>(null);

  const [isSelectMode, setIsSelectMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  const [pendingInvitationId, setPendingInvitationId] = useState<string | null>(
    null,
  );

  const [errorMessage, setErrorMessage] = useState("");
  const [notice, setNotice] = useState("");

  const respondingRef = useRef(false);
  const requestSequenceRef = useRef(0);
  const storageKeyRef = useRef(getHiddenNotificationsStorageKey());
  const hiddenIdsRef = useRef(
    new Set(readHiddenNotificationIds(storageKeyRef.current)),
  );

  const [transferDialog, setTransferDialog] = useState<{
    id: string;
    mode: "review" | "reject";
    returnToReview?: boolean;
  } | null>(null);

  const [transfersById, setTransfersById] = useState<
    Record<string, OwnershipTransferNotice>
  >({});
  const transferResponseRef = useRef(false);
  const selectedTransfer = transferDialog
    ? transfersById[transferDialog.id]
    : undefined;

  const visibleNotifications = notifications
    .filter((item) => {
      const invitation = invitations[item.id];
      return (
        invitation?.status !== "REJECTED" && !hiddenIdsRef.current.has(item.id)
      );
    })
    .sort((a, b) => b.date.localeCompare(a.date));

  const selectedVisibleIds = visibleNotifications
    .filter((item) => selectedIds.includes(item.id))
    .map((item) => item.id);

  // 알림 조회 시 서버의 invitationStatus를 함께 사용합니다.
  const fetchNotifications = useCallback(async () => {
    const requestSequence = ++requestSequenceRef.current;

    try {
      setIsLoading(true);
      setErrorMessage("");

      const response = await api.get<ApiNotification[]>("/notifications");

      if (requestSequence !== requestSequenceRef.current) return;

      const nextInvitations: Record<string, Invitation> = {};
      const nextTransfers: Record<string, OwnershipTransferNotice> = {};

      const mappedNotifications = response.data
        .filter((item) => !hiddenIdsRef.current.has(item.notificationId))
        .map((item) => {
          const isFamilyInvitation =
            item.notificationType === "FAMILY_INVITATION" &&
            item.referenceType === "FAMILY_INVITATION";

          const isRecall = item.notificationType === "RECALL";

          const isFamilyRecall = isRecall && item.isFamilyRecall === true;

          const message = isRecall
            ? isFamilyRecall
              ? item.ownerName
                ? `${item.ownerName} 님의 제품에 대한 새로운 리콜 안내가 있습니다.`
                : item.message
              : `${item.productNickname}(${item.productName}) 제품에 대한 새로운 리콜 안내가 있습니다.`
            : item.message;

          // 리콜 메시지에서 강조할 문구
          const emphasizedText = isRecall
            ? isFamilyRecall
              ? (item.ownerName ?? undefined)
              : item.productNickname && item.productName
                ? `${item.productNickname}(${item.productName})`
                : (item.productNickname ?? item.productName ?? undefined)
            : undefined;

          const invitationId =
            isFamilyInvitation && typeof item.referenceId === "string"
              ? item.referenceId.trim()
              : "";

          // 가족 초대 알림
          if (invitationId) {
            nextInvitations[item.notificationId] = {
              notificationId: item.notificationId,
              invitationId,
              status: item.invitationStatus ?? "PENDING",
            };
          }

          // 소유권 이전 알림
          if (item.notificationType === "OWNERSHIP_TRANSFER") {
            nextTransfers[item.notificationId] = {
              id: item.notificationId,
              transferId:
                item.referenceType === "OWNERSHIP_TRANSFER"
                  ? (item.referenceId?.trim() ?? "")
                  : "",
              status: item.ownershipTransferStatus ?? null,
              productName: item.productName ?? item.productNickname ?? "제품",
              message: item.message,
            };
          }

          // 서버 알림 데이터를 Store 데이터로 변환
          return {
            id: item.notificationId,

            notificationType: item.notificationType,
            referenceType: item.referenceType,
            referenceId: item.referenceId,

            productId: item.productId ?? "",

            title:
              isFamilyInvitation || isFamilyRecall
                ? "Family"
                : isRecall
                  ? "Recall"
                  : item.productNickname || item.productName || "알림",

            subtitle:
              isFamilyInvitation || isRecall ? "" : (item.productName ?? ""),

            message,
            date: item.createdAt.split("T")[0],
            isRead: item.isRead,

            status: item.status
              ? (statusMap[item.status] ?? "imminent")
              : "imminent",

            isFamilyRecall,
            emphasizedText,
          };
        });

      // 날짜 기준 최신순 정렬
      mappedNotifications.sort((a, b) => b.date.localeCompare(a.date));

      // 서버 알림 목록 저장
      setNotifications(mappedNotifications);
      setInvitations(nextInvitations);
      setTransfersById(nextTransfers);

      setSelectedIds((prev) =>
        prev.filter((id) => mappedNotifications.some((item) => item.id === id)),
      );
    } catch (error) {
      if (requestSequence !== requestSequenceRef.current) return;

      setErrorMessage(
        getFamilyErrorMessage(error, "알림 목록을 불러오지 못했습니다."),
      );
    } finally {
      if (requestSequence === requestSequenceRef.current) {
        setIsLoading(false);
      }
    }
  }, [setNotifications]);

  useEffect(() => {
    void fetchNotifications();

    return () => {
      requestSequenceRef.current += 1;
      recallRequestSequenceRef.current += 1;
    };
  }, [fetchNotifications]);

  const handleRead = async (id: string) => {
    const notification = notifications.find((item) => item.id === id);

    if (
      notification?.isRead ||
      notification?.notificationType === "OWNERSHIP_TRANSFER" ||
      notification?.notificationType === "RECALL"
    ) {
      return;
    }

    try {
      await readNotification(id);
      markAsRead(id);
    } catch (error) {
      setErrorMessage(
        getFamilyErrorMessage(error, "알림 읽음 처리에 실패했습니다."),
      );
    }
  };

  // 리콜 알림 클릭: 상세 정보만 조회
  const handleRecallClick = async (
    notificationId: string,
    productId: string,
    recallId: string,
  ) => {
    if (recallLoadingRef.current || recallHidingRef.current) {
      return;
    }

    if (!productId || !recallId) {
      setErrorMessage("리콜 상세 조회에 필요한 정보가 없습니다.");
      return;
    }

    const requestSequence = ++recallRequestSequenceRef.current;

    try {
      recallLoadingRef.current = true;
      setErrorMessage("");
      setNotice("");

      const response = await getRecallDetail(productId, recallId);

      if (requestSequence !== recallRequestSequenceRef.current) {
        return;
      }

      const recall = mapRecallDetailToInfo(response);

      setSelectedRecall({
        notificationId,
        recall,
      });
    } catch (error) {
      if (requestSequence !== recallRequestSequenceRef.current) {
        return;
      }

      setErrorMessage(
        getFamilyErrorMessage(error, "리콜 상세 정보를 불러오지 못했습니다."),
      );
    } finally {
      if (requestSequence === recallRequestSequenceRef.current) {
        recallLoadingRef.current = false;
      }
    }
  };

  // X 버튼: 읽음 처리 없이 모달 닫기
  const handleCloseRecall = () => {
    if (recallHidingRef.current) return;

    setSelectedRecall(null);
  };

  // 다시 보지 않기: 알림 읽음 처리
  const handleHideRecall = async () => {
    if (!selectedRecall || recallHidingRef.current) {
      return;
    }

    const notificationId = selectedRecall.notificationId;

    const notification = notifications.find(
      (item) => item.id === notificationId,
    );

    // 이미 읽은 알림이면 추가 API 요청 없이 닫기
    if (notification?.isRead) {
      setSelectedRecall(null);
      return;
    }

    try {
      recallHidingRef.current = true;
      setIsRecallHiding(true);
      setErrorMessage("");

      await readNotification(notificationId);

      // Store의 읽음 상태 변경
      markAsRead(notificationId);

      // 모달 닫기
      setSelectedRecall(null);

      // 헤더 등 다른 영역의 알림 상태 갱신
      window.dispatchEvent(new Event("ore:notifications-changed"));
    } catch (error) {
      const message = getFamilyErrorMessage(
        error,
        "리콜 알림 읽음 처리에 실패했습니다.",
      );

      alert(message);
    } finally {
      recallHidingRef.current = false;
      setIsRecallHiding(false);
    }
  };

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((value) => value !== id) : [...prev, id],
    );
  };

  const handleSelectAll = () => {
    const isAllSelected =
      visibleNotifications.length > 0 &&
      visibleNotifications.every((item) => selectedIds.includes(item.id));

    setSelectedIds(
      isAllSelected ? [] : visibleNotifications.map((item) => item.id),
    );
  };

  // 서버 영구 삭제가 아닌, 이 브라우저에서 알림을 숨기는 방식입니다.
  const handleDelete = () => {
    if (selectedVisibleIds.length === 0) return;

    const storageKey = storageKeyRef.current;
    if (!storageKey) {
      setIsModalOpen(false);
      setErrorMessage("사용자 정보를 확인할 수 없어 알림을 숨기지 못했습니다.");
      return;
    }

    const nextHiddenIds = new Set(hiddenIdsRef.current);
    selectedVisibleIds.forEach((id) => nextHiddenIds.add(id));

    try {
      localStorage.setItem(storageKey, JSON.stringify([...nextHiddenIds]));
    } catch {
      setIsModalOpen(false);
      setErrorMessage("브라우저에 삭제 내역을 저장하지 못했습니다.");
      return;
    }

    hiddenIdsRef.current = nextHiddenIds;
    deleteNotifications(selectedVisibleIds);
    setSelectedIds([]);
    setIsSelectMode(false);
    setIsModalOpen(false);
    setNotice("선택한 알림을 삭제했습니다.");
  };

  const handleAllRead = async () => {
    try {
      setErrorMessage("");

      const { data } = await api.get<ApiNotification[]>("/notifications");

      const unread = data.filter((item) => {
        const isPendingFamilyInvitation =
          item.notificationType === "FAMILY_INVITATION" &&
          (item.invitationStatus ?? "PENDING") === "PENDING";

        return (
          !item.isRead &&
          item.notificationType !== "OWNERSHIP_TRANSFER" &&
          item.notificationType !== "RECALL" &&
          !isPendingFamilyInvitation
        );
      });

      let failed = false;

      for (const item of unread) {
        try {
          await readNotification(item.notificationId);
          markAsRead(item.notificationId);
        } catch {
          failed = true;
        }
      }

      window.dispatchEvent(new Event("ore:notifications-changed"));

      if (failed) {
        setErrorMessage("일부 알림을 읽음 처리하지 못했습니다.");
        return;
      }

      setNotice("일반 알림을 읽음 처리했습니다.");
    } catch (error) {
      setErrorMessage(
        getFamilyErrorMessage(error, "알림 전체 읽음 처리에 실패했습니다."),
      );
    }
  };

  const handleRespondInvitation = async (
    invitation: Invitation,
    status: FamilyInvitationStatus,
    nickname?: string,
  ) => {
    if (respondingRef.current) {
      throw new Error("가족 요청을 처리 중입니다.");
    }

    if (!invitation.invitationId) {
      throw new Error("초대 ID가 없어 가족 요청을 처리할 수 없습니다.");
    }

    try {
      respondingRef.current = true;
      setPendingInvitationId(invitation.invitationId);
      setErrorMessage("");
      setNotice("");

      await respondFamilyInvitation(invitation.invitationId, status, nickname);

      markAsRead(invitation.notificationId);

      // 요청 성공 즉시 버튼을 숨기고, 이후 서버 상태로 재동기화합니다.
      setInvitations((prev) => ({
        ...prev,
        [invitation.notificationId]: { ...invitation, status },
      }));

      setSelectedIds((prev) =>
        prev.filter((id) => id !== invitation.notificationId),
      );

      setNotice(
        status === "ACCEPTED"
          ? "가족 요청을 수락했습니다."
          : "가족 요청을 거절했습니다.",
      );

      await fetchNotifications();
    } finally {
      respondingRef.current = false;
      setPendingInvitationId(null);
    }
  };

  const openTransfer = (id: string, mode: "review" | "reject") => {
    const transfer = transfersById[id];
    if (transferResponseRef.current || transfer?.status !== "PENDING") return;
    if (!transfer.transferId) {
      setErrorMessage("요청 ID가 없어 소유권 이전을 처리할 수 없습니다.");
      return;
    }
    setErrorMessage("");
    setNotice("");
    setTransferDialog({ id, mode });
  };

  const handleTransferDecision = async (
    transfer: OwnershipTransferNotice,
    decision: OwnershipTransferDecision,
  ) => {
    if (transferResponseRef.current || transfer.status !== "PENDING") return;

    try {
      transferResponseRef.current = true;
      const { status } = await respondToOwnershipTransfer(
        transfer.transferId,
        decision === "ACCEPTED"
          ? { status: "ACCEPTED", privacyAgreed: true }
          : { status: "REJECTED" },
      );
      setTransfersById((previous) => ({
        ...previous,
        [transfer.id]: { ...transfer, status },
      }));
      markAsRead(transfer.id);
      setTransferDialog(null);
      setNotice(
        status === "ACCEPTED"
          ? "소유권 이전 요청을 수락했습니다."
          : "소유권 이전 요청을 거절했습니다.",
      );
      window.dispatchEvent(new Event("ore:notifications-changed"));
      await fetchNotifications();
    } finally {
      transferResponseRef.current = false;
    }
  };

  const handleReject = async (invitation: Invitation) => {
    try {
      await handleRespondInvitation(invitation, "REJECTED");
    } catch (error) {
      setErrorMessage(
        getFamilyErrorMessage(error, "가족 요청 거절에 실패했습니다."),
      );
    }
  };

  return (
    <MainLayout>
      <div className="flex h-full flex-col gap-[20px]">
        <Header title="Alarm" />

        {notice && (
          <p role="status" className="px-[20px] text-body-r-12 text-primary-01">
            {notice}
          </p>
        )}

        {errorMessage && (
          <div className="flex items-center gap-[10px] px-[20px]">
            <p role="alert" className="text-body-r-12 text-red-500">
              {errorMessage}
            </p>

            <button
              type="button"
              disabled={isLoading || pendingInvitationId !== null}
              onClick={() => void fetchNotifications()}
              className="
                shrink-0 cursor-pointer
                text-body-r-12 text-primary-01
                disabled:cursor-not-allowed disabled:opacity-50
              "
            >
              다시 조회
            </button>
          </div>
        )}

        {/* 리스트 */}
        <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
          <div className="flex flex-col gap-[20px] overflow-y-auto px-[20px] no-scrollbar">
            {isLoading ? (
              <p className="py-[20px] text-center text-body-m-14 text-neutral-02">
                알림을 불러오는 중입니다.
              </p>
            ) : visibleNotifications.length === 0 ? (
              <p className="py-[20px] text-center text-body-m-14 text-neutral-02">
                등록된 알림이 없습니다.
              </p>
            ) : (
              visibleNotifications.map((item) => {
                const invitation = invitations[item.id];
                const transfer = transfersById[item.id];
                const processedStatus = invitation?.status;
                const isSelected = selectedIds.includes(item.id);

                return (
                  <div key={item.id} className="flex items-center gap-[10px]">
                    {/* 체크박스 */}
                    {isSelectMode && (
                      <button
                        type="button"
                        onClick={() => toggleSelect(item.id)}
                        aria-label={isSelected ? "알림 선택 해제" : "알림 선택"}
                        aria-pressed={isSelected}
                        className="shrink-0 cursor-pointer"
                      >
                        <img
                          src={isSelected ? checkedIcon : uncheckedIcon}
                          alt=""
                          className="h-[24px] w-[24px]"
                        />
                      </button>
                    )}

                    {/* 카드 */}
                    <div className="min-w-0 flex-1">
                      <NotificationCard
                        title={item.title}
                        subtitle={item.subtitle}
                        message={item.message}
                        date={item.date}
                        isRead={item.isRead}
                        emphasizedText={item.emphasizedText}
                        status={
                          invitation || transfer || item.isFamilyRecall
                            ? "family"
                            : item.notificationType === "RECALL"
                              ? "recall"
                              : item.status
                        }
                        onClick={async () => {
                          if (isSelectMode) {
                            toggleSelect(item.id);
                            return;
                          }

                          if (transfer) {
                            if (transfer.status === "PENDING") {
                              openTransfer(transfer.id, "review");
                            }
                            return;
                          }

                          // 리콜 알림 클릭
                          if (item.notificationType === "RECALL") {
                            if (!item.productId || !item.referenceId) {
                              setErrorMessage(
                                "리콜 상세 조회에 필요한 정보가 없습니다.",
                              );
                              return;
                            }

                            await handleRecallClick(
                              item.id,
                              item.productId,
                              item.referenceId,
                            );

                            return;
                          }

                          // 기존 일반 알림 동작 유지
                          await handleRead(item.id);

                          if (invitation) return;

                          if (item.productId) {
                            navigate(`/products/${item.productId}`);
                          }
                        }}
                      >
                        {invitation &&
                          processedStatus === "PENDING" &&
                          !isSelectMode && (
                            <fieldset
                              disabled={pendingInvitationId !== null}
                              className="
                                flex min-w-0 items-center gap-[10px]
                                border-0 p-0
                                disabled:opacity-50
                              "
                            >
                              <CommonButton
                                onClick={() => {
                                  if (respondingRef.current) return;
                                  setSelectedInvitation(invitation);
                                }}
                                className="!h-[26px] !text-body-sb-12"
                              >
                                수락
                              </CommonButton>

                              <CommonButton
                                variant="secondary"
                                onClick={() => {
                                  void handleReject(invitation);
                                }}
                                className="
                                  !h-[26px] !bg-gray-02
                                  !text-body-sb-12 !text-gray-01
                                "
                              >
                                거절
                              </CommonButton>
                            </fieldset>
                          )}

                        {transfer?.status === "PENDING" && !isSelectMode && (
                          <>
                            <CommonButton
                              onClick={() =>
                                openTransfer(transfer.id, "review")
                              }
                              className="!h-[26px] !text-[12px]"
                            >
                              수락
                            </CommonButton>
                            <CommonButton
                              variant="secondary"
                              onClick={() =>
                                openTransfer(transfer.id, "reject")
                              }
                              className="!h-[26px] !bg-gray-02 !text-[12px] !text-gray-01"
                            >
                              거절
                            </CommonButton>
                          </>
                        )}

                        {transfer &&
                          (transfer.status === "ACCEPTED" ||
                            transfer.status === "REJECTED") && (
                            <span className="text-body-sb-12 text-primary-01">
                              {transfer.status === "ACCEPTED"
                                ? "수락 완료"
                                : "거절 완료"}
                            </span>
                          )}

                        {processedStatus === "ACCEPTED" && (
                          <span className="text-body-sb-12 text-primary-01">
                            수락 완료
                          </span>
                        )}
                      </NotificationCard>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* 버튼 */}
        <div className="flex flex-wrap justify-end gap-[10px] px-[20px] pb-[20px]">
          {!isSelectMode ? (
            <>
              <CommonButton onClick={handleAllRead} variant="secondary">
                전체읽음
              </CommonButton>

              <CommonButton onClick={() => setIsSelectMode(true)}>
                선택
              </CommonButton>
            </>
          ) : (
            <>
              <CommonButton
                variant="secondary"
                onClick={() => {
                  setIsSelectMode(false);
                  setSelectedIds([]);
                }}
              >
                취소
              </CommonButton>

              <CommonButton variant="secondary" onClick={handleSelectAll}>
                {visibleNotifications.length > 0 &&
                visibleNotifications.every((item) =>
                  selectedIds.includes(item.id),
                )
                  ? "전체해제"
                  : "전체선택"}
              </CommonButton>

              <CommonButton
                onClick={() => {
                  if (selectedVisibleIds.length === 0) return;
                  setIsModalOpen(true);
                }}
                className={
                  selectedVisibleIds.length === 0
                    ? "opacity-40 cursor-not-allowed"
                    : ""
                }
              >
                삭제
              </CommonButton>
            </>
          )}
        </div>

        <Modal
          open={isModalOpen}
          title="해당 알림을 삭제하시겠습니까?"
          onClose={() => setIsModalOpen(false)}
          onCancel={() => setIsModalOpen(false)}
          onConfirm={handleDelete}
          cancelText="취소"
          confirmText="삭제"
        />

        {selectedInvitation && (
          <FamilyAcceptModal
            key={selectedInvitation.invitationId}
            onClose={() => setSelectedInvitation(null)}
            onAccept={(nickname) =>
              handleRespondInvitation(selectedInvitation, "ACCEPTED", nickname)
            }
            onReject={() =>
              handleRespondInvitation(selectedInvitation, "REJECTED")
            }
          />
        )}

        {transferDialog && selectedTransfer?.status === "PENDING" && (
          <OwnershipTransferModal
            key={selectedTransfer.id}
            mode={transferDialog.mode}
            transfer={selectedTransfer}
            onClose={() => {
              if (transferResponseRef.current) return;
              setTransferDialog(
                transferDialog.returnToReview
                  ? { id: selectedTransfer.id, mode: "review" }
                  : null,
              );
            }}
            onAccept={() =>
              handleTransferDecision(selectedTransfer, "ACCEPTED")
            }
            onReject={() => {
              if (transferDialog.mode === "review") {
                setTransferDialog({
                  id: selectedTransfer.id,
                  mode: "reject",
                  returnToReview: true,
                });
              } else {
                void handleTransferDecision(selectedTransfer, "REJECTED").catch(
                  (error: unknown) => {
                    setTransferDialog(null);
                    setErrorMessage(
                      getFamilyErrorMessage(
                        error,
                        "소유권 이전 거절에 실패했습니다.",
                      ),
                    );
                  },
                );
              }
            }}
          />
        )}

        {/* 리콜 안내 팝업 */}
        <RecallModal
          open={selectedRecall !== null}
          recall={selectedRecall?.recall ?? null}
          onClose={handleCloseRecall}
          onHide={handleHideRecall}
          isHiding={isRecallHiding}
        />
      </div>
    </MainLayout>
  );
}
