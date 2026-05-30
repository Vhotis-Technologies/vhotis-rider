import { createApi } from "@reduxjs/toolkit/query/react";
import { axiosBaseQuery } from "./rtkBaseQuery";
import { OrderInterface } from "@/app/interfaces/OrderInterfaces";

const orderApi = createApi({
  reducerPath: "orderApi",
  baseQuery: axiosBaseQuery(),
  tagTypes: ["Orders"],
  endpoints: (builder) => ({
    /* Get all orders for the rider */
    getOrders: builder.query<OrderInterface[], void>({
      query: () => ({
        url: `api/v1/orders/order_list/`,
        method: "GET",
      }),
      providesTags: ["Orders"],
    }),

    /* Send the order status to the server */
    sendOrderConfirmation: builder.mutation<
      { success: boolean },
      { order_id: string; status: string }
    >({
      query: ({ order_id, status }: { order_id: string; status: string }) => ({
        url: `api/v1/orders/order_status/`,
        method: "POST",
        data: { order_id, status },
      }),
      invalidatesTags: ["Orders"],
    }),

    /* Send the order verification to the server to confirm delivery*/
    confirmOrderDeliveryCode: builder.mutation<
      { success: boolean; pending?: boolean; message: string },
      { order_id: string; verification_code: string }
    >({
      query: ({
        order_id,
        verification_code,
      }: {
        order_id: string;
        verification_code: string;
      }) => ({
        url: `api/v1/orders/order_verification_code/`,
        method: "POST",
        data: { order_id, verification_code },
      }),
      invalidatesTags: [],
    }),

    /* Get verification status for polling */
    getVerificationStatus: builder.query<
      { verified: boolean; pending: boolean; message?: string },
      { order_id: string }
    >({
      query: ({ order_id }: { order_id: string }) => ({
        url: `api/v1/orders/verification_status/`,
        method: "GET",
        params: { order_id },
      }),
      keepUnusedDataFor: 0,
    }),

    /* Confirm ordsr pick up */
    confirmOrderPickup: builder.mutation<
      { success: boolean },
      { order_id: string }
    >({
      query: ({ order_id }: { order_id: string }) => ({
        url: `api/v1/orders/order_pickup/`,
        method: "POST",
        data: { order_id },
      }),
      invalidatesTags: ["Orders"],
    }),

    /* Submit proof of delivery with photo */
    submitProofOfDelivery: builder.mutation<
      { success: boolean; message: string },
      FormData
    >({
      query: (formData: FormData) => ({
        url: `api/v1/orders/submit_proof_of_delivery/`,
        method: "POST",
        data: formData,
      }),
      invalidatesTags: ["Orders"],
    }),
  }),
});

export const {
  useGetOrdersQuery,
  useLazyGetOrdersQuery,
  useSendOrderConfirmationMutation,
  useConfirmOrderDeliveryCodeMutation,
  useConfirmOrderPickupMutation,
  useLazyGetVerificationStatusQuery,
  useSubmitProofOfDeliveryMutation,
} = orderApi;

export default orderApi;
