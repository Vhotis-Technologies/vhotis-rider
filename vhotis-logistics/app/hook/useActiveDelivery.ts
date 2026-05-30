import { useCallback, useMemo } from "react";
import { Linking, Platform } from "react-native";
import {
  OrderInterface,
  OrderStage,
  PickupLocationInterface,
} from "@/app/interfaces/OrderInterfaces";
import { useOrders } from "@/app/hook/useOrders";
import { calculateDistance, isValidCoordinate } from "@/app/utils/maps";
import { useLocation } from "@/app/context/LocationProvider";

function getUniquePickups(order: OrderInterface): PickupLocationInterface[] {
  const byId = new Map<string, PickupLocationInterface>();
  order.items.forEach((item) => {
    const pl = item.pickup_location;
    if (pl?.id) {
      byId.set(pl.id, pl);
    }
  });
  return Array.from(byId.values());
}

function getRemainingPickups(order: OrderInterface): PickupLocationInterface[] {
  const picked = new Set(order.picked_up_items ?? []);
  const locationIds = new Set<string>();
  order.items.forEach((item) => {
    if (!picked.has(item.id) && item.pickup_location?.id) {
      locationIds.add(item.pickup_location.id);
    }
  });
  return getUniquePickups(order).filter(
    (p) => p.id && locationIds.has(p.id)
  );
}

export type DeliveryStepAction = {
  title: string;
  subtitle: string;
  primaryLabel: string;
  primaryDisabled?: boolean;
  showStartDelivery?: boolean;
  showCompleteDelivery?: boolean;
};

export function useActiveDelivery() {
  const { location } = useLocation();
  const orders = useOrders();
  const {
    activeOrder,
    isArrivedAtPickup,
    handleArrivalAtPickup,
    handleConfirmPickup,
    handleStartDelivery,
    handleArrivedAtCustomer,
    handleDeliveryCodeSubmit,
    finalizeDeliveryAfterVerification,
    handleProofSubmit,
    isWithinProximity,
  } = orders;

  const uniquePickups = useMemo(
    () => (activeOrder ? getUniquePickups(activeOrder) : []),
    [activeOrder]
  );

  const remainingPickups = useMemo(
    () => (activeOrder ? getRemainingPickups(activeOrder) : []),
    [activeOrder]
  );

  const currentPickup = remainingPickups[0] ?? null;

  const allPickupsComplete = useMemo(() => {
    if (!activeOrder) return false;
    return (
      activeOrder.items.length > 0 &&
      activeOrder.items.every((item) =>
        (activeOrder.picked_up_items ?? []).includes(item.id)
      )
    );
  }, [activeOrder]);

  const currentTarget = useMemo(() => {
    if (!activeOrder) return null;
    const stage = activeOrder.current_stage ?? "enroute_pickup";
    if (stage === "enroute_delivery" || stage === "at_delivery") {
      return activeOrder.delivery_location;
    }
    if (stage === "picking_up" && activeOrder.current_target_location) {
      return activeOrder.current_target_location;
    }
    return currentPickup;
  }, [activeOrder, currentPickup]);

  const stepAction: DeliveryStepAction = useMemo(() => {
    if (!activeOrder) {
      return {
        title: "No active order",
        subtitle: "",
        primaryLabel: "Back",
      };
    }

    const stage: OrderStage = activeOrder.current_stage ?? "enroute_pickup";

    if (stage === "enroute_pickup" && currentPickup) {
      return {
        title: "Head to pickup",
        subtitle: currentPickup.name,
        primaryLabel: "I've arrived at store",
      };
    }

    if (stage === "picking_up") {
      if (allPickupsComplete) {
        return {
          title: "Pickups complete",
          subtitle: "Ready to deliver to customer",
          primaryLabel: "Start delivery",
          showStartDelivery: true,
        };
      }
      return {
        title: "At pickup",
        subtitle: currentPickup?.name ?? "Confirm items collected",
        primaryLabel: "Confirm pickup",
      };
    }

    if (stage === "enroute_delivery") {
      return {
        title: "Deliver to customer",
        subtitle: activeOrder.delivery_location.name,
        primaryLabel: "I've arrived at customer",
      };
    }

    if (stage === "at_delivery") {
      return {
        title: "Complete delivery",
        subtitle: activeOrder.delivery_location.address,
        primaryLabel: "Complete delivery",
        showCompleteDelivery: true,
      };
    }

    return {
      title: "Active delivery",
      subtitle: activeOrder.main_app_order_id ?? activeOrder.id,
      primaryLabel: "Continue",
    };
  }, [activeOrder, allPickupsComplete, currentPickup]);

  const nearTarget = useMemo(() => {
    if (!location || !currentTarget) return false;
    if (
      !isValidCoordinate(currentTarget.latitude, currentTarget.longitude)
    ) {
      return false;
    }
    const stage = activeOrder?.current_stage;
    const radius =
      stage === "enroute_delivery" || stage === "at_delivery" ? 80 : 120;
    return isWithinProximity(location, currentTarget, radius);
  }, [activeOrder?.current_stage, currentTarget, isWithinProximity, location]);

  const openExternalNavigation = useCallback(() => {
    if (!currentTarget) return;
    const { latitude, longitude } = currentTarget;
    const url = Platform.select({
      ios: `maps://?daddr=${latitude},${longitude}`,
      android: `google.navigation:q=${latitude},${longitude}`,
      default: `https://www.google.com/maps/dir/?api=1&destination=${latitude},${longitude}`,
    });
    if (url) {
      void Linking.openURL(url);
    }
  }, [currentTarget]);

  const handlePrimaryAction = useCallback(async (): Promise<{
    success: boolean;
    openComplete?: boolean;
    afterPickup?: boolean;
    startedDelivery?: boolean;
  }> => {
    if (!activeOrder) return { success: false };

    const stage = activeOrder.current_stage ?? "enroute_pickup";
    const orderId = activeOrder.id;

    if (stage === "enroute_pickup" && currentPickup?.id) {
      const ok = await handleArrivalAtPickup(orderId, currentPickup.id);
      return { success: ok };
    }

    if (stage === "picking_up") {
      if (allPickupsComplete) {
        const ok = await handleStartDelivery(orderId);
        return { success: ok, startedDelivery: ok };
      }
      if (currentPickup?.id) {
        const updated = await handleConfirmPickup(orderId, currentPickup.id);
        return { success: Boolean(updated), afterPickup: true };
      }
    }

    if (stage === "enroute_delivery") {
      const ok = await handleArrivedAtCustomer(orderId);
      return { success: ok };
    }

    if (stage === "at_delivery") {
      return { success: true, openComplete: true };
    }

    return { success: false };
  }, [
    activeOrder,
    allPickupsComplete,
    currentPickup,
    handleArrivalAtPickup,
    handleArrivedAtCustomer,
    handleConfirmPickup,
    handleStartDelivery,
  ]);

  return {
    ...orders,
    uniquePickups,
    remainingPickups,
    currentPickup,
    allPickupsComplete,
    currentTarget,
    stepAction,
    nearTarget,
    openExternalNavigation,
    handlePrimaryAction,
    isArrivedAtPickup,
    handleDeliveryCodeSubmit,
    handleProofSubmit,
  };
}
