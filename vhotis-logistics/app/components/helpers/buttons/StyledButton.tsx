import {
  StyleProp,
  ViewStyle,
  TouchableOpacity,
  TouchableOpacityProps,
  ActivityIndicator,
  TextStyle,
  Text,
  Animated,
  ViewStyle as RNViewStyle,
} from "react-native";
import React from "react";
import { useThemeColor } from "@/hooks/useThemeColor";

/**
 * Props interface for the StyledButton component
 */
interface StyledButtonProps extends Omit<TouchableOpacityProps, "onPress"> {
  title: string;
  onPress: () => void;
  disabled?: boolean;
  loading?: boolean;
  variant?: "small" | "medium" | "large" | "tonal";
  buttonStyles?: StyleProp<ViewStyle>;
  textStyles?: StyleProp<TextStyle>;
}

const StyledButton = ({
  title,
  onPress,
  disabled,
  loading,
  variant = "small",
  buttonStyles,
  textStyles,
  ...props
}: StyledButtonProps) => {
  const buttonColor = useThemeColor({}, "buttons");
  const buttonTextColor = useThemeColor({}, "text");
  const borderColor = useThemeColor({}, "borders");
  const textColor = useThemeColor({}, "text");

  const getPaddingForSize = (): number => {
    switch (variant) {
      case "small":
        return 12;
      case "medium":
        return 14;
      case "large":
        return 18;
      case "tonal":
        return 14;
      default:
        return 14;
    }
  };

  const getFontSizeForSize = (): number => {
    switch (variant) {
      case "small":
        return 13;
      case "medium":
        return 15;
      case "large":
        return 17;
      case "tonal":
        return 14;
      default:
        return 15;
    }
  };

  const getButtonStyles = (): RNViewStyle => {
    return {
      width: "100%",
      paddingVertical: getPaddingForSize(),
      paddingHorizontal: getPaddingForSize() + 8,
      borderRadius:
        variant === "tonal"
          ? 25
          : variant === "small"
            ? 15
            : variant === "medium"
              ? 20
              : variant === "large"
                ? 12
                : 15,
      alignItems: "center",
      justifyContent: "center",
      opacity: disabled ? 0.5 : 1,
      backgroundColor: variant === "tonal" ? "transparent" : buttonColor,
      borderWidth: variant === "tonal" ? 2 : 0,
      borderColor,
    };
  };

  const getButtonTextStyles = (): TextStyle => {
    return {
      fontSize: getFontSizeForSize(),
      fontWeight: "600",
      fontFamily: variant === "tonal" ? "BarlowRegular" : "RobotoMedium",
      letterSpacing: 0.3,
      textAlign: "center",
      color: buttonTextColor,
    };
  };

  return (
      <TouchableOpacity
        onPress={onPress}
        disabled={disabled || loading}
        style={[getButtonStyles(), buttonStyles, { borderColor }]}
        activeOpacity={0.7}
        {...props}
      >
        {loading ? (
          <ActivityIndicator size="small" color={buttonTextColor} />
        ) : (
          <Text
            style={[getButtonTextStyles(), textStyles, { color: textColor }]}
          >
            {title}
          </Text>
        )}
      </TouchableOpacity>
  );
};

export default StyledButton;
