import { Pressable, StyleSheet, Text, View } from "react-native";
import React from "react";
import { router, Stack } from "expo-router";
import StyledText from "@/app/components/helpers/others/StyledText";
import { MaterialCommunityIcons } from "@expo/vector-icons";

const EarningsLayout = () => {
  return (
    <View style={{ flex: 1, backgroundColor: "white" }}>
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="EarningScreen" />
        <Stack.Screen name="EarningDetailsScreen" />
        <Stack.Screen name="EarningDetailsInsightScreen" />
      </Stack>
    </View>
  );
};

export default EarningsLayout;

const styles = StyleSheet.create({
  rowSection: {
    flexDirection: "row",
    alignItems: "center",
  },
  staticHeader: {
    position: "sticky",
    top: 0,
    zIndex: 1000,
  },
  helpButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    borderRadius: 20,
    padding: 5,
    backgroundColor: "#333",
  },
});
