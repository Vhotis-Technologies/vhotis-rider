import { useCallback } from "react";
import {
  useGetNotificationsQuery,
  useGetChatsQuery,
  useMarkNotificationAsReadMutation,
  useDeleteNotificationMutation,
} from "@/app/store/apis/communicationApi";
import {
  NotificationInterface,
  ChatInterface,
} from "@/app/interfaces/Communications";
import { useAlertContext } from "../context/AlertContext";
import { useSnackbar } from "../context/SnackbarContext";

export const useCommunications = () => {
  // Fetch notifications and chats
  const {
    data: notifications = [],
    isLoading: notificationsLoading,
    error: notificationsError,
    refetch: refetchNotifications,
  } = useGetNotificationsQuery();

  const {
    data: chats = [],
    isLoading: chatsLoading,
    error: chatsError,
    refetch: refetchChats,
  } = useGetChatsQuery();

  // Mutations for notifications
  const [markNotificationAsRead] = useMarkNotificationAsReadMutation();
  const [deleteNotification] = useDeleteNotificationMutation();

  /* import the alert hook */
  const { setAlertConfig, setIsVisible } = useAlertContext();
  const {showSnackbarWithConfig} = useSnackbar();

  // Handle marking notification as read
  const handleMarkAsRead = useCallback(
    async (notificationId: string) => {
      try {
        await markNotificationAsRead({
          notification_id: notificationId,
        }).unwrap();
        refetchNotifications();
      } catch (error) {
        console.error("Failed to mark notification as read:", error);
      }
    },
    [markNotificationAsRead, refetchNotifications]
  );

  // Handle deleting notification
  const handleDeleteNotification = useCallback(
    async (notificationId: string) => {
      try {
        setAlertConfig({
          title: "Delete Notification",
          message: "Are you sure you want to delete this notification?",
          type: "warning",
          isVisible: true,
          onConfirm: async () => {
            await deleteNotification({
              notification_id: notificationId,
            }).unwrap();
            refetchNotifications();
            setIsVisible(false);
          },
        });
      } catch (error:any) {
        let message = ''
        if (error?.data?.error){
            message = error?.data?.error
        } else {
            message = "Failed to delete notification. Please try again later."
        }
        console.error("Failed to delete notification:", error);
        showSnackbarWithConfig({
          message: message,
          type: "error",
          duration: 3000,
        });
      }
    },
    [deleteNotification, refetchNotifications, showSnackbarWithConfig]
  );

  return {
    // Data
    notifications: notifications as NotificationInterface[],
    chats: chats as ChatInterface[],

    // Loading states
    notificationsLoading,
    chatsLoading,
    loading: notificationsLoading || chatsLoading,

    // Error states
    notificationsError,
    chatsError,

    // Actions
    handleMarkAsRead,
    handleDeleteNotification,
    refetchNotifications,
    refetchChats,
  };
};
