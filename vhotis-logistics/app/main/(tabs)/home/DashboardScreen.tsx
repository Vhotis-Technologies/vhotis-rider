import { ActivityIndicator, Alert, Platform, Pressable, StyleSheet, View } from "react-native";
import React, { useEffect, useRef, useState } from "react";
import { router } from "expo-router";
import { useDashboard } from "@/app/hook/useDashboard";
import { AppleMaps, GoogleMaps } from "expo-maps";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useThemeColor } from "@/hooks/useThemeColor";
import OrdersSidePanel from "@/app/components/orders/OrdersSidePanel";
import { useOrders } from "@/app/hook/useOrders";
import ToggleComponent from "@/app/components/helpers/ToggleComponent";
import { useRiderAvailability } from "@/app/hook/useRiderAvailability";
import StyledText from "@/app/components/helpers/others/StyledText";

const DashboardScreen = () => {
  const {
    recenterMap,
    appleMapRef,
    googleMapRef,
    initialCameraPosition,
    onMapLoaded,
    getAppleMapMarkers,
    setIsUserInteracting,
    userInteractionTimeoutRef,
    getGoogleMapMarkers,
  } = useDashboard();

  const { pendingOrders, activeOrder, handleOrderAccept, restoreActiveOrder, dismissStaleActiveDelivery, newOrderNotificationCount } =
    useOrders();

  const { isOnline, hasActiveOrder, isToggling, toggleOnline } =
    useRiderAvailability();

  const cardColor = useThemeColor({}, "cards");
  const iconColor = useThemeColor({}, "icons");

  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isResumingDelivery, setIsResumingDelivery] = useState(false);
  const hasAutoOpenedDeliveryRef = useRef(false);
  const lastNewOrderSignalRef = useRef(0);

  useEffect(() => {
    if (newOrderNotificationCount <= lastNewOrderSignalRef.current) {
      return;
    }
    lastNewOrderSignalRef.current = newOrderNotificationCount;

    if (!hasActiveOrder) {
      setIsMenuOpen(true);
    }
  }, [newOrderNotificationCount, hasActiveOrder]);

  useEffect(() => {
    if (!hasActiveOrder && !activeOrder) {
      hasAutoOpenedDeliveryRef.current = false;
    }
  }, [hasActiveOrder, activeOrder]);

  useEffect(() => {
    if (!activeOrder?.id || hasAutoOpenedDeliveryRef.current) {
      return;
    }
    hasAutoOpenedDeliveryRef.current = true;
    router.push("/main/(tabs)/home/ActiveDeliveryScreen");
  }, [activeOrder?.id]);

  const handleContinueDelivery = async () => {
    if (isResumingDelivery) return;
    setIsResumingDelivery(true);
    try {
      const order =
        activeOrder ?? (await restoreActiveOrder());
      if (order) {
        router.push("/main/(tabs)/home/ActiveDeliveryScreen");
        return;
      }
      await dismissStaleActiveDelivery();
      Alert.alert(
        "Could not resume delivery",
        "Your active order could not be loaded. You can accept new orders from the menu."
      );
    } finally {
      setIsResumingDelivery(false);
    }
  };

  const handleOrderPress = async (order_id: string) => {
    const order = await handleOrderAccept(order_id);
    if (order) {
      setIsMenuOpen(false);
      router.push("/main/(tabs)/home/ActiveDeliveryScreen");
    }
  };

  const onCameraMove = () => {
    setIsUserInteracting(true);
    if (userInteractionTimeoutRef.current) {
      clearTimeout(userInteractionTimeoutRef.current);
    }
    userInteractionTimeoutRef.current = setTimeout(() => {
      setIsUserInteracting(false);
      userInteractionTimeoutRef.current = null;
    }, 8000);
  };

  return (
    <View style={styles.mapContainer}>
      {Platform.OS === "ios" ? (
        <AppleMaps.View
          ref={appleMapRef}
          style={styles.map}
          cameraPosition={initialCameraPosition ?? undefined}
          markers={getAppleMapMarkers()}
          properties={{
            isMyLocationEnabled: true,
            isTrafficEnabled: false,
          }}
          uiSettings={{
            compassEnabled: true,
            myLocationButtonEnabled: true,
            scaleBarEnabled: true,
          }}
          onCameraMove={onCameraMove}
        />
      ) : (
        <GoogleMaps.View
          ref={googleMapRef}
          style={styles.map}
          cameraPosition={initialCameraPosition ?? undefined}
          onMapLoaded={onMapLoaded}
          markers={getGoogleMapMarkers()}
          properties={{
            isMyLocationEnabled: true,
            isTrafficEnabled: false,
            isBuildingEnabled: true,
          }}
          uiSettings={{
            compassEnabled: true,
            myLocationButtonEnabled: true,
            scaleBarEnabled: true,
            zoomControlsEnabled: true,
            scrollGesturesEnabled: true,
            zoomGesturesEnabled: true,
            rotationGesturesEnabled: true,
          }}
          onCameraMove={onCameraMove}
        />
      )}

      <View style={[styles.availabilityCard, { backgroundColor: cardColor }]}>
        <View style={styles.availabilityHeader}>
          <StyledText
            variant="titleMedium"
            style={{ color: isOnline ? "#28A745" : "#666" }}
          >
            {isOnline ? "You're online" : "You're offline"}
          </StyledText>
          <StyledText variant="bodySmall" style={styles.availabilityHint}>
            {hasActiveOrder
              ? "Active delivery in progress — open delivery screen to continue"
              : isOnline
                ? "Your location is shared for new delivery assignments"
                : "Go online to receive delivery assignments near you"}
          </StyledText>
        </View>
        {hasActiveOrder && (
          <Pressable
            style={[styles.resumeBtn, isResumingDelivery && styles.resumeBtnDisabled]}
            onPress={handleContinueDelivery}
            disabled={isResumingDelivery}
          >
            {isResumingDelivery ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <StyledText variant="labelLarge" style={{ color: "#fff" }}>
                Continue delivery
              </StyledText>
            )}
          </Pressable>
        )}
        <ToggleComponent
          label={isOnline ? "Online" : "Offline"}
          value={isOnline}
          onValueChange={toggleOnline}
          disabled={isToggling || hasActiveOrder}
        />
      </View>

      <Pressable
        style={styles.menuIcon}
        onPress={() => setIsMenuOpen(!isMenuOpen)}
      >
        <MaterialCommunityIcons name="menu" size={24} color={iconColor} />
      </Pressable>

      <OrdersSidePanel
        visible={isMenuOpen}
        onClose={() => setIsMenuOpen(false)}
        orders={pendingOrders}
        onOrderPress={handleOrderPress}
      />

      <Pressable style={styles.recenterBtn} onPress={recenterMap}>
        <MaterialCommunityIcons name="crosshairs-gps" size={22} color="#333" />
      </Pressable>
    </View>
  );
};

export default DashboardScreen;

const styles = StyleSheet.create({
  mapContainer: {
    flex: 1,
  },
  map: {
    flex: 1,
  },
  menuIcon: {
    position: "absolute",
    top:10,
    left: 10,
    borderRadius: 20,
    padding: 12,
    zIndex: 1000,
  },
  availabilityCard: {
    position: "absolute",
    bottom: 24,
    left: 20,
    right: 20,
    borderRadius: 12,
    padding: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 5,
    zIndex: 1000,
  },
  availabilityHeader: {
    marginBottom: 12,
  },
  availabilityHint: {
    color: "#666",
    marginTop: 4,
  },
  resumeBtn: {
    backgroundColor: "#007AFF",
    borderRadius: 8,
    paddingVertical: 12,
    alignItems: "center",
    marginBottom: 12,
    minHeight: 44,
    justifyContent: "center",
  },
  resumeBtnDisabled: {
    opacity: 0.7,
  },
  recenterBtn: {
    position: "absolute",
    bottom: 120,
    right: 20,
    backgroundColor: "white",
    borderRadius: 24,
    padding: 12,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 5,
    zIndex: 1000,
  },
});
