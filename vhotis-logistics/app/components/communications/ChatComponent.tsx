import React from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { ChatInterface } from "@/app/interfaces/Communications";
import StyledText from "../helpers/others/StyledText";
import { useThemeColor } from "@/hooks/useThemeColor";

interface ChatComponentProps {
  chat: ChatInterface;
  onPress: (id: string) => void;
  onLongPress: (id: string) => void;
}

const ChatComponent = ({ chat, onPress, onLongPress }: ChatComponentProps) => {
  const cardColor = useThemeColor({}, "cards");
  const textColor = useThemeColor({}, "text");
  const borderColor = useThemeColor({}, "borders");
  const mutedColor = useThemeColor({}, "icons");
  const tintColor = useThemeColor({}, "tint");
  const isActive = chat.status === "active";

  return (
    <Pressable
      onPress={() => onPress(chat.id)}
      onLongPress={() => onLongPress(chat.id)}
      style={({ pressed }) => [
        styles.wrapper,
        {
          backgroundColor: isActive ? `${tintColor}12` : cardColor,
          borderColor: isActive ? `${tintColor}40` : borderColor,
          opacity: pressed ? 0.92 : 1,
        },
      ]}
      accessibilityRole="button"
      accessibilityLabel={`Support chat for ${chat.place}`}
    >
      <View style={[styles.iconWrap, { backgroundColor: `${tintColor}18` }]}>
        <MaterialCommunityIcons
          name="message-text-outline"
          size={22}
          color={tintColor}
        />
        {isActive ? (
          <View style={[styles.activeDot, { backgroundColor: tintColor }]} />
        ) : null}
      </View>

      <View style={styles.body}>
        <View style={styles.titleRow}>
          <StyledText
            variant="labelLarge"
            numberOfLines={1}
            style={{ color: textColor, fontWeight: "600", flex: 1 }}
          >
            {chat.place}
          </StyledText>
          {isActive ? (
            <View style={[styles.activePill, { backgroundColor: `${tintColor}20` }]}>
              <StyledText
                variant="labelSmall"
                style={{ color: tintColor, fontWeight: "700" }}
              >
                Active
              </StyledText>
            </View>
          ) : null}
        </View>
        <StyledText
          variant="bodySmall"
          style={{ color: mutedColor, marginTop: 4 }}
        >
          Started {chat.date_created}
        </StyledText>
        <StyledText
          variant="bodySmall"
          numberOfLines={1}
          style={{ color: mutedColor, marginTop: 2 }}
        >
          {isActive
            ? "Tap to continue the conversation"
            : `Ended ${chat.date_updated}`}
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

export default ChatComponent;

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
  activeDot: {
    position: "absolute",
    top: 6,
    right: 6,
    width: 8,
    height: 8,
    borderRadius: 4,
    borderWidth: 1.5,
    borderColor: "#FFFFFF",
  },
  body: {
    flex: 1,
    minWidth: 0,
  },
  titleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  activePill: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
  },
});
