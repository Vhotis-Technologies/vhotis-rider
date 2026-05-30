import {
  Pressable,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import React from "react";
import { BalanceDataItem } from "@/app/interfaces/BalanceInterface";
import { router } from "expo-router";
import StyledText from "../helpers/others/StyledText";
import { MaterialCommunityIcons, MaterialIcons } from "@expo/vector-icons";
import { useThemeColor } from "@/hooks/useThemeColor";
import { formatCurrency } from "@/app/utils/formatters";

const BalanceItemsComponent = ({ item }: { item: BalanceDataItem }) => {
  const iconColor = useThemeColor({}, "icons");
  const borderColor = useThemeColor({}, "borders");

  return (
    <View
      style={[styles.container, { borderBottomColor: borderColor }]} 

    >
      <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
        <MaterialCommunityIcons
          name={
            item.type === "tips"
              ? "cash"
              : item.type === "delivery"
              ? "truck-delivery"
              : item.type === "withdraw"
              ? "bank"
              : item.type === "promotions"
              ? "star"
              : item.type === "referral"
              ? "bag-personal"
              : "arrow-left-right"
          }
          size={24}
          color={iconColor}
        />
        <View style={{ gap: 5 }}>
          <StyledText
            variant="labelMedium"
            children={item.type}
            style={{ fontSize: 14, fontWeight: "600" }}
          />
          <StyledText variant="labelSmall" children={item.time} />
        </View>
      </View>

      <View style={{ flexDirection: "row", alignItems: "center", gap: 0.5 }}>
        <StyledText variant="titleMedium" children={formatCurrency(item.amount)} />
      </View>
    </View>
  );
};

export default BalanceItemsComponent;

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 10,
    borderBottomWidth: 0.4,
  },
});
