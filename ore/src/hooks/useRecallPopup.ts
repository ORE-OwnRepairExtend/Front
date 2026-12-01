import { useEffect, useRef, useState } from "react";
import { getUnreadRecallNotifications, getRecallDetail } from "../api/recall";
import { readNotification } from "../api/notification";

import type { RecallInfo, RecallNotification } from "../types/recall";

import { mapRecallDetailToInfo } from "../utils/recallMapper";

export function useRecallPopup() {
  const [notifications, setNotifications] = useState<RecallNotification[]>([]);

  const [currentIndex, setCurrentIndex] = useState(0);

  const [currentRecall, setCurrentRecall] = useState<RecallInfo | null>(null);

  const [isOpen, setIsOpen] = useState(false);
  const [isHiding, setIsHiding] = useState(false);

  const isHidingRef = useRef(false);

  const currentNotification = notifications[currentIndex] ?? null;

  // 1. 메인페이지 진입 시 읽지 않은 리콜 알림 조회
  useEffect(() => {
    let cancelled = false;

    const fetchNotifications = async () => {
      try {
        const data = await getUnreadRecallNotifications();

        if (cancelled) return;

        setNotifications(data);
        setCurrentIndex(0);
      } catch (error) {
        if (!cancelled) {
          console.error("리콜 알림 목록 조회 실패:", error);
        }
      }
    };

    void fetchNotifications();

    return () => {
      cancelled = true;
    };
  }, []);

  // 2. 현재 리콜 알림의 상세 정보 조회
  useEffect(() => {
    let cancelled = false;

    setIsOpen(false);
    setCurrentRecall(null);

    if (!currentNotification) return;

    const fetchRecallDetail = async () => {
      try {
        const response = await getRecallDetail(
          currentNotification.productId,
          currentNotification.recallId,
        );

        if (cancelled) return;

        const recall = mapRecallDetailToInfo(response);

        setCurrentRecall(recall);
        setIsOpen(true);
      } catch (error) {
        if (cancelled) return;

        console.error("리콜 상세 정보 조회 실패:", error);

        // 조회에 실패한 리콜은 이번 진입에서 건너뜀
        // 읽음 처리하지 않으므로 다음 진입 시 재조회 가능
        setCurrentIndex((prev) => prev + 1);
      }
    };

    void fetchRecallDetail();

    return () => {
      cancelled = true;
    };
  }, [currentNotification]);

  // 3. 다음 리콜 표시
  const showNextRecall = () => {
    setIsOpen(false);
    setCurrentRecall(null);
    setCurrentIndex((prev) => prev + 1);
  };

  // 4. X 버튼: 읽음 처리 없이 닫기
  const closeRecall = () => {
    if (isHidingRef.current) return;

    showNextRecall();
  };

  // 5. 다시 보지 않기: 서버 알림 읽음 처리
  const hideRecall = async () => {
    if (!currentNotification || !currentRecall || isHidingRef.current) {
      return;
    }

    isHidingRef.current = true;
    setIsHiding(true);

    try {
      await readNotification(currentNotification.notificationId);

      window.dispatchEvent(new Event("ore:notifications-changed"));

      showNextRecall();
    } catch (error) {
      console.error("리콜 알림 읽음 처리 실패:", error);

      alert("리콜 알림 처리에 실패했습니다. 다시 시도해 주세요.");
    } finally {
      isHidingRef.current = false;
      setIsHiding(false);
    }
  };

  return {
    currentRecall,
    isOpen,
    isHiding,
    closeRecall,
    hideRecall,
  };
}
