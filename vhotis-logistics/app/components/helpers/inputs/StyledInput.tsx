import React from "react";
import {
  TextInput,
  View,
  StyleSheet,
  TextInputProps,
  Platform,
} from "react-native";
import { Text } from "react-native-paper";
import { useThemeColor } from "@/hooks/useThemeColor";
import StyledText from "../others/StyledText";

interface StyledTextInputProps extends TextInputProps {
  label?: string;
  info?: string;
  error?: string;
}

const StyledInput: React.FC<StyledTextInputProps> = ({
  label,
  info,
  style,
  error,
  ...props
}) => {
  const textColor = useThemeColor({}, "text");
  const borderColor = useThemeColor({}, "borders");
  const errorColor = useThemeColor({}, "error");
  const [isFocused, setIsFocused] = React.useState(false);
  return (
    <View style={styles.container}>
      {label && (
        <Text
          variant={Platform.OS === "web" ? "labelLarge" : "labelMedium"}
          style={[styles.label, { color: textColor }]}
        >
          {label}
        </Text>
      )}
      <TextInput
        style={[
          styles.input,
          error && styles.errorInput,
          style,
          {
            borderColor: borderColor,
            borderWidth: 1,
            backgroundColor: "white",
          },
        ]}
        placeholderTextColor="#999999"
        {...props}
      />
      {error && (
        <Text
          variant={Platform.OS === "web" ? "bodyMedium" : "bodySmall"}
          style={[styles.error, { color: errorColor }]}
        >
          {error}
        </Text>
      )}
      {info && (
        <Text
          variant={Platform.OS === "web" ? "bodyMedium" : "bodySmall"}
          style={[styles.info, { color: textColor }]}
        >
          {info}
        </Text>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginBottom: 10,
  },
  label: {
    padding: 5,
  },
  input: {
    padding: 10,
    borderRadius: 15,
    fontFamily: "BarlowRegular",
    fontSize: 14,
    color: "black",
  },
  info: {
    paddingTop: 1,
    paddingBottom: 10,
    paddingStart: 10,
    fontSize: 11,
    color: "#666",
  },
  error: {
    paddingTop: 1,
    paddingBottom: 10,
    paddingStart: 10,
    fontSize: 11,
  },
  errorInput: {
    borderColor: "red",
    borderWidth: 1,
  },
});

export default StyledInput;
