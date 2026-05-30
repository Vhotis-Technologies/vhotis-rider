import { Dimensions, Pressable, StyleSheet, Text, View } from "react-native";
import React, { useState } from "react";
import { EarningChartData } from "@/app/interfaces/EarningsInterface";
import { useThemeContext } from "@/app/context/ThemeProvider";
import { formatCurrency } from "@/app/utils/formatters";

const EarningChartcomponent = ({
  data,
  barContainerWidth,
  width,
  height,
}: {
  data: EarningChartData[];
  barContainerWidth: number;
  width?: number;
  height?: number;
}) => {
  const { currentTheme } = useThemeContext();
  const [selectedBar, setSelectedBar] = useState<EarningChartData | null>(null);
  const [showTooltip, setShowTooltip] = useState(false);

  // Find the maximum value for scaling
  const maxValue = Math.max(...data.map((item) => item.value));

  // Calculate bar width based on container width
  const barWidth = (barContainerWidth / data.length) * 0.7; // 70% of available space per bar

  // Use provided dimensions or fallback to defaults
  const containerWidth = width || barContainerWidth;
  const containerHeight = height || 100;

  const handleBarPress = (item: EarningChartData) => {
    setSelectedBar(item);
    setShowTooltip(true);
  };

  const closeTooltip = () => {
    setShowTooltip(false);
    setSelectedBar(null);
  };

  return (
    <View
      style={[
        styles.maincontainer,
        { width: containerWidth, height: containerHeight },
      ]}
    >
      <Pressable style={styles.chartContainer} onPress={closeTooltip}>
        {/* Bars */}
        <View style={styles.barsContainer}>
          {data.map((item, index) => {
            const barHeight = (item.value / maxValue) * (containerHeight - 40); // Subtract space for labels
            return (
              <Pressable
                key={index}
                style={styles.barWrapper}
                onPress={(e) => {
                  e.stopPropagation();
                  handleBarPress(item);
                }}
              >
                <View
                  style={[
                    styles.bar,
                    {
                      height: barHeight,
                      width: barWidth,
                      backgroundColor:
                        currentTheme === "dark" ? "white" : "#333333",
                    },
                  ]}
                />
                <Text
                  style={[
                    styles.label,
                    { color: currentTheme === "dark" ? "white" : "#333333" },
                  ]}
                >
                  {item.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {/* Tooltip */}
        {showTooltip && selectedBar && (
          <View style={styles.tooltipContainer}>
            <View
              style={[
                styles.tooltip,
                {
                  backgroundColor:
                    currentTheme === "dark"
                      ? "rgba(255,255,255,0.9)"
                      : "rgba(0,0,0,0.8)",
                },
              ]}
            >
              <Text
                style={[
                  styles.tooltipText,
                  { color: currentTheme === "dark" ? "black" : "white" },
                ]}
              >
                {formatCurrency(selectedBar.value)}
              </Text>
            </View>
          </View>
        )}
      </Pressable>
    </View>
  );
};

export default EarningChartcomponent;

const styles = StyleSheet.create({
  maincontainer: {
    flex: 1,
    padding: 10,
  },
  chartContainer: {
    flex: 1, 
  },
  barsContainer: {
    flex: 1,
    flexDirection: "row",
    alignItems: "flex-end",
  },
  barWrapper: {
    alignItems: "center",
    flex: 1,
  },
  bar: {
    borderTopLeftRadius: 8,
    borderTopRightRadius: 8,
    borderRadius: 4,
  },
  label: {
    marginTop: 8,
    fontSize: 12,
  },
  tooltipContainer: {
    position: "absolute",
    top: 10,
    left: 0,
    right: 0,
    alignItems: "center",
    zIndex: 1000,
  },
  tooltip: {
    padding: 8,
    borderRadius: 6,
    shadowColor: "#000",
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  tooltipText: {
    fontSize: 14,
    fontWeight: "600",
  },
});
