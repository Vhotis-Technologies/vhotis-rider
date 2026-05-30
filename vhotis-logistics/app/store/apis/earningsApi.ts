import { createApi } from "@reduxjs/toolkit/query/react";
import { axiosBaseQuery } from "./rtkBaseQuery";
import {
  WeeklyEarning,
  EarningsStats,
  EarningsBreakdown,
  EarningInsightItem,
  WeeklySummary,
  EarningsBalance,
  InsightsResponse,
} from "@/app/interfaces/EarningsInterface";



const earningsApi = createApi({
  reducerPath: "earningsApi",
  baseQuery: axiosBaseQuery(),
  tagTypes: [
    "Earnings",
    "EarningsStats",
    "EarningsBalance",
    "EarningsInsights",
  ],
  endpoints: (builder) => ({
    // Get weekly earnings summary
    getWeeklySummary: builder.query<
      WeeklySummary,
      { startDate: string; endDate: string }
    >({
      query: ({ startDate, endDate }) => ({
        url: `api/v1/earnings/weekly_summary/`,
        method: "GET",
        params: { start_date: startDate, end_date: endDate },
      }),
      providesTags: ["Earnings"],
    }),

    // Get earnings stats (online time, trips, points)
    getEarningsStats: builder.query<
      EarningsStats,
      { startDate: string; endDate: string }
    >({
      query: ({ startDate, endDate }) => ({
        url: `api/v1/earnings/stats/`,
        method: "GET",
        params: { start_date: startDate, end_date: endDate },
      }),
      providesTags: ["EarningsStats"],
    }),

    // Get balance information
    getBalance: builder.query<EarningsBalance, void>({
      query: () => ({
        url: `api/v1/earnings/balance/`,
        method: "GET",
      }),
      providesTags: ["EarningsBalance"],
    }),

    // Get daily insights breakdown
    getDailyInsights: builder.query<
      InsightsResponse,
      { startDate: string; endDate: string }
    >({
      query: ({ startDate, endDate }) => ({
        url: `api/v1/earnings/insights/`,
        method: "GET",
        params: { start_date: startDate, end_date: endDate },
      }),
      providesTags: ["EarningsInsights"],
    }),
  }),
});

export const {
  useGetWeeklySummaryQuery,
  useLazyGetWeeklySummaryQuery,
  useGetEarningsStatsQuery,
  useLazyGetEarningsStatsQuery,
  useGetBalanceQuery,
  useGetDailyInsightsQuery,
  useLazyGetDailyInsightsQuery,
} = earningsApi;

export default earningsApi;
