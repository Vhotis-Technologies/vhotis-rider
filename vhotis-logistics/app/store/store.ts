import { configureStore } from "@reduxjs/toolkit";
import { TypedUseSelectorHook, useDispatch, useSelector } from "react-redux";
import { onboardingApi } from "./apis/onboardingApi";
import rootReducer from "./rootReducer";
import { authApi } from "./apis/authApi";
import { settingsApi } from "./apis/settingsApi";
import orderApi from "./apis/orderApi";
import earningsApi from "./apis/earningsApi";
import communicationApi from "./apis/communicationApi";
import locationApi from "./apis/locationApi";

const store = configureStore({
  reducer: rootReducer,
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware().concat(
      onboardingApi.middleware,
      authApi.middleware,
      settingsApi.middleware,
      orderApi.middleware,
      earningsApi.middleware,
      communicationApi.middleware,
      locationApi.middleware
    ),
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;

// Use throughout your app instead of plain `useDispatch` and `useSelector`
export const useAppDispatch: () => AppDispatch = useDispatch;
export const useAppSelector: TypedUseSelectorHook<RootState> = useSelector;

export default store;
