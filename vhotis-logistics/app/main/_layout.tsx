import { StyleSheet, Text, View } from "react-native";
import React from "react";
import { Stack } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { AlertProvider } from "../context/AlertContext";
import { Provider } from "react-redux";
import store from "@/app/store/store";
import { useThemeColor } from "@/hooks/useThemeColor";
import AuthContextProvider from "../context/AuthContextProvider";
import { GestureHandlerRootView } from "react-native-gesture-handler";
const MainLayout = () => {
  const backgroundColor = useThemeColor({}, "background");
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="screens" />
      <Stack.Screen name="(tabs)" />
    </Stack>
  );
};

export default MainLayout;

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
});
