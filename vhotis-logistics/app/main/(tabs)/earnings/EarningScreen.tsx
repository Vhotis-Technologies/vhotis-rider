import {
  Pressable,
  StyleSheet,
  Text,
  View,
  ActivityIndicator,
} from "react-native";
import React, { useState } from "react";
import { router } from "expo-router";
import { MaterialCommunityIcons, MaterialIcons } from "@expo/vector-icons";
import StyledText from "@/app/components/helpers/others/StyledText";
import { ScrollView } from "react-native-gesture-handler";
import WeeklyEarningComponent from "@/app/components/earninngs/WeeklyEarningComponent";
import EarningChartcomponent from "@/app/components/earninngs/EarningChartcomponent";
import OnlineDurationComponent from "@/app/components/earninngs/OnlineDurationComponent";
import StyledButton from "@/app/components/helpers/buttons/StyledButton";
import EarningBalanceComponent from "@/app/components/earninngs/EarningBalanceComponent";
import { useThemeColor } from "@/hooks/useThemeColor";
import { useEarnings } from "@/app/hook/useEarnings";
import { formatCurrency } from "@/app/utils/formatters";
import { useGetBalanceQuery } from "@/app/store/apis/earningsApi";

const EarningScreen = () => {
  const {
    isScrolled,
    barContainerWidth,
    chartData,
    handleScroll,
    handleBarContainerLayout,
    currentWeekData,
    isLoading,
  } = useEarnings();

  const { data: balanceData, isLoading: isLoadingBalance } =
    useGetBalanceQuery();

  const [chartDimensions, setChartDimensions] = useState({
    width: 0,
    height: 0,
  });

  /* Color the background of the screen */
  const backgroundColor = useThemeColor({}, "background");

  // Show loading state
  if (isLoading || isLoadingBalance) {
    return (
      <View
        style={[
          styles.maincontainer,
          { backgroundColor, justifyContent: "center", alignItems: "center" },
        ]}
      >
        <ActivityIndicator size="large" color="#4285F4" />
      </View>
    );
  }

  // Show empty state if rider has never had earnings
  if (balanceData && balanceData.totalDeliveries === 0) {
    return (
      <View
        style={[
          styles.maincontainer,
          {
            backgroundColor,
            justifyContent: "center",
            alignItems: "center",
            padding: 20,
          },
        ]}
      >
        <StyledText
          variant="titleLarge"
          style={{ textAlign: "center", marginBottom: 10 }}
        >
          No earnings data available
        </StyledText>
        <StyledText variant="bodyMedium" style={{ textAlign: "center" }}>
          Start delivering to see your earnings here
        </StyledText>
      </View>
    );
  }

  // Use real data or defaults
  const weeklyData = currentWeekData?.weeklyEarning || {
    startDate: "---",
    endDate: "---",
    totalAmount: 0,
    dailyEarnings: [],
  };

  const stats = currentWeekData?.stats || {
    onlineTime: "0h 0m",
    trips: 0,
    points: "---",
  };

  const balance = balanceData?.balance || 0;
  const nextPayoutDate = balanceData?.nextPayoutDate || "---";

  return (
    <View style={[styles.maincontainer, { backgroundColor: "black" }]}>
      <ScrollView style={styles.maincontainer} onScroll={handleScroll}>
        {/* Display the weekly earning component */}
        <View
          style={{
            flexDirection: "row",
            gap: 5,
            width: "100%",
            marginTop: 10,
            height: 150,
          }}
        >
          <View>
            <WeeklyEarningComponent
              dayFrom={weeklyData.startDate}
              dayTo={weeklyData.endDate}
              current_earning={weeklyData.totalAmount}
            />
          </View>

          <View
            style={{
              flex: 1,
              justifyContent: "center",
            }}
            onLayout={(event) => {
              const { width, height } = event.nativeEvent.layout;
              setChartDimensions({ width, height });
              handleBarContainerLayout(event);
            }}
          >
            <EarningChartcomponent
              data={chartData}
              barContainerWidth={barContainerWidth.current}
              width={chartDimensions.width}
              height={chartDimensions.height}
            />
          </View>
        </View>

        <View style={styles.section}>
          <OnlineDurationComponent
            duration={stats.onlineTime}
            trips={stats.trips}
            points={stats.points}
            onPress={() => {}}
          />

          {/* Display the balance section */}
          <EarningBalanceComponent
            balance={balance}
            date={nextPayoutDate}
            onSummaryPress={() => {
              router.push("/main/(tabs)/earnings/EarningDetailsScreen");
            }}
            onPress={() => {
              router.push("/main/(tabs)/menu/account/WalletScreen");
            }}
          />
        </View>

        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            marginBottom: 10,
            padding: 10,
            justifyContent: "space-evenly",
            marginTop: 40,
          }}
        >
          <MaterialIcons name="analytics" size={24} color="white" />
          <StyledText
            children="See map of earning trend"
            variant="labelMedium"
          />
        </View>

        {/* Navigate to the earnings details screen with a button */}
        <StyledButton
          title="View Details"
          onPress={() => {
            router.push("/main/(tabs)/earnings/EarningDetailsScreen");
          }}
          buttonStyles={styles.viewDetailsButton}
          variant="tonal"
        />
      </ScrollView>
    </View>
  );
};

export default EarningScreen;

const styles = StyleSheet.create({
  maincontainer: {
    flex: 1,
    padding: 5,
  },
  section: {
    gap: 10,
    padding: 10,
  },

  viewDetailsButton: {
    shadowColor: "whitw",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
});
