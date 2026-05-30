import { createApi } from "@reduxjs/toolkit/query/react";
import { axiosBaseQuery } from "./rtkBaseQuery";
import AuthInterface from "@/app/interfaces/AuthenticationInterface";

export const authApi = createApi({
  reducerPath: "authApi",
  baseQuery: axiosBaseQuery(),
  endpoints: (builder) => ({
    login: builder.mutation({
      query: (credentials: { email: string; password: string }) => ({
        url: "api/v1/login/",
        method: "POST",
        data: credentials,
      }),
    }),

    updatePushToken: builder.mutation({
      query: (pushToken: string) => ({
        url: "api/v1/update-push-token/",
        method: "POST",
        data: { push_token: pushToken },
      }),
    }),
  }),
});

export const { useLoginMutation, useUpdatePushTokenMutation } = authApi;
