import { fetchBaseQuery, BaseQueryFn } from "@reduxjs/toolkit/query/react";
import axios, { AxiosRequestConfig, AxiosResponse, AxiosError } from "axios";
import * as SecureStore from "expo-secure-store";
import { API_CONFIG } from "@/constants/Config";
import { refreshTokenSuccess } from "../slices/authSlice";
import { RootState } from "../store";
import { refreshAuthTokens } from "./tokenRefresh";

const axiosInstance = axios.create({
  baseURL: API_CONFIG.baseURL,
  timeout: 30000,
});

// Log the baseURL for debugging
console.log("API Base URL:", API_CONFIG.baseURL);

// We'll handle authentication in the base query function itself
// to avoid circular dependencies with the store

// Custom base query for RTK Query using axios with token refresh
export const axiosBaseQuery = (): BaseQueryFn => {
  return async ({ url, method, data, params, headers }, api, extraOptions) => {
    try {
      // Get access token from state using api.getState()
      const state = api.getState() as RootState;
      const access =
        state.auth.access || (await SecureStore.getItemAsync("access"));

      // List of endpoints that don't require authentication
      const publicEndpoints = [
        "/api/v1/authentication/login/",
        "/api/v1/authentication/refresh/",
        "/api/v1/onboarding/onboarding_user/",
        "/api/v1/onboarding/onboarding_seller/",
        "/api/v1/onboarding/create_store/",
        "/api/v1/onboarding/send_verification_code/",
        "/api/v1/onboarding/verify_verification_code/",
      ];

      // Build headers with authentication if needed
      const requestHeaders = { ...headers };
      if (access && !publicEndpoints.includes(url || "")) {
        requestHeaders.Authorization = `Bearer ${access}`;
      }

      // Set Content-Type header based on data type
      if (data instanceof FormData) {
        // Let axios set the Content-Type for FormData
      } else if (
        data &&
        typeof data === "object" &&
        !requestHeaders["Content-Type"]
      ) {
        requestHeaders["Content-Type"] = "application/json";
      }

      const config: AxiosRequestConfig = {
        url,
        method,
        data,
        params,
        headers: requestHeaders,
      };

      // Log request details for debugging file uploads
      if (data instanceof FormData) {
        console.log("Sending FormData request to:", url);
        console.log("Method:", method);
        console.log("Headers:", requestHeaders);
      }

      const response: AxiosResponse = await axiosInstance(config);

      return {
        data: response.data,
        meta: {
          response: response,
        },
      };
    } catch (error) {
      const axiosError = error as AxiosError;

      // Handle 401 errors with token refresh
      if (axiosError.response?.status === 401) {
        try {
          const state = api.getState() as RootState;
          const refreshToken =
            state.auth.refresh || (await SecureStore.getItemAsync("refresh"));

          if (!refreshToken) {
            return {
              error: {
                status: 401,
                data: "Authentication failed - no refresh token",
              },
            };
          }

          const { access, refresh } = await refreshAuthTokens(refreshToken);
          api.dispatch(refreshTokenSuccess({ access, refresh }));

          // Retry the original request with the new token
          const retryHeaders = { ...headers };
          retryHeaders.Authorization = `Bearer ${access}`;

          const retryConfig: AxiosRequestConfig = {
            url,
            method,
            data,
            params,
            headers: retryHeaders,
          };

          const retryResponse: AxiosResponse = await axiosInstance(retryConfig);

          return {
            data: retryResponse.data,
            meta: {
              response: retryResponse,
            },
          };
        } catch (refreshError) {
          // If refresh fails, logout the user
          return {
            error: {
              status: 401,
              data: "Authentication failed",
            },
          };
        }
      }

      // Return other errors as normal
      return {
        error: {
          status: axiosError.response?.status,
          data: axiosError.response?.data || axiosError.message,
        },
      };
    }
  };
};

export default axiosBaseQuery;
