import React, { useEffect, useRef } from "react";
import { AppState, type AppStateStatus } from "react-native";
import {
  configureNotificationCategories,
  setupNotificationListeners,
  type RiderNotificationHandlers,
} from "@/app/_utils/notificationHandler";
import { useOrders } from "@/app/hook/useOrders";

const NotificationSetup = () => {
  const { onNewOrderReceived, onNewOrderTapped, refreshOrders } = useOrders();

  const handlersRef = useRef<RiderNotificationHandlers>({
    onNewOrderReceived,
    onNewOrderTapped,
  });
  handlersRef.current = {
    onNewOrderReceived,
    onNewOrderTapped,
  };

  useEffect(() => {
    void configureNotificationCategories();

    const cleanup = setupNotificationListeners(() => handlersRef.current);

    const handleAppStateChange = (nextState: AppStateStatus) => {
      if (nextState === "active") {
        void refreshOrders();
      }
    };

    const appStateSubscription = AppState.addEventListener(
      "change",
      handleAppStateChange
    );

    return () => {
      cleanup();
      appStateSubscription.remove();
    };
  }, [refreshOrders]);

  return null;
};

export default NotificationSetup;
