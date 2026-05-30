import { combineReducers } from "@reduxjs/toolkit";
import onboardingReducer from "./slices/OnboardingSlice";
import { onboardingApi } from "./apis/onboardingApi";
import authReducer from "./slices/authSlice";
import { authApi } from "./apis/authApi";
import { settingsApi } from "./apis/settingsApi";
import orderApi from "./apis/orderApi";
import earningsApi from "./apis/earningsApi";
import communicationApi from "./apis/communicationApi";
import locationApi from "./apis/locationApi";

const rootReducer = combineReducers({
  onboarding: onboardingReducer,
  [onboardingApi.reducerPath]: onboardingApi.reducer,
  auth: authReducer,
  [authApi.reducerPath]: authApi.reducer,
  [settingsApi.reducerPath]: settingsApi.reducer,
  [orderApi.reducerPath]: orderApi.reducer,
  [earningsApi.reducerPath]: earningsApi.reducer,
  [communicationApi.reducerPath]: communicationApi.reducer,
  [locationApi.reducerPath]: locationApi.reducer,
});

export default rootReducer;
