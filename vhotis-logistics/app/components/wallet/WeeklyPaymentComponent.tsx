import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import React from "react";
import StyledText from "../helpers/others/StyledText";
import { MaterialIcons } from "@expo/vector-icons";
import { WeeklyTransactionInterface } from "@/app/interfaces/WalletInterface";
import { formatCurrency } from "@/app/utils/formatters";
import { useThemeColor } from "@/hooks/useThemeColor";
interface WeeklyPaymentComponentProps {
  data: WeeklyTransactionInterface[];
  onItemPress: (payment: WeeklyTransactionInterface) => void;
}

const WeeklyPaymentComponent = ({
  data,
  onItemPress,
}: WeeklyPaymentComponentProps) => {
  const iconColor = useThemeColor({}, "icons");
  return (
    <View style={styles.maincontainer}>
      <StyledText children="Recent Payouts" variant="labelMedium" />
      <View style={styles.paymentsList}>
        {data.map((payment, index) => (
          <TouchableOpacity
            key={index}
            style={styles.paymentItem}
            onPress={() => onItemPress(payment)}
            activeOpacity={0.7}
          >
            <View style={styles.section1}>
              <MaterialIcons
                name="calendar-month"
                size={24}
                color={iconColor}
              />
              <View>
                <StyledText children="Weekly Payment" variant="labelMedium" />
                <StyledText
                  children={payment.initiated_date}
                  variant="labelSmall"
                />
              </View>
            </View>

            <View
              style={{ flexDirection: "row", alignItems: "center", gap: 1 }}
            >
              <StyledText
                children={formatCurrency(payment.amount)}
                variant="titleMedium"
                style={{ fontFamily: "OswaldVariable" }}
              />
            </View>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );
};

export default WeeklyPaymentComponent;

const styles = StyleSheet.create({
  maincontainer: {
    width: "100%",
    padding: 15,
  },
  paymentsList: {
    marginTop: 20,
  },
  paymentItem: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: 10,
    marginBottom: 8,
    backgroundColor: "rgba(0,0,0,0.02)",
    borderRadius: 8,
  },
  section1: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginVertical: 5,
  },
});
