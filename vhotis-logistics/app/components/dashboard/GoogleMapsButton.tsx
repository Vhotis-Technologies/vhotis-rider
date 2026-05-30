import React from "react";
import { Pressable, Text, StyleSheet, Platform, Alert } from "react-native";
import * as Linking from "expo-linking";
import { AntDesign, Ionicons } from "@expo/vector-icons";

interface GoogleMapsButtonProps {
  currentLocation: {
    latitude: number;
    longitude: number;
  };
  destination: {
    latitude: number;
    longitude: number;
  };
  onPress?: () => void;
}

const GoogleMapsButton: React.FC<GoogleMapsButtonProps> = ({
  currentLocation,
  destination,
  onPress,
}) => {
  const openGoogleMaps = async () => {
    try {
      const origin = `${currentLocation.latitude},${currentLocation.longitude}`;
      const dest = `${destination.latitude},${destination.longitude}`;

      // Try Google Maps app first
      const googleMapsUrl = Platform.select({
        ios: `comgooglemaps://?saddr=${origin}&daddr=${dest}&directionsmode=driving`,
        android: `google.navigation:q=${dest}&mode=d`,
      });

      if (googleMapsUrl) {
        const canOpen = await Linking.canOpenURL(googleMapsUrl);

        if (canOpen) {
          await Linking.openURL(googleMapsUrl);
          onPress?.();
          return;
        }
      }

      // Fallback to web browser
      const webUrl = `https://www.google.com/maps/dir/?api=1&origin=${origin}&destination=${dest}&travelmode=driving`;
      const canOpenWeb = await Linking.canOpenURL(webUrl);

      if (canOpenWeb) {
        await Linking.openURL(webUrl);
        onPress?.();
      } else {
        Alert.alert(
          "Cannot Open Maps",
          "Unable to open Google Maps. Please install the Google Maps app or check your internet connection.",
          [{ text: "OK" }]
        );
      }
    } catch (error) {
      console.error("Error opening Google Maps:", error);
      Alert.alert("Error", "Failed to open Google Maps. Please try again.", [
        { text: "OK" },
      ]);
    }
  };

  return (
    <Pressable style={styles.button} onPress={openGoogleMaps}>
        <Ionicons name="navigate-outline" size={20} color="black" />
    </Pressable>
  );
};

const styles = StyleSheet.create({
  button: {
    position: "absolute",
    bottom: 10, // Above the recenter button
    right: 50,
    backgroundColor: "white",
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 40,
    zIndex: 1000,
  },
});

export default GoogleMapsButton;
