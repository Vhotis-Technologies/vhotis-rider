import { useState } from "react";
import { router } from "expo-router";
import { useAppDispatch, useAppSelector } from "../store/store";
import { useOnboardRiderMutation } from "../store/apis/onboardingApi";
import { clearOnboarding } from "../store/slices/OnboardingSlice";
import { setAuth } from "../store/slices/authSlice";
import { useAlertContext } from "../context/AlertContext";
import AsyncStorage from "@react-native-async-storage/async-storage";

export const useOnboarding = () => {
  const { personalInfo, bankInfo, vehicleInfo, identityInfo, completedSteps } =
    useAppSelector((state) => state.onboarding);
  const [onboardRider, { isLoading, isSuccess, isError, error }] =
    useOnboardRiderMutation();
  const dispatch = useAppDispatch();

  // Import the alert context to use the alert modal
  const { setAlertConfig, setIsVisible } = useAlertContext();

  /* Set new loading states to use while onboarding the user */
  const [isOnboarding, setIsOnboarding] = useState(false);

  /**
   * Handle the user onboarding flow for employees.
   * For employees, we only send personal info and driver's license confirmation.
   * Company provides vehicles, so no vehicle info needed.
   */
  const handleOnboarding = async () => {
    // For employees, only send personal info (which includes hasDriversLicense)
    const credentials = {
      personalInfo,
    };

    console.log("handleOnboarding", credentials);
    setIsOnboarding(true);
    try {
      // Send the credentials to the server to onboard the user
      const response = await onboardRider(credentials).unwrap();
      if (response.success && response.tokens && response.user) {
        // Store tokens in AsyncStorage
        await AsyncStorage.setItem("accessToken", response.tokens.access);
        await AsyncStorage.setItem("refreshToken", response.tokens.refresh);

        // Update auth state with user data and tokens
        dispatch(
          setAuth({
            isAuthenticated: true,
            user: response.user,
            accessToken: response.tokens.access,
            refreshToken: response.tokens.refresh,
          })
        );

        // Clear onboarding state
        dispatch(clearOnboarding());
        router.replace("/main/screens/PendingApprovalScreen");
      } else if (response.error || error) {
        setAlertConfig({
          title: "Error",
          message: response.error || error,
          type: "error",
          isVisible: true,
          onConfirm: () => {
            setIsVisible(false);
          },
        });
      }
    } catch (error) {
      console.error("Error onboarding user:", error);
      setAlertConfig({
        title: "Error",
        message: "Failed to create account. Please try again.",
        type: "error",
        isVisible: true,
        onConfirm: () => {
          setIsVisible(false);
        },
      });
    } finally {
      setIsOnboarding(false);
    }
  };

  return {
    handleOnboarding,
    isOnboarding,
  };
};

export default useOnboarding;
