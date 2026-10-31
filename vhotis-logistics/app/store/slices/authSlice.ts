import AuthInterface, {
  UserInterface,
  LoginFormData,
} from "@/app/interfaces/AuthenticationInterface";
import { createSlice, PayloadAction } from "@reduxjs/toolkit";

const initialState: AuthInterface = {
  isAuthenticated: false,
  status: "offline",
  hasActiveOrder: false,
  access: "",
  refresh: "",
  user: null,
  is_verified: false,
  loginFormData: {
    email: "",
    password: "",
  },
  isLoading: false,
  error: null,
};

/* Create the slice to manage the users authentication state.
 * Each time the user logs in, the state will be updated with the user onject.
 * This populate the user data,
 * The users access, and refresh tokens.
 * The users online status, and delivering status.
 * The users authentication status.
 */

const authSlice = createSlice({
  name: "auth",
  initialState,
  reducers: {
    // Set the loading state to true
    loginStart: (state) => {
      state.isLoading = true;
      state.error = null;
    },

    // Set the loading state to false
    loginEnd: (state) => {
      state.isLoading = false;
    },

    // Set the error state to the action payload
    loginFailure: (state, action: PayloadAction<string>) => {
      state.error = action.payload;
      state.isLoading = false;
    },

    // Set the state for the users login success
    loginSuccess: (
      state,
      action: PayloadAction<{
        user: UserInterface;
        access: string;
        refresh: string;
      }>
    ) => {
      state.isAuthenticated = true;
      state.user = action.payload.user;
      state.access = action.payload.access;
      state.refresh = action.payload.refresh;
      state.loginFormData = {
        // Clear the login form data if the user is logged in
        email: "",
        password: "",
      };
      state.isLoading = false;
      state.error = null;
      if (typeof action.payload.user.is_online === "boolean") {
        state.status = action.payload.user.is_online ? "online" : "offline";
      }
      if (typeof action.payload.user.has_active_order === "boolean") {
        state.hasActiveOrder = action.payload.user.has_active_order;
      }
    },

    /* Update the login form data */
    updateLoginFormData: (
      state,
      action: PayloadAction<{ key: keyof LoginFormData; value: string }>
    ) => {
      if (state.loginFormData) {
        state.loginFormData = {
          ...state.loginFormData,
          [action.payload.key]: action.payload.value,
        };
      }
    },

    setUser: (state, action: PayloadAction<UserInterface>) => {
      state.user = action.payload;
    },

    setAuth: (
      state,
      action: PayloadAction<{
        isAuthenticated: boolean;
        user: UserInterface;
        accessToken: string;
        refreshToken: string;
      }>
    ) => {
      state.isAuthenticated = action.payload.isAuthenticated;
      state.user = action.payload.user;
      state.access = action.payload.accessToken;
      state.refresh = action.payload.refreshToken;
    },

    setRiderOnlineStatus: (state, action: PayloadAction<boolean>) => {
      state.status = action.payload ? "online" : "offline";
    },

    setRiderAvailabilityState: (
      state,
      action: PayloadAction<{ online: boolean; hasActiveOrder?: boolean }>
    ) => {
      state.status = action.payload.online ? "online" : "offline";
      if (action.payload.hasActiveOrder !== undefined) {
        state.hasActiveOrder = action.payload.hasActiveOrder;
      }
    },

    setIsAuthenticated: (state, action: PayloadAction<boolean>) => {
      state.isAuthenticated = action.payload;
    },

    logout: (state) => {
      state.user = null;
      state.isAuthenticated = false;
      state.status = "offline";
      state.hasActiveOrder = false;
      state.access = "";
      state.refresh = "";
      state.loginFormData = {
        email: "",
        password: "",
      };
      state.error = null;
    },

    /* Refresh token success - update tokens without affecting user data */
    refreshTokenSuccess: (
      state,
      action: PayloadAction<{ access: string; refresh: string }>
    ) => {
      state.access = action.payload.access;
      state.refresh = action.payload.refresh;
    },
  },
});

export const {
  loginStart,
  loginEnd,
  loginFailure,
  loginSuccess,
  updateLoginFormData,
  setUser,
  setAuth,
  logout,
  refreshTokenSuccess,
  setRiderOnlineStatus,
  setRiderAvailabilityState,
  setIsAuthenticated,
} = authSlice.actions;

export default authSlice.reducer;
