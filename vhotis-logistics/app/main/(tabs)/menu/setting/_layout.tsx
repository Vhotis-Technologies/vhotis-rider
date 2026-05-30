import { StyleSheet, Text, View } from 'react-native'
import React from 'react'
import { Stack } from 'expo-router'

const SettingAndHelpLayout = () => {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="SettingsScreen" />
      <Stack.Screen name="HelpScreen" />
    </Stack>
  )
}

export default SettingAndHelpLayout

const styles = StyleSheet.create({})