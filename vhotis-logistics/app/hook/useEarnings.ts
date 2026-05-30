import { useState, useRef, useEffect } from "react";
import {
  EarningsBreakdown,
  EarningsStats,
  WeeklyEarning,
  DailyEarning,
  WeeklyHistoryItem,
  EarningChartData,
} from "@/app/interfaces/EarningsInterface";
import {
  useLazyGetWeeklySummaryQuery,
  useLazyGetEarningsStatsQuery,
} from "@/app/store/apis/earningsApi";

// Sample chart data for the main earnings screen (fallback)
export const sampleChartData: EarningChartData[] = [
  { value: 45, label: "S" },
  { value: 65, label: "M" },
  { value: 55, label: "T" },
  { value: 205, label: "W" },
  { value: 85, label: "T" },
  { value: 400, label: "F" },
  { value: 100, label: "S" },
];

// Helper function to get start and end of week for a given date
const getWeekDates = (date: Date) => {
  const dayOfWeek = date.getDay();
  const diff = date.getDate() - dayOfWeek;
  const startDate = new Date(date.setDate(diff));
  startDate.setHours(0, 0, 0, 0);

  const endDate = new Date(startDate);
  endDate.setDate(startDate.getDate() + 6);
  endDate.setHours(23, 59, 59, 999);

  return { startDate, endDate };
};

// Helper function to format date for API (YYYY-MM-DD)
const formatDateForAPI = (date: Date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

export const useEarnings = () => {
  // State management
  const [isScrolled, setIsScrolled] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const barContainerWidth = useRef(0);

  // Initialize with current week
  const [currentWeekStartDate, setCurrentWeekStartDate] = useState(() => {
    const now = new Date();
    const { startDate } = getWeekDates(new Date(now));
    return startDate;
  });

  // API hooks
  const [
    fetchWeeklySummary,
    { data: weeklyData, isLoading: isLoadingWeekly, error: weeklyError },
  ] = useLazyGetWeeklySummaryQuery();
  const [fetchStats, { data: statsData, isLoading: isLoadingStats }] =
    useLazyGetEarningsStatsQuery();

  // Fetch data when week changes
  useEffect(() => {
    const { startDate, endDate } = getWeekDates(new Date(currentWeekStartDate));
    const startDateStr = formatDateForAPI(startDate);
    const endDateStr = formatDateForAPI(endDate);

    fetchWeeklySummary({ startDate: startDateStr, endDate: endDateStr });
    fetchStats({ startDate: startDateStr, endDate: endDateStr });
  }, [currentWeekStartDate]);

  // Transform API data to app format
  const currentWeekData = weeklyData
    ? {
        weeklyEarning: {
          startDate: weeklyData.startDate,
          endDate: weeklyData.endDate,
          totalAmount: weeklyData.totalAmount,
          dailyEarnings: weeklyData.dailyEarnings.map((e) => ({
            date: e.date,
            amount: e.amount,
            isActive: e.isActive,
          })),
        } as WeeklyEarning,
        stats: statsData
          ? ({
              onlineTime: statsData.onlineTime,
              trips: statsData.trips,
              points: statsData.points,
            } as EarningsStats)
          : {
              onlineTime: "0h 0m",
              trips: 0,
              points: "---",
            },
        breakdown: weeklyData.breakdown as EarningsBreakdown,
      }
    : null;

  // Transform daily earnings data for chart
  const chartData: EarningChartData[] = currentWeekData
    ? currentWeekData.weeklyEarning.dailyEarnings.map((earning) => ({
        value: earning.amount,
        label: new Date(earning.date).toLocaleDateString("en-US", {
          weekday: "short",
        })[0],
      }))
    : [];

  // Handle how the active week is set when the user clicks on the toggle button
  const handleWeekToggle = (direction: "prev" | "next") => {
    const newDate = new Date(currentWeekStartDate);
    const daysToAdd = direction === "next" ? 7 : -7;
    newDate.setDate(newDate.getDate() + daysToAdd);
    setCurrentWeekStartDate(newDate);
  };

  // Handle week selection from modal (this will be used for future implementation)
  const handleWeekSelect = (selectedWeek: WeeklyHistoryItem) => {
    // Parse week range to set the current week
    // This is a placeholder - you may need to adjust based on your modal implementation
    // const [startStr] = selectedWeek.weekRange.split(' - ');
    // Parse and set the date
  };

  // Handle scroll events
  const handleScroll = ({ nativeEvent }: any) => {
    setIsScrolled(nativeEvent.contentOffset.y > 0);
  };

  // Handle bar container layout
  const handleBarContainerLayout = (event: any) => {
    barContainerWidth.current = event.nativeEvent.layout.width;
  };

  // Toggle modal visibility
  const toggleModal = () => {
    setIsModalOpen(!isModalOpen);
  };

  // History weeks - placeholder for future implementation
  const historyWeeks: WeeklyHistoryItem[] = [];

  return {
    // State
    isScrolled,
    isModalOpen,
    barContainerWidth,
    currentWeekData,
    historyWeeks,
    chartData,
    sampleChartData,

    // Loading states
    isLoadingWeekly,
    isLoadingStats,
    isLoading: isLoadingWeekly || isLoadingStats,

    // Error states
    weeklyError,

    // Methods
    handleWeekToggle,
    handleWeekSelect,
    handleScroll,
    handleBarContainerLayout,
    toggleModal,
    setIsModalOpen,

    // Date manipulation
    getCurrentWeekDates: () => {
      const { startDate, endDate } = getWeekDates(
        new Date(currentWeekStartDate)
      );
      return {
        startDate: formatDateForAPI(startDate),
        endDate: formatDateForAPI(endDate),
      };
    },
  };
};

export default useEarnings;
