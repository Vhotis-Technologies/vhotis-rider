import * as SecureStore from "expo-secure-store";
import { UserInterface } from "@/app/interfaces/AuthenticationInterface";

/**
 * Save authentication data to secure storage
 * Used when "Remember Me" is checked to persist user credentials
 */
export const saveAuthDataToStorage = async (
  user: UserInterface,
  access: string,
  refresh: string
) => {
  try {
    await SecureStore.setItemAsync("user", JSON.stringify(user));
    await SecureStore.setItemAsync("access", access);
    await SecureStore.setItemAsync("refresh", refresh);
    if (typeof user.is_online === "boolean") {
      await SecureStore.setItemAsync(
        "riderOnline",
        user.is_online ? "1" : "0"
      );
    }
    if (typeof user.has_active_order === "boolean") {
      await SecureStore.setItemAsync(
        "riderHasActiveOrder",
        user.has_active_order ? "1" : "0"
      );
    }
    console.log("Saved auth data to storage successfully");
  } catch (error) {
    console.error("Error saving auth data to storage:", error);
  }
};

export const saveRiderAvailabilityToStorage = async (
  online: boolean,
  hasActiveOrder: boolean
) => {
  try {
    await SecureStore.setItemAsync("riderOnline", online ? "1" : "0");
    await SecureStore.setItemAsync(
      "riderHasActiveOrder",
      hasActiveOrder ? "1" : "0"
    );
  } catch (error) {
    console.error("Error saving rider availability to storage:", error);
  }
};

export const loadRiderAvailabilityFromStorage = async (): Promise<{
  online: boolean;
  hasActiveOrder: boolean;
} | null> => {
  try {
    const online = await SecureStore.getItemAsync("riderOnline");
    const hasActiveOrder = await SecureStore.getItemAsync("riderHasActiveOrder");
    if (online === null) {
      return null;
    }
    return {
      online: online === "1",
      hasActiveOrder: hasActiveOrder === "1",
    };
  } catch (error) {
    console.error("Error loading rider availability from storage:", error);
    return null;
  }
};

/**
 * Clear authentication data from secure storage
 * Used during logout
 */
export const clearAuthDataFromStorage = async () => {
  try {
    await SecureStore.deleteItemAsync("user");
    await SecureStore.deleteItemAsync("access");
    await SecureStore.deleteItemAsync("refresh");
    await SecureStore.deleteItemAsync("lastSentPushToken");
    await SecureStore.deleteItemAsync("riderOnline");
    await SecureStore.deleteItemAsync("riderHasActiveOrder");
    console.log("Cleared auth data from storage successfully");
  } catch (error) {
    console.error("Error clearing auth data from storage:", error);
  }
};
