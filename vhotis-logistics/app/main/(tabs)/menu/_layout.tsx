import { StyleSheet, Text, View } from 'react-native'
import React from 'react'
import { Stack } from 'expo-router'

const MenuLayout = () => {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="MenuScreen" />
    </Stack>
  )
}

export default MenuLayout

const styles = StyleSheet.create({})