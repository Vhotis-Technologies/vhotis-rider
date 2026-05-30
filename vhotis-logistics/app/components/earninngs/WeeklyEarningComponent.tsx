import { StyleSheet, Text, View } from "react-native";
import React from "react";
import StyledText from "../helpers/others/StyledText";
import { formatCurrency } from "@/app/utils/formatters";

const WeeklyEarningComponent = ({
  dayFrom,
  dayTo,
  current_earning,
}: {
  dayFrom: any;
  dayTo: any;
  current_earning: number;
}) => {
  return (
    <View style={styles.maincontainer}>
      <StyledText
        children={"Earnings"}
        variant="titleLarge"
        style={styles.earningTitleText}
      />
      <StyledText children={`${dayFrom} - ${dayTo}`} variant="labelSmall" />
      <StyledText
        children={formatCurrency(current_earning)}
        variant="titleMedium"
        style={styles.earningText}
      />
    </View>
  );
};

export default WeeklyEarningComponent;

const styles = StyleSheet.create({
  maincontainer: {
    flex:1,
    padding: 5,
    gap: 5,
  },
  earningTitleText: {
    letterSpacing: 1,
    fontWeight: "600",
    fontSize: 30,
    fontFamily: "RobotoRegu lar",
  },
  earningContainer: {
    flexDirection: "row",
    gap: 5,
  },
  earningText: {
    fontWeight: "600",
    fontSize: 25,
    fontFamily: "OswaldVariable",
  },
});
