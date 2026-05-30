import {
  Pressable,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import React from "react";
import StyledText from "../helpers/others/StyledText";
import { MaterialIcons } from "@expo/vector-icons";
import { formatCurrency } from "@/app/utils/formatters";
import { useThemeColor } from "@/hooks/useThemeColor";
interface EarningBalanceProps {
  balance: number;
  date: string;
  onPress: () => void;
  onSummaryPress: () => void;
}

const EarningBalanceComponent = ({
  balance,
  onPress,
  date,
  onSummaryPress,
}: EarningBalanceProps) => {
  const borderColor = useThemeColor({}, "borders");
  const backgroundColor = useThemeColor({}, "background");
  return (
    <TouchableOpacity onPress={onPress}>
      <View
        style={[
          styles.container,
          { borderColor, backgroundColor, shadowColor: borderColor },
        ]}
      >
        <StyledText children="Balance" variant="titleMedium" />
        <View style={{ flexDirection: "row", alignItems: "center", gap: 5 }}>
          <StyledText children={formatCurrency(balance)} variant="titleSmall" />
        </View>
        <StyledText
          children={`Payout scheduled for ${date}`}
          variant="titleSmall"
          style={{
            marginTop: 10,
            fontFamily: "BarlowRegular",
            fontWeight: "400",
            fontSize: 14,
            color: "black",
          }}
        />
      </View>
    </TouchableOpacity>
  );
};

export default EarningBalanceComponent;

const styles = StyleSheet.create({
  container: {
    gap: 8,
    borderWidth: 2,
    paddingHorizontal: 10,
    marginTop: 10,
    borderRadius: 10,
    paddingVertical: 5,
    shadowOffset: { width: 0, height: 1.5 },
    shadowOpacity: 0.25,
    shadowRadius: 2.2,
    elevation: 2,
  },
  summaryButton: {},
});
