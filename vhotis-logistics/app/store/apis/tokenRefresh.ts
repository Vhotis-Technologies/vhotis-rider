import axios from "axios";
import * as SecureStore from "expo-secure-store";
import { API_CONFIG } from "@/constants/Config";

const refreshClient = axios.create({
  baseURL: API_CONFIG.baseURL,
  timeout: 30000,
});

export type RefreshedTokens = { access: string; refresh: string };

let refreshInFlight: Promise<RefreshedTokens> | null = null;

/**
 * Single-flight refresh so parallel 401s do not rotate the refresh token multiple times.
 */
export async function refreshAuthTokens(
  refreshToken: string
): Promise<RefreshedTokens> {
  if (refreshInFlight) {
    return refreshInFlight;
  }

  refreshInFlight = (async () => {
    const refreshResponse = await refreshClient.post("/api/v1/refresh/", {
      refresh: refreshToken,
    });
    const { access, refresh } = refreshResponse.data as RefreshedTokens;
    await SecureStore.setItemAsync("access", access);
    await SecureStore.setItemAsync("refresh", refresh);
    return { access, refresh };
  })();

  try {
    return await refreshInFlight;
  } finally {
    refreshInFlight = null;
  }
}
