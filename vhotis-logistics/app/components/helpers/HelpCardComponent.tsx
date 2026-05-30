import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import React from "react";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import StyledText from "./others/StyledText";
import { useThemeColor } from "@/hooks/useThemeColor";

interface HelpCardComponentProps {
  title: string;
  icon: React.ReactNode;
  onPress: () => void;
}

const HelpCardComponent = ({
  title,
  icon,
  onPress,
}: HelpCardComponentProps) => {
  const cardColor = useThemeColor({}, "cards");

  return (
    <TouchableOpacity
      onPress={onPress}
      style={[styles.maincontainer,]}
    >
      <View style={styles.iconContainer}>
        {React.cloneElement(
          icon as React.ReactElement,
          { color: "skyblue" } as any
        )}
      </View>
      <View style={styles.titlecontainer}>
        <StyledText
          children={title}
          variant="bodyMedium"
          style={{ textAlign: "center", fontWeight: "500", color: "white" }}
          numberOfLines={2}
        />
      </View>
    </TouchableOpacity>
  );
};

export default HelpCardComponent;

const styles = StyleSheet.create({
  maincontainer: {
    flex: 1,
    aspectRatio: 1,
    borderRadius: 5,
    padding: 12,
    height:100,
    borderWidth: 0.1,
    borderColor: "lightgray",
  },
  iconContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    width: "100%",
    paddingVertical: 8,
  },
  titlecontainer: {
    width: "100%",
    paddingTop: 5,
  },
});
