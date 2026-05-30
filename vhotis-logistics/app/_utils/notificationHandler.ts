import * as Notifications from "expo-notifications";

export type RiderNotificationHandlers = {
  onNewOrderReceived: () => Promise<void>;
  onNewOrderTapped: (orderId?: string) => Promise<void>;
};

const processedResponseKeys = new Set<string>();
const processedForegroundOrderIds = new Set<string>();

const getResponseDedupeKey = (
  response: Notifications.NotificationResponse
): string => {
  const { actionIdentifier, notification } = response;
  const requestId = notification.request.identifier;
  return `${requestId}:${actionIdentifier}`;
};

const markResponseProcessed = (
  response: Notifications.NotificationResponse
): boolean => {
  const key = getResponseDedupeKey(response);
  if (processedResponseKeys.has(key)) {
    return false;
  }
  processedResponseKeys.add(key);
  return true;
};

const getOrderIdFromData = (
  data: Record<string, unknown>
): string | undefined => {
  const orderIdRaw = data.order_id ?? data.orderId;
  if (orderIdRaw == null || orderIdRaw === "") {
    return undefined;
  }
  return String(orderIdRaw);
};

const isNewOrderNotification = (data: Record<string, unknown>): boolean =>
  data.type === "new_order";

export const configureNotificationCategories = async () => {
  await Notifications.setNotificationCategoryAsync("RIDER_ORDER_NOTIFICATION", [
    {
      identifier: "VIEW_DELIVERY",
      buttonTitle: "View delivery",
      options: {
        isDestructive: false,
        isAuthenticationRequired: false,
      },
    },
  ]);
};

const clearStoredNotificationResponse = async () => {
  try {
    await Notifications.clearLastNotificationResponseAsync();
  } catch (error) {
    console.log("Failed to clear last notification response:", error);
  }
};

export const handleNotificationResponse = async (
  response: Notifications.NotificationResponse,
  getHandlers?: () => RiderNotificationHandlers | undefined
) => {
  if (!markResponseProcessed(response)) {
    return;
  }

  const handlers = getHandlers?.();
  const { actionIdentifier, notification } = response;
  const data = notification.request.content.data as Record<string, unknown>;
  const notificationId = notification.request.identifier;
  const orderId = getOrderIdFromData(data);

  if (!isNewOrderNotification(data)) {
    return;
  }

  try {
    const shouldOpenDelivery =
      actionIdentifier === Notifications.DEFAULT_ACTION_IDENTIFIER ||
      actionIdentifier === "VIEW_DELIVERY";

    if (shouldOpenDelivery && handlers?.onNewOrderTapped) {
      await handlers.onNewOrderTapped(orderId);
      await Notifications.dismissNotificationAsync(notificationId);
    }
  } finally {
    await clearStoredNotificationResponse();
  }
};

const handleForegroundNotification = (
  notification: Notifications.Notification,
  getHandlers?: () => RiderNotificationHandlers | undefined
) => {
  const data = notification.request.content.data as Record<string, unknown>;
  if (!isNewOrderNotification(data)) {
    return;
  }

  const orderId = getOrderIdFromData(data);
  const dedupeKey = orderId ?? notification.request.identifier;
  if (processedForegroundOrderIds.has(dedupeKey)) {
    return;
  }
  processedForegroundOrderIds.add(dedupeKey);

  const handlers = getHandlers?.();
  if (handlers?.onNewOrderReceived) {
    void handlers.onNewOrderReceived();
  }
};

export const setupNotificationListeners = (
  getHandlers?: () => RiderNotificationHandlers | undefined
) => {
  const processResponse = (response: Notifications.NotificationResponse) => {
    void handleNotificationResponse(response, getHandlers);
  };

  Notifications.getLastNotificationResponseAsync()
    .then((lastResponse) => {
      if (lastResponse) {
        processResponse(lastResponse);
      }
    })
    .catch((error) => {
      console.log("Failed to process last notification response:", error);
    });

  const responseListener =
    Notifications.addNotificationResponseReceivedListener(processResponse);

  const notificationListener = Notifications.addNotificationReceivedListener(
    (notification) => {
      handleForegroundNotification(notification, getHandlers);
    }
  );

  return () => {
    responseListener.remove();
    notificationListener.remove();
  };
};
