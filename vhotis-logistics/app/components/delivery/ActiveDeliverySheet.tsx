import React, { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import StyledText from "@/app/components/helpers/others/StyledText";
import StyledButton from "@/app/components/helpers/buttons/StyledButton";
import { useThemeColor } from "@/hooks/useThemeColor";
import { DeliveryStepAction } from "@/app/hook/useActiveDelivery";
import { RouteInfo } from "@/app/hook/useDashboard";
import OrderDetailsPanel from "./OrderDetailsPanel";
import { OrderInterface } from "@/app/interfaces/OrderInterfaces";

interface ActiveDeliverySheetProps {
  order: OrderInterface;
  stepAction: DeliveryStepAction;
  routeInfo: RouteInfo | null;
  nearTarget: boolean;
  isLoading?: boolean;
  onPrimaryPress: () => void;
  onNavigate: () => void;
  onShowDetails?: () => void;
}

export default function ActiveDeliverySheet({
  order,
  stepAction,
  routeInfo,
  nearTarget,
  isLoading,
  onPrimaryPress,
  onNavigate,
}: ActiveDeliverySheetProps) {
  const cardColor = useThemeColor({}, "cards");
  const textColor = useThemeColor({}, "text");
  const [showDetails, setShowDetails] = useState(false);

  return (
    <View style={[styles.sheet, { backgroundColor: cardColor }]}>
      <View style={styles.handle} />

      <StyledText variant="titleMedium" style={{ color: textColor }}>
        {stepAction.title}
      </StyledText>
      <StyledText variant="bodySmall" style={styles.subtitle}>
        {stepAction.subtitle}
      </StyledText>

      {routeInfo ? (
        <View style={styles.etaRow}>
          <MaterialCommunityIcons name="clock-outline" size={18} color="#007AFF" />
          <StyledText variant="bodyMedium" style={styles.etaText}>
            {routeInfo.duration.text}
          </StyledText>
          <MaterialCommunityIcons
            name="map-marker-distance"
            size={18}
            color="#007AFF"
            style={styles.etaIconGap}
          />
          <StyledText variant="bodyMedium" style={styles.etaText}>
            {routeInfo.distance.text}
          </StyledText>
        </View>
      ) : null}

      {nearTarget ? (
        <StyledText variant="labelSmall" style={styles.nearHint}>
          You are near the destination
        </StyledText>
      ) : null}

      <StyledButton
        title={stepAction.primaryLabel}
        onPress={onPrimaryPress}
        loading={isLoading}
        disabled={stepAction.primaryDisabled}
      />

      <View style={styles.secondaryRow}>
        <Pressable style={styles.secondaryBtn} onPress={onNavigate}>
          <MaterialCommunityIcons name="navigation" size={22} color="#007AFF" />
          <StyledText variant="labelMedium">Navigate</StyledText>
        </Pressable>
        <Pressable
          style={styles.secondaryBtn}
          onPress={() => setShowDetails((v) => !v)}
        >
          <MaterialCommunityIcons
            name="clipboard-list-outline"
            size={22}
            color="#007AFF"
          />
          <StyledText variant="labelMedium">Details</StyledText>
        </Pressable>
      </View>

      {showDetails ? <OrderDetailsPanel order={order} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  sheet: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 28,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 12,
    maxHeight: "80%",
  },
  handle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: "#ccc",
    alignSelf: "center",
    marginBottom: 12,
  },
  subtitle: {
    color: "#666",
    marginTop: 4,
    marginBottom: 12,
  },
  etaRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 12,
  },
  etaText: {
    marginLeft: 6,
  },
  etaIconGap: {
    marginLeft: 16,
  },
  nearHint: {
    color: "#28A745",
    marginBottom: 8,
  },
  secondaryRow: {
    flexDirection: "row",
    justifyContent: "space-around",
    marginTop: 16,
  },
  secondaryBtn: {
    alignItems: "center",
    gap: 4,
  },
});
