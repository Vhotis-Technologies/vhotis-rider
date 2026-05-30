import React, { useMemo, useState } from "react";
import { View, StyleSheet, Pressable } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import StyledText from "@/app/components/helpers/others/StyledText";
import { useThemeColor } from "@/hooks/useThemeColor";
import { useThemeContext } from "@/app/context/ThemeProvider";
import ToggleComponent from "@/app/components/helpers/ToggleComponent";

const ThemeSettings = () => {
  const { theme, setTheme, currentTheme } = useThemeContext();
  const background = useThemeColor({}, "background");
  const border = useThemeColor({}, "borders");
  const icon = useThemeColor({}, "icons");

  const [useSystem, setUseSystem] = useState(theme === "system");

  const selectTheme = (mode: "light" | "dark") => {
    setTheme(mode);
    setUseSystem(false);
  };

  const onToggleSystem = (value: boolean) => {
    setUseSystem(value);
    setTheme(value ? "system" : currentTheme);
  };

  const Option = ({
    mode,
    label,
  }: {
    mode: "light" | "dark";
    label: string;
  }) => {
    const selected = !useSystem && currentTheme === mode;
    return (
      <Pressable
        style={[styles.option, { borderColor: selected ? icon : border }]}
        disabled={useSystem}
        onPress={() => selectTheme(mode)}
      >
        <MaterialCommunityIcons
          name={mode === "light" ? "white-balance-sunny" : "weather-night"}
          size={22}
          color={icon}
        />
        <StyledText variant="labelLarge" style={{ marginLeft: 10 }}>
          {label}
        </StyledText>
        {selected && (
          <MaterialCommunityIcons
            name="check-circle"
            size={20}
            color={icon}
            style={{ marginLeft: "auto" }}
          />
        )}
      </Pressable>
    );
  };

  return (
    <View style={[styles.container, { backgroundColor: background }]}>
      <View style={styles.header}>
        <StyledText variant="headlineSmall">Theme</StyledText>
        <StyledText variant="labelSmall" style={{ marginTop: 6 }}>
          Current: {currentTheme}
        </StyledText>
      </View>

      <View style={[styles.row, styles.card, { borderColor: border }]}>
        <StyledText variant="labelLarge" style={{ marginRight: 12 }}>
          Use device theme
        </StyledText>
        <ToggleComponent
          label="System"
          value={useSystem}
          onValueChange={onToggleSystem}
          size="large"
        />
      </View>

      <View style={[styles.card, { borderColor: border }]}>
        <StyledText variant="labelMedium" style={{ marginBottom: 10 }}>
          Choose manually
        </StyledText>
        <Option mode="light" label="Light" />
        <Option mode="dark" label="Dark" />
      </View>
    </View>
  );
};

export default ThemeSettings;

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { paddingHorizontal: 16, paddingTop: 16, paddingBottom: 8 },
  row: { flexDirection: "row", alignItems: "center" },
  card: {
    marginHorizontal: 16,
    marginTop: 12,
    borderRadius: 12,
    borderWidth: 1,
    padding: 12,
  },
  option: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderRadius: 10,
    borderWidth: 1,
    marginBottom: 10,
  },
});
