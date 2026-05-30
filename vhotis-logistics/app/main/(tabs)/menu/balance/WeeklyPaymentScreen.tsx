import { Pressable, StyleSheet, Text, View } from "react-native";
import React from "react";
import StyledText from "@/app/components/helpers/others/StyledText";
import { router } from "expo-router";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import WalletPaymentDetailsInterface from "@/app/interfaces/WalletInterface";
import { Icon } from "react-native-paper";
import { formatCurrency } from "@/app/utils/formatters";
import { useThemeColor } from "@/hooks/useThemeColor";
import { useLocalSearchParams } from "expo-router";

const defaultWeeklyPaymentData: WalletPaymentDetailsInterface = {
  paid_amount: 100,
  payable_amount: 100,
  transfer_fee: 0,
  transfer_fee_tax: 0,
  status: "success",
  date: "",
  time: "",
};

/* Calculate the total amount paid out */
const calculateTotal = (data: WalletPaymentDetailsInterface) =>
  data.payable_amount - data.transfer_fee - data.transfer_fee_tax;

const DetailsRow = ({ label, value }: { label: string; value: string }) => {
  return (
    <View style={styles.detailsRow}>
      <StyledText
        children={label}
        variant="titleMedium"
        style={{ textTransform: "capitalize", fontWeight: "500" }}
      />
      <StyledText
        children={value}
        variant="titleMedium"
        style={{ textTransform: "lowercase", fontWeight: "bold" }}
      />
    </View>
  );
};

const WeeklyPaymentScreen = () => {
  const backgroundColor = useThemeColor({}, "background");
  const iconColor = useThemeColor({}, "icons");
  const params = useLocalSearchParams<{
    amount?: string;
    period?: string;
    status?: string;
    date?: string;
    time?: string;
  }>();

  // Map params to data structure; fall back to defaults
  const amountNum = params.amount ? Number(params.amount) : undefined;
  const weeklyPaymentData: WalletPaymentDetailsInterface = {
    ...defaultWeeklyPaymentData,
    paid_amount: amountNum ?? defaultWeeklyPaymentData.paid_amount,
    payable_amount: amountNum ?? defaultWeeklyPaymentData.payable_amount,
    status: params.status ?? defaultWeeklyPaymentData.status,
    date: params.date ?? defaultWeeklyPaymentData.date,
    time: params.time ?? defaultWeeklyPaymentData.time,
  };

  const total = calculateTotal(weeklyPaymentData);

  return (
    <View style={[styles.maincontainer, { backgroundColor }]}>
      <View style={styles.heading}>
        {router.canGoBack() && (
          <Pressable onPress={() => router.back()} style={{ padding: 5 }}>
            <MaterialCommunityIcons name="close" size={24} color={iconColor} />
          </Pressable>
        )}
        <StyledText children="Weekly Payment Details" variant="titleMedium" />
      </View>

      <View style={styles.maincontert}>
        <StyledText
          children={params.period ?? "Transferred to your bank account"}
          variant="titleMedium"
          style={{ textTransform: "capitalize" }}
        />
        <StyledText
          children={`-${formatCurrency(weeklyPaymentData.paid_amount)}`}
          variant="displayMedium"
          style={{ textTransform: "capitalize", fontWeight: "bold" }}
        />

        {/* Display the details of the payment */}
        <View style={styles.detailsContainer}>
          <DetailsRow
            label="Transfer amount"
            value={`${formatCurrency(weeklyPaymentData.payable_amount)}`}
          />
          <DetailsRow
            label="Transfer fee"
            value={`${formatCurrency(weeklyPaymentData.transfer_fee)}`}
          />
          <DetailsRow
            label="Transfer fee tax"
            value={`${formatCurrency(weeklyPaymentData.transfer_fee_tax)}`}
          />
          <DetailsRow label="Total amount" value={`${formatCurrency(total)}`} />
        </View>

        {/* Display the status of the payment */}
        <View style={styles.statusContainer}>
          <StyledText
            children="status"
            variant="titleMedium"
            style={{ textTransform: "capitalize", fontWeight: "500" }}
          />
          <StyledText
            children={weeklyPaymentData.status}
            variant="titleMedium"
            style={{ textTransform: "capitalize" }}
          />
        </View>

        <View style={styles.dateContainer}>
          <StyledText
            children="Date and Time"
            variant="titleMedium"
            style={{ textTransform: "capitalize", fontWeight: "500" }}
          />
          <StyledText
            children={
              weeklyPaymentData.date && weeklyPaymentData.time
                ? `${weeklyPaymentData.date} at ${weeklyPaymentData.time}`
                : ""
            }
            variant="titleMedium"
            style={{ fontWeight: "600" }}
          />
        </View>
      </View>

      {/* Display the get help button */}
      <Pressable
        style={styles.helpButton}
        onPress={() => router.push("/main/(tabs)/menu/setting/HelpScreen")}
      >
        <Icon source="help-circle" size={24} color={iconColor} />
        <StyledText children="Get help" variant="titleMedium" />
      </Pressable>
    </View>
  );
};

export default WeeklyPaymentScreen;

const styles = StyleSheet.create({
  maincontainer: {
    flex: 1,
    padding: 10,
  },
  heading: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  maincontert: {
    flex: 1,
    marginTop: 50,
  },
  detailsRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginVertical: 10,
  },
  detailsContainer: {
    marginTop: 20,
    padding: 5,
  },
  statusContainer: {
    marginTop: 20,
    padding: 10,
  },
  dateContainer: {
    marginTop: 20,
    padding: 10,
  },
  helpButton: {
    flexDirection: "row",
    gap: 10,
    borderWidth: 1,
    borderColor: "white",
    borderRadius: 20,
    padding: 10,
    width: "40%",
  },
});
