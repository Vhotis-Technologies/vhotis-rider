import { StyleSheet, Text, View } from 'react-native'
import React from 'react'
import { Stack } from 'expo-router'
import { OrdersProvider } from '@/app/hook/useOrders'
import NotificationSetup from '@/app/components/notifications/NotificationSetup'

const HomeLayout = () => {
  return (
    <OrdersProvider>
      <NotificationSetup />
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="DashboardScreen" options={{ headerShown: false }} />
        <Stack.Screen name="ActiveDeliveryScreen" options={{ headerShown: false }} />
      </Stack>
    </OrdersProvider>
  )
}

export default HomeLayout

const styles = StyleSheet.create({})