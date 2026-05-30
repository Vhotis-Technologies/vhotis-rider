import React from "react";
import { View, StyleSheet } from "react-native";
import { Colors } from "@/constants/Colors";

interface DirectionalMarkerProps {
  heading: number; // Heading in degrees (0 = North)
  size?: number;
  color?: string;
}

const DirectionalMarker: React.FC<DirectionalMarkerProps> = ({
  heading,
  size = 20,
  color = Colors.dark.highlight, // iOS blue color
}) => {
  return (
    <View
      style={[
        styles.marker,
        {
          width: size,
          height: size,
          transform: [{ rotate: `${heading}deg` }],
        },
      ]}
    >
      {/* Arrow pointing upward (North) */}
      <View style={[styles.arrow, { backgroundColor: color }]} />
      {/* Center dot */}
      <View style={[styles.centerDot, { backgroundColor: color }]} />
    </View>
  );
};

const styles = StyleSheet.create({
  marker: {
    alignItems: "center",
    justifyContent: "center",
  },
  arrow: {
    width: 0,
    height: 0,
    borderLeftWidth: 6,
    borderRightWidth: 6,
    borderBottomWidth: 12,
    borderLeftColor: "transparent",
    borderRightColor: "transparent",
    borderBottomColor: "#007AFF",
    position: "absolute",
    top: 0,
  },
  centerDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    position: "absolute",
    bottom: 2,
  },
});

export default DirectionalMarker;
