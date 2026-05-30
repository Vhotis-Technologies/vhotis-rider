import {
  Pressable,
  ScrollView,
  StyleSheet,
  View,
  ActivityIndicator,
} from "react-native";
import React from "react";
import { router } from "expo-router";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import StyledText from "@/app/components/helpers/others/StyledText";
import { WeeklyHistoryItem } from "@/app/interfaces/EarningsInterface";
import EarningDetailsChart from "@/app/components/earninngs/EarningDetailsChart";
import StyledButton from "@/app/components/helpers/buttons/StyledButton";
import WeeklyHistoryModal from "@/app/components/earninngs/WeeklyHistoryModal";
import { useEarnings } from "@/app/hook/useEarnings";
import { useThemeColor } from "@/hooks/useThemeColor";
import { formatCurrency } from "@/app/utils/formatters";

const EarningDetailsScreen = () => {
  const {
    isScrolled,
    isModalOpen,
    currentWeekData,
    historyWeeks,
    chartData,
    handleScroll,
    handleWeekSelect,
    handleWeekToggle,
    toggleModal,
    isLoading,
  } = useEarnings();

  const backgroundColor = useThemeColor({}, "background");
  const iconColor = useThemeColor({}, "icons");

  // Show loading state
  if (isLoading) {
    return (
      <View
        style={[
          styles.mainContainer,
          { backgroundColor, justifyContent: "center", alignItems: "center" },
        ]}
      >
        <ActivityIndicator size="large" color="#4285F4" />
      </View>
    );
  }

  // Show empty state if no data
  if (!currentWeekData) {
    return (
      <View style={[styles.emptyContainer, { backgroundColor }]}>
        <StyledText variant="titleLarge">No earnings data available</StyledText>
        <StyledText variant="bodyMedium">
          Start delivering to see your earnings here
        </StyledText>
      </View>
    );
  }

  return (
    <View style={[styles.mainContainer, { backgroundColor }]}>
      {/* Display the current week and the previous and next week */}
      <Pressable style={styles.weekSelector} onPress={toggleModal}>
        <StyledText
          children={`${currentWeekData.weeklyEarning.startDate} - ${currentWeekData.weeklyEarning.endDate}`}
          variant="titleMedium"
          style={{ fontWeight: "700" }}
        />
        <MaterialCommunityIcons
          name="chevron-down"
          size={24}
          color={iconColor}
        />
      </Pressable>

      {/* Weekly History Modal */}
      <WeeklyHistoryModal
        isVisible={isModalOpen}
        onClose={() => toggleModal()}
        weeks={historyWeeks}
        onWeekSelect={handleWeekSelect}
        selectedWeekIndex={currentWeekData ? 1 : 0}
      />

      <ScrollView style={styles.scrollView} onScroll={handleScroll}>
        {/* Earnings Overview */}
        <View style={styles.earningsOverviewContainer}>
          <Pressable
            onPress={() => handleWeekToggle("prev")}
            disabled={isLoading}
          >
            <MaterialCommunityIcons
              name="chevron-left"
              size={30}
              color={isLoading ? "gray" : "white"}
            />
          </Pressable>
          <View style={styles.earningsOverview}>
            {isLoading ? (
              <ActivityIndicator size="small" color="#4285F4" />
            ) : (
              <>
                <StyledText variant="headlineLarge" style={styles.amount}>
                  {formatCurrency(currentWeekData.weeklyEarning.totalAmount)}
                </StyledText>
                <StyledText variant="bodyMedium" style={styles.dateRange}>
                  {`${currentWeekData.weeklyEarning.startDate} - ${currentWeekData.weeklyEarning.endDate}`}
                </StyledText>
              </>
            )}
          </View>
          <Pressable
            onPress={() => handleWeekToggle("next")}
            disabled={isLoading}
          >
            <MaterialCommunityIcons
              name="chevron-right"
              size={30}
              color={isLoading ? "gray" : "white"}
            />
          </Pressable>
        </View>

        {/* Chart */}
        <EarningDetailsChart data={chartData} />

        {/* Stats */}
        <View style={styles.statsContainer}>
          <View style={styles.statItem}>
            <StyledText variant="bodyMedium">Online</StyledText>
            <StyledText variant="titleMedium">
              {currentWeekData.stats.onlineTime}
            </StyledText>
          </View>
          <View style={styles.statItem}>
            <StyledText variant="bodyMedium">Trips</StyledText>
            <StyledText variant="titleMedium">
              {currentWeekData.stats.trips}
            </StyledText>
          </View>
          <View style={styles.statItem}>
            <StyledText variant="bodyMedium">Points</StyledText>
            <StyledText variant="titleMedium">
              {currentWeekData.stats.points}
            </StyledText>
          </View>
        </View>

        {/* Breakdown */}
        <View style={styles.breakdownContainer}>
          <StyledText variant="titleLarge" style={styles.breakdownTitle}>
            Breakdown
          </StyledText>
          <View style={styles.breakdownItem}>
            <StyledText variant="bodyLarge">Net Fare</StyledText>
            <StyledText variant="bodyLarge">
              {formatCurrency(currentWeekData.breakdown.netFare)}
            </StyledText>
          </View>
          <View style={styles.breakdownItem}>
            <StyledText variant="bodyLarge">Promotions</StyledText>
            <StyledText variant="bodyLarge">
              {formatCurrency(currentWeekData.breakdown.promotions)}
            </StyledText>
          </View>
          <View style={styles.breakdownItem}>
            <StyledText variant="bodyLarge">Tips</StyledText>
            <StyledText variant="bodyLarge">
              {formatCurrency(currentWeekData.breakdown.tips)}
            </StyledText>
          </View>
          <View style={[styles.breakdownItem, styles.totalItem]}>
            <StyledText variant="titleLarge">Total Earnings</StyledText>
            <StyledText variant="titleLarge">
              {formatCurrency(currentWeekData.breakdown.totalEarnings)}
            </StyledText>
          </View>
        </View>

        {/* Display the earning details button which will navigate to the calendar screen */}
        <StyledButton
          title="View Details"
          onPress={() => {
            router.push("/main/(tabs)/earnings/EarningDetailsInsightScreen");
          }}
          variant="tonal"
        />
      </ScrollView>
    </View>
  );
};

export default EarningDetailsScreen;

const styles = StyleSheet.create({
  mainContainer: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 16,
  },
  backButton: {
    padding: 8,
  },
  helpButton: {
    backgroundColor: "#333",
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 20,
  },
  helpText: {
    color: "#fff",
  },
  weekSelector: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    padding: 5,
    paddingHorizontal: 20,
  },
  earningsOverviewContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 10,
    paddingHorizontal: 20,
  },
  earningsOverview: {
    alignItems: "center",
    paddingVertical: 24,
  },
  amount: {
    fontSize: 32,
    fontWeight: "600",
    marginBottom: 8,
  },
  dateRange: {
    color: "#666",
  },
  statsContainer: {
    flexDirection: "row",
    justifyContent: "space-around",
    paddingVertical: 24,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: "#E5E5E5",
  },
  statItem: {
    alignItems: "center",
  },
  breakdownContainer: {
    padding: 16,
  },
  breakdownTitle: {
    marginBottom: 24,
  },
  breakdownItem: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 12,
  },
  totalItem: {
    borderTopWidth: 1,
    borderColor: "#E5E5E5",
    marginTop: 12,
    paddingTop: 24,
  },
});
