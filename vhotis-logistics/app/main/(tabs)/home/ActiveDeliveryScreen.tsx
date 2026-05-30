import React, { useCallback, useEffect, useRef, useState } from "react";
import { ActivityIndicator, Platform, Pressable, StyleSheet, View } from "react-native";
import { router } from "expo-router";
import { AppleMaps, GoogleMaps } from "expo-maps";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useDashboard } from "@/app/hook/useDashboard";
import { useActiveDelivery } from "@/app/hook/useActiveDelivery";
import ActiveDeliverySheet from "@/app/components/delivery/ActiveDeliverySheet";
import DeliveryCodeModal from "@/app/components/orders/DeliveryCodeModal";
import DeliveryProofModal from "@/app/components/orders/DeliveryProofModal";
import StyledText from "@/app/components/helpers/others/StyledText";
import { useAppSelector } from "@/app/store/store";

export default function ActiveDeliveryScreen() {
  const isOnline = useAppSelector((s) => s.auth.status === "online");
  const [showCodeModal, setShowCodeModal] = useState(false);
  const [showProofModal, setShowProofModal] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);

  const dashboard = useDashboard();
  const {
    routePolyline,
    routeInfo,
    clearRoute,
    recenterMap,
    appleMapRef,
    googleMapRef,
    initialCameraPosition,
    onMapLoaded,
    getAppleMapMarkers,
    getGoogleMapMarkers,
    setIsUserInteracting,
    userInteractionTimeoutRef,
    setMultipleDestinations,
    moveToNextLocation,
    routeToLocation,
    activeFullOrder,
  } = dashboard;

  const delivery = useActiveDelivery();
  const {
    activeOrder,
    loading,
    restoreActiveOrder,
    stepAction,
    nearTarget,
    openExternalNavigation,
  } = delivery;

  const [isHydrating, setIsHydrating] = useState(!activeOrder);
  const hasOpenedResumeModalRef = useRef(false);

  const syncRouteForOrder = useCallback(async () => {
    if (!activeOrder) return;

    const uniquePickups = delivery.uniquePickups;
    const stage = activeOrder.current_stage ?? "enroute_pickup";

    if (stage === "enroute_delivery" || stage === "at_delivery") {
      await routeToLocation(activeOrder.delivery_location);
      return;
    }

    if (activeFullOrder?.id === activeOrder.id && routeInfo) {
      return;
    }

    if (uniquePickups.length > 0) {
      await setMultipleDestinations(
        activeOrder,
        uniquePickups,
        activeOrder.delivery_location
      );
    }
  }, [
    activeOrder,
    activeFullOrder?.id,
    delivery.uniquePickups,
    routeInfo,
    routeToLocation,
    setMultipleDestinations,
  ]);

  useEffect(() => {
    let cancelled = false;

    const hydrate = async () => {
      if (activeOrder) {
        setIsHydrating(false);
        void syncRouteForOrder();
        return;
      }
      if (loading) {
        return;
      }

      setIsHydrating(true);
      const restored = await restoreActiveOrder();
      if (cancelled) {
        return;
      }

      if (!restored) {
        setIsHydrating(false);
        router.replace("/main/(tabs)/home/DashboardScreen");
        return;
      }

      setIsHydrating(false);
      void syncRouteForOrder();
    };

    void hydrate();
    return () => {
      cancelled = true;
    };
  }, [activeOrder?.id, activeOrder?.current_stage, loading, restoreActiveOrder]);

  useEffect(() => {
    if (!activeOrder || hasOpenedResumeModalRef.current) {
      return;
    }
    if (activeOrder.current_stage !== "at_delivery") {
      return;
    }
    hasOpenedResumeModalRef.current = true;
    if (activeOrder.delivery_left_at_door || activeOrder.photo_required) {
      setShowProofModal(true);
    } else {
      setShowCodeModal(true);
    }
  }, [activeOrder]);

  const handlePrimaryPress = async () => {
    if (!activeOrder) return;
    setActionLoading(true);
    try {
      const result = await delivery.handlePrimaryAction();
      if (result.openComplete) {
        if (activeOrder.delivery_left_at_door || activeOrder.photo_required) {
          setShowProofModal(true);
        } else {
          setShowCodeModal(true);
        }
        return;
      }
      if (result.afterPickup) {
        await moveToNextLocation();
      }
      if (result.startedDelivery) {
        await routeToLocation(activeOrder.delivery_location);
      }
      if (result.success && !result.afterPickup && !result.startedDelivery) {
        await syncRouteForOrder();
      }
    } finally {
      setActionLoading(false);
    }
  };

  const finishDelivery = useCallback(async () => {
    clearRoute();
    delivery.clearActiveOrder();
    router.replace("/main/(tabs)/home/DashboardScreen");
  }, [clearRoute, delivery]);

  const handleVerificationSuccess = useCallback(async () => {
    await delivery.finalizeDeliveryAfterVerification();
    await finishDelivery();
  }, [delivery, finishDelivery]);

  if (!activeOrder || isHydrating) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#007AFF" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {Platform.OS === "ios" ? (
        <AppleMaps.View
          ref={appleMapRef}
          style={styles.map}
          cameraPosition={initialCameraPosition ?? undefined}
          markers={getAppleMapMarkers()}
          polylines={
            routePolyline.length > 0
              ? [
                  {
                    id: "route",
                    coordinates: routePolyline,
                    color: "#007AFF",
                    width: 4,
                  },
                ]
              : []
          }
          properties={{ isMyLocationEnabled: true, isTrafficEnabled: false }}
          uiSettings={{
            compassEnabled: true,
            myLocationButtonEnabled: false,
            scaleBarEnabled: true,
          }}
          onCameraMove={() => {
            setIsUserInteracting(true);
            if (userInteractionTimeoutRef.current) {
              clearTimeout(userInteractionTimeoutRef.current);
            }
            userInteractionTimeoutRef.current = setTimeout(() => {
              setIsUserInteracting(false);
              userInteractionTimeoutRef.current = null;
            }, 8000);
          }}
        />
      ) : (
        <GoogleMaps.View
          ref={googleMapRef}
          style={styles.map}
          cameraPosition={initialCameraPosition ?? undefined}
          onMapLoaded={onMapLoaded}
          markers={getGoogleMapMarkers()}
          polylines={
            routePolyline.length > 0
              ? [
                  {
                    id: "route",
                    coordinates: routePolyline,
                    color: "#007AFF",
                    width: 10,
                    geodesic: true,
                  },
                ]
              : []
          }
          properties={{ isMyLocationEnabled: true, isTrafficEnabled: false }}
          uiSettings={{
            compassEnabled: true,
            myLocationButtonEnabled: false,
            scaleBarEnabled: true,
          }}
          onCameraMove={() => {
            setIsUserInteracting(true);
            if (userInteractionTimeoutRef.current) {
              clearTimeout(userInteractionTimeoutRef.current);
            }
            userInteractionTimeoutRef.current = setTimeout(() => {
              setIsUserInteracting(false);
              userInteractionTimeoutRef.current = null;
            }, 8000);
          }}
        />
      )}

      <Pressable style={styles.backBtn} onPress={() => router.back()}>
        <MaterialCommunityIcons name="arrow-left" size={24} color="#333" />
      </Pressable>

      <View style={styles.onlineChip}>
        <StyledText variant="labelSmall" style={{ color: isOnline ? "#28A745" : "#666" }}>
          {isOnline ? "Online" : "Offline"}
        </StyledText>
      </View>

      <Pressable style={styles.recenterBtn} onPress={recenterMap}>
        <MaterialCommunityIcons name="crosshairs-gps" size={22} color="#333" />
      </Pressable>

      <ActiveDeliverySheet
        order={activeOrder}
        stepAction={stepAction}
        routeInfo={routeInfo}
        nearTarget={nearTarget}
        isLoading={actionLoading}
        onPrimaryPress={handlePrimaryPress}
        onNavigate={openExternalNavigation}
      />

      <DeliveryCodeModal
        visible={showCodeModal}
        onClose={() => setShowCodeModal(false)}
        orderId={activeOrder.id}
        onVerificationSuccess={handleVerificationSuccess}
        onSubmit={(code) =>
          delivery.handleDeliveryCodeSubmit(activeOrder.id, code)
        }
      />

      <DeliveryProofModal
        visible={showProofModal}
        onClose={() => setShowProofModal(false)}
        orderId={activeOrder.id}
        onSubmit={async (proofData) => {
          const result = await delivery.handleProofSubmit(
            activeOrder.id,
            proofData
          );
          if (result.success) {
            setShowProofModal(false);
            await finishDelivery();
          }
          return result;
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#f5f5f5",
  },
  container: {
    flex: 1,
  },
  map: {
    flex: 1,
  },
  backBtn: {
    position: "absolute",
    top: 48,
    left: 16,
    backgroundColor: "white",
    borderRadius: 24,
    padding: 10,
    elevation: 4,
    shadowColor: "#000",
    shadowOpacity: 0.2,
    shadowRadius: 4,
  },
  onlineChip: {
    position: "absolute",
    top: 48,
    alignSelf: "center",
    left: "35%",
    right: "35%",
    backgroundColor: "white",
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 6,
    alignItems: "center",
  },
  recenterBtn: {
    position: "absolute",
    bottom: "42%",
    right: 16,
    backgroundColor: "white",
    borderRadius: 24,
    padding: 12,
    elevation: 4,
    shadowColor: "#000",
    shadowOpacity: 0.2,
    shadowRadius: 4,
    zIndex: 10,
  },
});
