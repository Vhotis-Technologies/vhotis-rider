import { StyleSheet, Text, View } from "react-native";
import React from "react";

import { Ionicons } from "@expo/vector-icons";
import { Tabs } from "expo-router";
import { useThemeColor } from "@/hooks/useThemeColor";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { LocationProvider } from "@/app/context/LocationProvider";
import { MapsProvider } from "@/app/context/MapsProvider";

interface TabIconProps {
  name: string;
  color: string;
  size: number;
  focused: boolean;
}

const TabIcon: React.FC<TabIconProps> = ({ name, color, size, focused }) => {
  const scale = focused ? 1.2 : 0.8;
  return (
    <View style={[styles.iconContainer, { transform: [{ scale }] }]}>
      <Ionicons name={name as any} color={color} size={size} />
    </View>
  );
};

const TabsLayout = () => {
  const tintColor = useThemeColor({}, "tint");
  const backgroundColor = useThemeColor({}, "background");

  return (
    <LocationProvider>
      <MapsProvider>
        <GestureHandlerRootView style={{ flex: 1 }}>
          <Tabs
            screenOptions={{
              headerShown: false,
              tabBarShowLabel: true,
              tabBarInactiveTintColor: tintColor,
              tabBarStyle: {
                backgroundColor: backgroundColor,
                borderTopWidth: 1,
                borderTopColor: "gray",
              },
            }}
          >
            <Tabs.Screen
              name="home"
              options={{
                tabBarIcon: ({ color, size, focused }) => (
                  <TabIcon
                    name="home-outline"
                    color={color}
                    size={size}
                    focused={focused}
                  />
                ),
              }}
            />
            <Tabs.Screen
              name="earnings"
              options={{
                tabBarIcon: ({ color, size, focused }) => (
                  <TabIcon
                    name="cash-outline"
                    color={color}
                    size={size}
                    focused={focused}
                  />
                ),
              }}
            />
            <Tabs.Screen
              name="communication"
              options={{
                title: "Inbox",
                tabBarIcon: ({ color, size, focused }) => (
                  <TabIcon
                    name="chatbox-outline"
                    color={color}
                    size={size}
                    focused={focused}
                  />
                ),
              }}
            />

            <Tabs.Screen
              name="menu"
              options={{
                tabBarIcon: ({ color, size, focused }) => (
                  <TabIcon
                    name="menu"
                    color={color}
                    size={size}
                    focused={focused}
                  />
                ),
              }}
            />
          </Tabs>
        </GestureHandlerRootView>
      </MapsProvider>
    </LocationProvider>
  );
};

export default TabsLayout;

const styles = StyleSheet.create({
  iconContainer: {
    alignItems: "center",
    justifyContent: "center",
  },
});
