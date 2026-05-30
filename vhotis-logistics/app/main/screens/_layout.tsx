import {
  Linking,
  Platform,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import React from "react";
import { Stack } from "expo-router";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import StyledButton from "@/app/components/helpers/buttons/StyledButton";

const ScreensLayout = () => {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="LoginScreen" />
        <Stack.Screen name="PendingApprovalScreen" />
        <Stack.Screen name="PostApprovalOnboardingScreen" />
      </Stack>
    </GestureHandlerRootView>
  );
};

export default ScreensLayout;

const styles = StyleSheet.create({});
