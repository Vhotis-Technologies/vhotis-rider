import { createApi } from "@reduxjs/toolkit/query/react";
import { axiosBaseQuery } from "./rtkBaseQuery";
import {
  NotificationInterface,
  ChatInterface,
} from "@/app/interfaces/Communications";

const communicationApi = createApi({
  reducerPath: "communicationApi",
  baseQuery: axiosBaseQuery(),
  tagTypes: ["Notifications", "Chats"],
  endpoints: (builder) => ({
    /* Get all the notifications for the rider */
    getNotifications: builder.query<NotificationInterface[], void>({
      query: () => ({
        url: `api/v1/notifications/get_all_notifications/`,
        method: "GET",
      }),
      providesTags: ["Notifications"],
    }),

    getChats: builder.query<ChatInterface[], void>({
      query: () => ({
        url: `api/v1/chats/get_all_chats/`,
        method: "GET",
      }),
      providesTags: ["Chats"],
    }),

    /* Mark a notification as read by passing the id */
    markNotificationAsRead: builder.mutation<
      { success: boolean; message: string },
      { notification_id: string }
    >({
      query: ({ notification_id }) => ({
        url: `api/v1/notifications/mark_notification_read/`,
        method: "PATCH",
        data: { notification_id },
      }),
      invalidatesTags: ["Notifications"],
    }),

    /* Delete a notification by passing the id */
    deleteNotification: builder.mutation<
      { success: boolean; message: string },
      { notification_id: string }
    >({
      query: ({ notification_id }) => ({
        url: `api/v1/notifications/delete_notification/`,
        method: "DELETE",
        data: { notification_id },
      }),
      invalidatesTags: ["Notifications"],
    }),
  }),
});

export const {
  useGetNotificationsQuery,
  useGetChatsQuery,
  useMarkNotificationAsReadMutation,
  useDeleteNotificationMutation,
} = communicationApi;

export default communicationApi;
