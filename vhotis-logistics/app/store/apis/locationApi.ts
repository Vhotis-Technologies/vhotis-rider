import { createApi } from "@reduxjs/toolkit/query/react";
import { axiosBaseQuery } from "./rtkBaseQuery";

export interface RiderAvailabilityResponse {
  success: boolean;
  online: boolean;
  status?: string;
  has_active_order?: boolean;
  active_order_id?: string | null;
  main_app_order_id?: string | null;
  message?: string;
}

const locationApi = createApi({
  reducerPath: "locationApi",
  baseQuery: axiosBaseQuery(),
  endpoints: (builder) => ({
    getRiderAvailability: builder.query<
      RiderAvailabilityResponse,
      { latitude?: number; longitude?: number } | void
    >({
      query: (params) => ({
        url: "api/v1/rider/availability/",
        method: "GET",
        params: params ?? {},
      }),
    }),
    setRiderAvailability: builder.mutation<
      RiderAvailabilityResponse,
      { online: boolean; latitude?: number; longitude?: number }
    >({
      query: ({ online, latitude, longitude }) => ({
        url: "api/v1/rider/availability/",
        method: "POST",
        data: { online, latitude, longitude },
      }),
    }),
    postAvailabilityLocation: builder.mutation<
      { success: boolean; message?: string },
      { latitude: number; longitude: number }
    >({
      query: ({ latitude, longitude }) => ({
        url: "api/v1/location/availability/",
        method: "POST",
        data: { latitude, longitude },
      }),
    }),
  }),
});

export const {
  useGetRiderAvailabilityQuery,
  useLazyGetRiderAvailabilityQuery,
  useSetRiderAvailabilityMutation,
  usePostAvailabilityLocationMutation,
} = locationApi;

export default locationApi;
