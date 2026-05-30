import { StyleSheet, Text, View } from 'react-native'
import React from 'react'
import { Stack } from 'expo-router'

const BalanceLayout = () => {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="BalanceScreen" />
    </Stack>
  )
}

export default BalanceLayout

const styles = StyleSheet.create({})    