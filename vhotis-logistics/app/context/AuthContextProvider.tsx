import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import AuthContextInterface from "../interfaces/AuthContextInterface";
import { useAppDispatch, useAppSelector } from "@/app/store/store";
import { useLoginMutation } from "@/app/store/apis/authApi";
import { useAlertContext } from "./AlertContext";
import { router } from "expo-router";
import * as SecureStore from "expo-secure-store";
import * as Notifications from "expo-notifications";

import {
  loginFailure,
  loginEnd,
  loginStart,
  loginSuccess,
  logout,
} from "../store/slices/authSlice";
import {
  saveAuthDataToStorage,
  clearAuthDataFromStorage,
  loadRiderAvailabilityFromStorage,
} from "../utils/authenticationUtils";
import { setRiderAvailabilityState } from "../store/slices/authSlice";

const AuthContext = createContext<AuthContextInterface | undefined>(undefined);

const AuthContextProvider = ({ children }: { children: React.ReactNode }) => {
  const dispatch = useAppDispatch();
  const { loginFormData, isAuthenticated } = useAppSelector(
    (state) => state.auth
  );
  const [login] = useLoginMutation();
  const { setAlertConfig, setIsVisible } = useAlertContext();

  const [rememberMe, setRememberMe] = useState(false);

  /**
   * First check if the user is authenticated when the page mounts.
   * If they are, update the redux store with the user data and route to appropriate screen.
   * If they are not, set the isAuthenticated state to false.
   */
  useEffect(() => {
    const fetchData = async () => {
      const storedUser = await SecureStore.getItemAsync("user");
      const storedAccess = await SecureStore.getItemAsync("access");
      const storedRefresh = await SecureStore.getItemAsync("refresh");

      // Check if the user is authenticated.
      if (storedUser && storedAccess && storedRefresh) {
        const userData = JSON.parse(storedUser);
        dispatch(
          loginSuccess({
            user: userData,
            access: storedAccess,
            refresh: storedRefresh,
          })
        );

        const storedAvailability = await loadRiderAvailabilityFromStorage();
        if (storedAvailability) {
          dispatch(
            setRiderAvailabilityState({
              online: storedAvailability.online,
              hasActiveOrder: storedAvailability.hasActiveOrder,
            })
          );
        }

        // Since the user is now validated, route based on approval/verification status
        if (!userData.is_approved) {
          router.replace("/main/screens/PendingApprovalScreen");
        } else if (!userData.is_verified) {
          router.replace("/main/screens/PostApprovalOnboardingScreen");
        } else {
          router.replace("/main/(tabs)/home/DashboardScreen");
        }
      } else {
        dispatch(
          loginFailure(
            "You have been logged out, please reauthenticate to continue"
          )
        );
      }
    };
    fetchData();
  }, [!isAuthenticated]);

  /**
   * Handle the users login state. This method will take the users email and password, and send it to the server.
   * If the login is successful, the user will be redirected to the appropriate page based on their approval status.
   * If the login is unsuccessful, the user will be alerted with an error message.
   */
  const onLogin = useCallback(async () => {
    if (!loginFormData?.email || !loginFormData?.password) {
      dispatch(loginFailure("Please fill in all required fields"));
      setAlertConfig({
        title: "Error",
        message: "Please enter both email and password",
        type: "error",
        isVisible: true,
        onConfirm: () => setIsVisible(false),
      });
      return;
    }

    dispatch(loginStart()); // Start the loading state.

    try {
      const response = await login({
        email: loginFormData.email,
        password: loginFormData.password,
      }).unwrap();

      // Route the user to the appropriate page based on the user's approval status.
      if (response.user || response.access || response.refresh) {
        // If remember me is checked, save to secure storage
        if (rememberMe) {
          await saveAuthDataToStorage(
            response.user,
            response.access,
            response.refresh
          );
        }

        dispatch(
          loginSuccess({
            user: response.user,
            access: response.access,
            refresh: response.refresh,
          })
        );

        // Route based on approval/verification status
        if (!response.user.is_approved) {
          router.replace("/main/screens/PendingApprovalScreen");
        } else if (!response.user.is_verified) {
          router.replace("/main/screens/PostApprovalOnboardingScreen");
        } else {
          router.replace("/main/(tabs)/home/DashboardScreen");
        }
      }
    } catch (error: any) {
      let errorMessage = "";
      if (error?.data?.message) {
        errorMessage = error?.data?.message;
      } else if (error?.data?.error) {
        errorMessage = error?.data?.error;
      } else {
        errorMessage = "Invalid email or password";
      }

      dispatch(loginFailure(errorMessage));
      setAlertConfig({
        title: "Login Failed",
        message: errorMessage,
        type: "error",
        isVisible: true,
        onConfirm: () => setIsVisible(false),
      });
    } finally {
      dispatch(loginEnd());
    }
  }, [
    loginFormData,
    login,
    dispatch,
    rememberMe,
    setAlertConfig,
    setIsVisible,
  ]);

  /**
   * Handle the users logout functionality
   * Shows confirmation alert before logging out
   */
  const handleLogout = useCallback(async () => {
    setAlertConfig({
      title: "Logout",
      message: "Are you sure you want to logout?",
      type: "success",
      isVisible: true,
      onConfirm: async () => {
        try {
          // Clear secure storage
          await clearAuthDataFromStorage();

          // Clear Redux state
          dispatch(logout());

          // Navigate to login page
          router.replace("/main/screens/LoginScreen");
        } catch (error) {
          console.error("Error during logout:", error);
          // Even if storage clearing fails, still logout from Redux and navigate
          dispatch(logout());
          router.replace("/main/screens/LoginScreen");
        }
      },
      onClose: () => {
        setIsVisible(false);
      },
    });
  }, [dispatch, setAlertConfig, setIsVisible]);

  const value: AuthContextInterface = {
    onLogin,
    handleLogout,
    rememberMe,
    setRememberMe,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuthContext = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error(
      "useAuthContext must be used within an AuthContextProvider"
    );
  }
  return context;
};

export default AuthContextProvider;
