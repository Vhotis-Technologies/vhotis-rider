import { BaseQueryFn } from "@reduxjs/toolkit/query/react";
import axios, { AxiosRequestConfig, AxiosResponse, AxiosError } from "axios";
import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";
import { API_CONFIG } from "@/constants/Config";
import { setIsAuthenticated, refreshTokenSuccess } from "../slices/authSlice";
import { RootState } from "../store";

const axiosInstance = axios.create({
  baseURL: API_CONFIG.baseURL,
  timeout: 30000,
});

console.log("API Base URL:", API_CONFIG.baseURL);

const publicEndpoints = [
  "api/v1/login/",
  "/api/v1/login/",
  "api/v1/refresh/",
  "/api/v1/refresh/",
  "api/v1/onboarding/",
  "/api/v1/onboarding/",
];

function isPublicEndpoint(url?: string): boolean {
  if (!url) {
    return false;
  }
  return publicEndpoints.some(
    (path) => url === path || url.startsWith(path) || url.includes(path)
  );
}

/** Read fetch body once — .json() then .text() throws "Already read" in React Native. */
async function parseFetchResponseBody(response: Response): Promise<unknown> {
  const text = await response.text();
  if (!text) {
    return null;
  }
  const contentType = response.headers.get("content-type") || "";
  const looksLikeJson =
    contentType.includes("application/json") ||
    text.trim().startsWith("{") ||
    text.trim().startsWith("[");
  if (looksLikeJson) {
    try {
      return JSON.parse(text);
    } catch {
      return text;
    }
  }
  return text;
}

// Axios for JSON; fetch for FormData on native (same pattern as main vhotis-app).
export const axiosBaseQuery = (): BaseQueryFn => {
  return async ({ url, method, data, params, headers }, api, extraOptions) => {
    try {
      const state = api.getState() as RootState;
      const access =
        state.auth.access || (await SecureStore.getItemAsync("access"));

      const isFormData =
        data instanceof FormData ||
        (data &&
          typeof data === "object" &&
          data.constructor &&
          (data.constructor as { name?: string }).name === "FormData") ||
        (data && typeof data === "object" && "_parts" in data);

      if (isFormData && Platform.OS !== "web") {
        console.log("Using fetch API for FormData request in React Native");

        let fullUrl = `${API_CONFIG.baseURL}${url}`;
        if (params) {
          const queryString = new URLSearchParams(
            params as Record<string, string>
          ).toString();
          fullUrl += `?${queryString}`;
        }

        const requestHeaders: HeadersInit = {};
        if (access && !isPublicEndpoint(url)) {
          requestHeaders.Authorization = `Bearer ${access}`;
        }

        console.log("Sending FormData request to:", fullUrl);

        const response = await fetch(fullUrl, {
          method: method || "GET",
          headers: requestHeaders,
          body: data as FormData,
        });

        if (!response.ok) {
          if (response.status === 401 && !isPublicEndpoint(url)) {
            try {
              const refreshState = api.getState() as RootState;
              const refreshToken =
                refreshState.auth.refresh ||
                (await SecureStore.getItemAsync("refresh"));

              if (!refreshToken) {
                api.dispatch(setIsAuthenticated(false));
                return {
                  error: {
                    status: 401,
                    data: "Authentication failed - no refresh token",
                  },
                };
              }

              const refreshResponse = await axiosInstance.post(
                "api/v1/refresh/",
                { refresh: refreshToken }
              );

              const { access: newAccess, refresh: newRefresh } =
                refreshResponse.data;
              await SecureStore.setItemAsync("access", newAccess);
              await SecureStore.setItemAsync("refresh", newRefresh);

              api.dispatch(setIsAuthenticated(true));
              api.dispatch(
                refreshTokenSuccess({ access: newAccess, refresh: newRefresh })
              );

              const retryResponse = await fetch(fullUrl, {
                method: method || "POST",
                headers: { Authorization: `Bearer ${newAccess}` },
                body: data as FormData,
              });

              if (!retryResponse.ok) {
                return {
                  error: {
                    status: retryResponse.status,
                    data: await parseFetchResponseBody(retryResponse),
                  },
                };
              }

              return {
                data: await parseFetchResponseBody(retryResponse),
                meta: { response: retryResponse },
              };
            } catch {
              api.dispatch(setIsAuthenticated(false));
              return {
                error: {
                  status: 401,
                  data: "Authentication failed",
                },
              };
            }
          }

          return {
            error: {
              status: response.status,
              data: await parseFetchResponseBody(response),
            },
          };
        }

        return {
          data: await parseFetchResponseBody(response),
          meta: { response },
        };
      }

      const requestHeaders = { ...(headers as Record<string, string>) };
      if (access && !isPublicEndpoint(url)) {
        requestHeaders.Authorization = `Bearer ${access}`;
      }

      if (data && typeof data === "object" && !isFormData && !requestHeaders["Content-Type"]) {
        requestHeaders["Content-Type"] = "application/json";
      }

      const config: AxiosRequestConfig = {
        url,
        method,
        data,
        params,
        headers: requestHeaders,
      };

      const response: AxiosResponse = await axiosInstance(config);

      return {
        data: response.data,
        meta: { response },
      };
    } catch (error) {
      const axiosError = error as AxiosError;

      if (axiosError.response?.status === 401 && !isPublicEndpoint(url)) {
        try {
          const state = api.getState() as RootState;
          const refreshToken =
            state.auth.refresh || (await SecureStore.getItemAsync("refresh"));

          if (!refreshToken) {
            api.dispatch(setIsAuthenticated(false));
            return {
              error: {
                status: 401,
                data: "Authentication failed - no refresh token",
              },
            };
          }

          const refreshResponse = await axiosInstance.post("api/v1/refresh/", {
            refresh: refreshToken,
          });

          const { access: newAccess, refresh: newRefresh } = refreshResponse.data;
          await SecureStore.setItemAsync("access", newAccess);
          await SecureStore.setItemAsync("refresh", newRefresh);

          api.dispatch(setIsAuthenticated(true));
          api.dispatch(
            refreshTokenSuccess({ access: newAccess, refresh: newRefresh })
          );

          const retryHeaders: Record<string, string> = {
            ...((headers as Record<string, string>) || {}),
            Authorization: `Bearer ${newAccess}`,
          };

          if (data && typeof data === "object" && !retryHeaders["Content-Type"]) {
            retryHeaders["Content-Type"] = "application/json";
          }

          const retryResponse: AxiosResponse = await axiosInstance({
            url,
            method,
            data,
            params,
            headers: retryHeaders,
          });

          return {
            data: retryResponse.data,
            meta: { response: retryResponse },
          };
        } catch {
          api.dispatch(setIsAuthenticated(false));
          return {
            error: {
              status: 401,
              data: "Authentication failed",
            },
          };
        }
      }

      const message =
        error instanceof Error ? error.message : "Network request failed";

      return {
        error: {
          status: axiosError.response?.status,
          data: axiosError.response?.data || message,
        },
      };
    }
  };
};

export default axiosBaseQuery;
