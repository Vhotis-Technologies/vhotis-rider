/**
 * This screen is to display the users balance and the list of most recent payouts.
 *
 */

import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import React from "react";
import { router } from "expo-router";
import { Pressable } from "react-native-gesture-handler";
import { MaterialCommunityIcons, MaterialIcons } from "@expo/vector-icons";
import StyledText from "@/app/components/helpers/others/StyledText";
import WalletBalanceComponent from "@/app/components/wallet/WalletBalanceComponent";
import WeeklyPaymentComponent from "@/app/components/wallet/WeeklyPaymentComponent";
import { WeeklyTransactionInterface } from "@/app/interfaces/WalletInterface";
import BalanceInterface from "@/app/interfaces/BalanceInterface";
import { useThemeColor } from "@/hooks/useThemeColor";
import StyledButton from "@/app/components/helpers/buttons/StyledButton";

const balance: BalanceInterface = {
  balance: 50,
  date: "May 17",
};
const weeklyTransaction: WeeklyTransactionInterface[] = [
  {
    initiated_date: "May 12 - May 18",
    amount: 150,
  },
  {
    initiated_date: "May 5 - May 11",
    amount: 120,
  },
  {
    initiated_date: "Apr 28 - May 4",
    amount: 180,
  },
  {
    initiated_date: "Apr 21 - Apr 27",
    amount: 95,
  },
  {
    initiated_date: "Apr 14 - Apr 20",
    amount: 200,
  },
];

const WalletScreen = () => {
  const backgroundColor = useThemeColor({}, "background");
  const cardColor = useThemeColor({}, "cards");
  const iconColor = useThemeColor({}, "icons");

  return (
    <View style={{ flex: 1, backgroundColor }}>
      {/* Display the header to handle the back button if the router can go back */}
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          gap: 10,
          padding: 10,
        }}
      >
        {router.canGoBack() && (
          <Pressable onPress={() => router.back()} style={{ padding: 5 }}>
            <MaterialCommunityIcons name="close" size={24} color={iconColor} />
          </Pressable>
        )}
        <StyledText children="Wallet" variant="titleLarge" />
      </View>
      {/* Display the balance component */}
      <View style={[styles.balanceContainer, { backgroundColor: cardColor }]}>
        <WalletBalanceComponent
          data={balance}
          onPress={() => {
            router.push("/main/(tabs)/menu/balance/BalanceScreen");
          }}
          color={cardColor}
        />
      </View>
      {/* Payout Activity Container */}
      <StyledButton
        title="View all"
        onPress={() => {
          router.push("/main/(tabs)/menu/balance/BalanceScreen");
        }}
        variant="tonal"
        buttonStyles={styles.viewAllButton}
      />
      {/* Weekly Payout Activity Container */}
      <View style={{ marginVertical: 5 }}>
        <WeeklyPaymentComponent
          data={weeklyTransaction}
          onItemPress={(payment) => {
            router.push({
              pathname: "/main/(tabs)/menu/balance/WeeklyPaymentScreen",
              params: {
                amount: String(payment.amount),
                period: payment.initiated_date,
                status: "success",
              },
            });
          }}
        />
      </View>
    </View>
  );
};

export default WalletScreen;

const styles = StyleSheet.create({
  balanceContainer: {
    marginHorizontal: 10,
    padding: 10,
    borderRadius: 10,
  },
  activityContainer: {
    padding: 10,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  viewAllButton: {
    borderWidth: 2,
    marginTop: 10,
    borderColor: "transparent",
  },
});
