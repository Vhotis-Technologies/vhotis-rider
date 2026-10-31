import React from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { NotificationInterface } from "@/app/interfaces/Communications";
import StyledText from "../helpers/others/StyledText";
import { useThemeColor } from "@/hooks/useThemeColor";

interface NotificationComponentProps {
  notification: NotificationInterface;
  onPress: (id: string) => void;
  onLongPress: (id: string) => void;
}

const NotificationComponent = ({
  notification,
  onPress,
  onLongPress,
}: NotificationComponentProps) => {
  const cardColor = useThemeColor({}, "cards");
  const textColor = useThemeColor({}, "text");
  const borderColor = useThemeColor({}, "borders");
  const mutedColor = useThemeColor({}, "icons");
  const buttonColor = useThemeColor({}, "buttons");

  return (
    <Pressable
      onPress={() => onPress(notification.id)}
      onLongPress={() => onLongPress(notification.id)}
      style={({ pressed }) => [
        styles.wrapper,
        {
          backgroundColor: cardColor,
          borderColor,
          opacity: pressed ? 0.92 : 1,
        },
      ]}
      accessibilityRole="button"
      accessibilityLabel={`${notification.title}, ${notification.date}`}
    >
      <View style={[styles.iconWrap, { backgroundColor: `${buttonColor}18` }]}>
        <MaterialCommunityIcons
          name="bell-ring-outline"
          size={22}
          color={buttonColor}
        />
      </View>
      <View style={styles.body}>
        <StyledText
          variant="labelLarge"
          numberOfLines={2}
          style={{ color: textColor, fontWeight: "600" }}
        >
          {notification.title}
        </StyledText>
        <StyledText
          variant="bodySmall"
          style={{ color: mutedColor, marginTop: 4 }}
        >
          {notification.date}
        </StyledText>
      </View>
      <MaterialCommunityIcons
        name="chevron-right"
        size={20}
        color={mutedColor}
      />
    </Pressable>
  );
};

export default NotificationComponent;

const styles = StyleSheet.create({
  wrapper: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginHorizontal: 16,
    marginBottom: 10,
    paddingVertical: 14,
    paddingHorizontal: 14,
    borderRadius: 14,
    borderWidth: 1,
  },
  iconWrap: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  body: {
    flex: 1,
    minWidth: 0,
  },
});
