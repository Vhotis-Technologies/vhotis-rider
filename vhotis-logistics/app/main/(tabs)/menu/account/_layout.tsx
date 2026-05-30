import { StyleSheet, Text, View } from "react-native";
import React from "react";
import { Stack } from "expo-router";

const AccountLayout = () => {
  return (
    <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="AccountScreen" />
        <Stack.Screen name="AccountManageScreen" />
        <Stack.Screen name="WalletScreen" />
        <Stack.Screen name="PaymentScreen" />
    </Stack>
  );
};

export default AccountLayout;

const styles = StyleSheet.create({});
