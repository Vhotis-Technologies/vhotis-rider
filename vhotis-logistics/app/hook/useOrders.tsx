import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import type { OrderStage } from "@/app/interfaces/OrderInterfaces";
import {
  OrderInterface,
  PickupLocationInterface,
  DeliveryLocationInterface,
} from "@/app/interfaces/OrderInterfaces";
import {
  useGetOrdersQuery,
  useSendOrderConfirmationMutation,
  useConfirmOrderPickupMutation,
  useConfirmOrderDeliveryCodeMutation,
  useSubmitProofOfDeliveryMutation,
  useLazyGetVerificationStatusQuery,
} from "@/app/store/apis/orderApi";
import { calculateDistance } from "@/app/utils/maps";
import { useLocation } from "@/app/context/LocationProvider";
import { useSnackbar } from "@/app/context/SnackbarContext";
import { useLazyGetRiderAvailabilityQuery } from "@/app/store/apis/locationApi";
import { useAppDispatch, useAppSelector } from "@/app/store/store";
import { setRiderAvailabilityState } from "@/app/store/slices/authSlice";
import { saveRiderAvailabilityToStorage } from "@/app/utils/authenticationUtils";
import {
  findInProgressOrder,
  toActiveOrder,
} from "@/app/utils/activeOrderRestore";
import { router } from "expo-router";

type OrdersContextValue = ReturnType<typeof useOrdersInternal>;

const OrdersContext = createContext<OrdersContextValue | null>(null);

export function OrdersProvider({ children }: { children: React.ReactNode }) {
  const value = useOrdersInternal();
  return (
    <OrdersContext.Provider value={value}>{children}</OrdersContext.Provider>
  );
}

export function useOrders(): OrdersContextValue {
  const context = useContext(OrdersContext);
  if (!context) {
    throw new Error("useOrders must be used within an OrdersProvider");
  }
  return context;
}

const DUMMY_PENDING_ORDERS: OrderInterface[] = [
  {
    id: "ord_001",
    status: "pending",
    created_at: new Date().toISOString(),
    delivery_location: {
      id: "dl_001",
      name: "Kwame Nkrumah Circle",
      address: "Kwame Nkrumah Interchange, Accra",
      latitude: 5.5608,
      longitude: -0.2056,
      instructions: "Meet at the pedestrian bridge entrance.",
    },
    items: [
      {
        id: "it_1",
        name: "Small Parcel",
        quantity: 1,
        weight: 1.0,
        pickup_location: {
          id: "pl_001",
          name: "Vhotis Hub - East Side",
          address: "12 East Street, Accra",
          latitude: 5.603716,
          longitude: -0.18701,
        },
      },
      {
        id: "it_2",
        name: "Documents",
        quantity: 2,
        weight: 0.5,
        pickup_location: {
          id: "pl_002",
          name: "Osu Post Office",
          address: "Oxford Street, Osu",
          latitude: 5.5605,
          longitude: -0.1738,
        },
      },
      {
        id: "it_3",
        name: "Large Parcel",
        quantity: 2,
        weight: 0.5,
        pickup_location: {
          id: "pl_002",
          name: "Osu Post Office",
          address: "Oxford Street, Osu",
          latitude: 5.5605,
          longitude: -0.1738,
        },
      },
    ],
    distance_meters: 6200,
    duration_seconds: 900,
    delivery_fee: 18,
  },
  {
    id: "ord_002",
    status: "pending",
    created_at: new Date(Date.now() - 10 * 60 * 1000).toISOString(),
    delivery_location: {
      id: "dl_002",
      name: "Labone Coffee Shop",
      address: "Labone, Accra",
      latitude: 5.5761,
      longitude: -0.1712,
    },
    items: [
      {
        id: "it_3",
        name: "Food Package",
        quantity: 1,
        weight: 1.0,
        pickup_location: {
          id: "pl_003",
          name: "Osu Mall",
          address: "Oxford Street, Osu",
          latitude: 5.5605,
          longitude: -0.1738,
        },
      },
      {
        id: "it_4",
        name: "Cake Box",
        quantity: 1,
        weight: 2.5,
        pickup_location: {
          id: "pl_003",
          name: "Osu Mall",
          address: "Oxford Street, Osu",
          latitude: 5.5605,
          longitude: -0.1738,
        },
      },
    ],
    distance_meters: 3100,
    duration_seconds: 520,
    delivery_fee: 12,
  },
];

function useOrdersInternal() {
  const dispatch = useAppDispatch();
  const isOnline = useAppSelector((state) => state.auth.status === "online");
  const hasActiveOrderFlag = useAppSelector((state) => state.auth.hasActiveOrder);
  const [activeOrder, setActiveOrder] = useState<OrderInterface | null>(null);
  const [isArrivedAtPickup, setIsArrivedAtPickup] = useState(false);
  const [newOrderNotificationCount, setNewOrderNotificationCount] = useState(0);
  const isHandlingNewOrderRef = useRef(false);
  const isRestoringRef = useRef(false);
  const restoreAttemptedForFlagRef = useRef(false);
  const locationCoordsRef = useRef<{ latitude: number; longitude: number } | null>(
    null
  );
  const ordersRef = useRef<OrderInterface[]>([]);
  const loadingRef = useRef(false);
  const hasActiveOrderFlagRef = useRef(hasActiveOrderFlag);
  const activeOrderRef = useRef<OrderInterface | null>(null);
  const isOnlineRef = useRef(isOnline);

  const { location } = useLocation();
  const { showSnackbar, showSnackbarWithConfig } = useSnackbar();
  const [fetchAvailability] = useLazyGetRiderAvailabilityQuery();

  /* Fetch orders from API */
  const {
    data: ordersData,
    isLoading: loading,
    error: queryError,
    refetch: refetchOrders,
  } = useGetOrdersQuery();

  const orders = ordersData || [];
  const error = queryError ? "Failed to fetch orders" : null;

  useEffect(() => {
    ordersRef.current = orders;
  }, [orders]);

  useEffect(() => {
    loadingRef.current = loading;
  }, [loading]);

  useEffect(() => {
    hasActiveOrderFlagRef.current = hasActiveOrderFlag;
  }, [hasActiveOrderFlag]);

  useEffect(() => {
    activeOrderRef.current = activeOrder;
  }, [activeOrder]);

  useEffect(() => {
    isOnlineRef.current = isOnline;
  }, [isOnline]);

  useEffect(() => {
    if (location) {
      locationCoordsRef.current = {
        latitude: location.latitude,
        longitude: location.longitude,
      };
    }
  }, [location?.latitude, location?.longitude]);

  useEffect(() => {
    if (hasActiveOrderFlag) {
      restoreAttemptedForFlagRef.current = false;
    }
  }, [hasActiveOrderFlag]);

  const applyAvailabilityState = useCallback(
    async (online: boolean, hasActiveOrder: boolean) => {
      dispatch(
        setRiderAvailabilityState({
          online,
          hasActiveOrder,
        })
      );
      await saveRiderAvailabilityToStorage(online, hasActiveOrder);
    },
    [dispatch]
  );

  const clearActiveDeliveryState = useCallback(async () => {
    setActiveOrder(null);
    setIsArrivedAtPickup(false);
    await applyAvailabilityState(isOnlineRef.current, false);
  }, [applyAvailabilityState]);

  const refreshAvailabilityState = useCallback(async () => {
    try {
      const coords = locationCoordsRef.current;
      const result = await fetchAvailability(
        coords
          ? { latitude: coords.latitude, longitude: coords.longitude }
          : undefined
      ).unwrap();
      await applyAvailabilityState(
        Boolean(result.online),
        Boolean(result.has_active_order)
      );
    } catch (syncError) {
      console.warn("Failed to refresh availability after delivery:", syncError);
    }
  }, [applyAvailabilityState, fetchAvailability]);

  /* Import the api hooks here */
  const [
    confirmOrderPickup,
    {
      isLoading: isConfirmingOrderPickup,
      isSuccess: isOrderPickupConfirmed,
      isError: isOrderPickupError,
    },
  ] = useConfirmOrderPickupMutation();
  const [
    confirmOrderDeliveryCode,
    {
      isLoading: isConfirmingOrderDeliveryCode,
      isSuccess: isOrderDeliveryCodeConfirmed,
      isError: isOrderDeliveryCodeError,
    },
  ] = useConfirmOrderDeliveryCodeMutation();
  const [
    sendOrderConfirmation,
    {
      isLoading: isSendingOrderConfirmation,
      isSuccess: isOrderConfirmationSent,
      isError: isOrderConfirmationError,
    },
  ] = useSendOrderConfirmationMutation();
  const [submitProofOfDelivery] = useSubmitProofOfDeliveryMutation();

  const pendingOrders = useMemo(() => {
    return orders
      .filter((o) => o.status === "pending")
      .sort((a, b) => {
        const aPriority = Boolean(a.is_priority);
        const bPriority = Boolean(b.is_priority);
        if (aPriority !== bPriority) {
          return aPriority ? -1 : 1;
        }
        return (
          new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
        );
      });
  }, [orders]);

  const restoreActiveOrder = useCallback(async (): Promise<OrderInterface | null> => {
    if (activeOrderRef.current) {
      return activeOrderRef.current;
    }
    if (isRestoringRef.current) {
      return null;
    }

    isRestoringRef.current = true;
    try {
      let orderList = ordersRef.current;
      if (!loadingRef.current && orderList.length === 0) {
        const refetched = await refetchOrders();
        orderList = refetched.data ?? [];
        ordersRef.current = orderList;
      }

      let inProgress = findInProgressOrder(orderList);

      if (!inProgress && hasActiveOrderFlagRef.current) {
        try {
          const coords = locationCoordsRef.current;
          const availability = await fetchAvailability(
            coords
              ? { latitude: coords.latitude, longitude: coords.longitude }
              : undefined
          ).unwrap();

          await applyAvailabilityState(
            Boolean(availability.online),
            Boolean(availability.has_active_order)
          );

          if (!availability.has_active_order) {
            return null;
          }

          if (availability.active_order_id) {
            inProgress = findInProgressOrder(
              orderList,
              availability.active_order_id
            );
            if (!inProgress) {
              const refetched = await refetchOrders();
              orderList = refetched.data ?? [];
              ordersRef.current = orderList;
              inProgress = findInProgressOrder(
                orderList,
                availability.active_order_id
              );
            }

            if (!inProgress) {
              await applyAvailabilityState(Boolean(availability.online), false);
              return null;
            }
          }
        } catch (syncError) {
          console.warn(
            "Failed to resolve active order from availability:",
            syncError
          );
        }
      }

      if (!inProgress) {
        if (hasActiveOrderFlagRef.current) {
          await clearActiveDeliveryState();
        }
        return null;
      }

      const hydrated = toActiveOrder(inProgress);
      setActiveOrder(hydrated);
      return hydrated;
    } finally {
      isRestoringRef.current = false;
    }
  }, [
    applyAvailabilityState,
    clearActiveDeliveryState,
    fetchAvailability,
    refetchOrders,
  ]);

  const dismissStaleActiveDelivery = useCallback(async () => {
    restoreAttemptedForFlagRef.current = true;
    await clearActiveDeliveryState();
    await refetchOrders();
  }, [clearActiveDeliveryState, refetchOrders]);

  useEffect(() => {
    if (activeOrder || loading || !hasActiveOrderFlag) {
      return;
    }
    if (restoreAttemptedForFlagRef.current) {
      return;
    }
    restoreAttemptedForFlagRef.current = true;
    void restoreActiveOrder();
  }, [activeOrder, hasActiveOrderFlag, loading, restoreActiveOrder]);

  /**
   * Helper function to check proximity to a location
   */
  const isWithinProximity = useCallback(
    (
      currentLocation: { latitude: number; longitude: number },
      targetLocation: { latitude: number; longitude: number },
      radiusMeters: number
    ): boolean => {
      const distanceKm = calculateDistance(
        currentLocation.latitude,
        currentLocation.longitude,
        targetLocation.latitude,
        targetLocation.longitude
      );
      const distanceMeters = distanceKm * 1000;
      return distanceMeters <= radiusMeters;
    },
    []
  );

  /**
   * Accept an order - sends notification to sellers that rider is enroute
   */
  const handleOrderAccept = useCallback(
    async (order_id: string) => {
      try {
        const order = orders.find((o) => o.id === order_id);
        if (!order) {
          showSnackbarWithConfig({
            message: "Order not found",
            type: "error",
            duration: 1000,
          });
          return null;
        }

        const result = await sendOrderConfirmation({
          order_id,
          status: "enroute_pickup",
        }).unwrap();

        if (result.success) {
          const updatedOrder: OrderInterface = {
            ...order,
            current_stage: "enroute_pickup",
            picked_up_items: [],
          };
          setActiveOrder(updatedOrder);
          await refreshAvailabilityState();
          showSnackbarWithConfig({
            message: "Order accepted! Sellers have been notified.",
            type: "success",
            duration: 2000,
          });
          return updatedOrder;
        }
        return null;
      } catch (error) {
        console.error("Error accepting order:", error);
        showSnackbarWithConfig({
          message: "Failed to accept order",
          type: "error",
          duration: 1000,
        });
        return null;
      }
    },
    [orders, refreshAvailabilityState, sendOrderConfirmation, showSnackbarWithConfig]
  );

  const updateOrderStage = useCallback(
    async (order_id: string, status: string) => {
      const result = await sendOrderConfirmation({ order_id, status }).unwrap();
      return result.success;
    },
    [sendOrderConfirmation]
  );

  /**
   * Mark arrival at pickup location
   */
  const handleArrivalAtPickup = useCallback(
    async (order_id: string, pickup_location_id: string) => {
      try {
        if (activeOrder?.id !== order_id) {
          showSnackbarWithConfig({
            message: "No active order",
            type: "error",
            duration: 1000,
          });
          return false;
        }

        const pickupLocation = activeOrder.items.find(
          (item) => item.pickup_location.id === pickup_location_id
        )?.pickup_location;

        if (!pickupLocation) {
          showSnackbarWithConfig({
            message: "Pickup location not found",
            type: "error",
            duration: 1000,
          });
          return false;
        }

        const ok = await updateOrderStage(order_id, "picking_up");
        if (!ok) {
          showSnackbarWithConfig({
            message: "Failed to update status",
            type: "error",
            duration: 1000,
          });
          return false;
        }

        setIsArrivedAtPickup(true);
        setActiveOrder({
          ...activeOrder,
          current_stage: "picking_up",
          current_target_location: pickupLocation,
        });
        showSnackbarWithConfig({
          message: "Arrived at pickup location",
          type: "info",
          duration: 1000,
        });
        return true;
      } catch (error) {
        console.error("Error marking arrival:", error);
        showSnackbarWithConfig({
          message: "Failed to mark arrival",
          type: "error",
          duration: 1000,
        });
        return false;
      }
    },
    [activeOrder, showSnackbarWithConfig, updateOrderStage]
  );

  const handleStartDelivery = useCallback(
    async (order_id: string) => {
      if (activeOrder?.id !== order_id) return false;
      try {
        const ok = await updateOrderStage(order_id, "enroute_delivery");
        if (!ok) {
          showSnackbarWithConfig({
            message: "Failed to start delivery",
            type: "error",
            duration: 1000,
          });
          return false;
        }
        setActiveOrder({
          ...activeOrder,
          status: "picked_up",
          current_stage: "enroute_delivery",
          current_target_location: activeOrder.delivery_location,
        });
        setIsArrivedAtPickup(false);
        showSnackbarWithConfig({
          message: "Heading to customer",
          type: "success",
          duration: 1500,
        });
        return true;
      } catch (error) {
        console.error("Error starting delivery:", error);
        return false;
      }
    },
    [activeOrder, showSnackbarWithConfig, updateOrderStage]
  );

  const handleArrivedAtCustomer = useCallback(
    async (order_id: string) => {
      if (activeOrder?.id !== order_id) return false;
      try {
        const ok = await updateOrderStage(order_id, "at_delivery");
        if (!ok) {
          showSnackbarWithConfig({
            message: "Failed to update status",
            type: "error",
            duration: 1000,
          });
          return false;
        }
        setActiveOrder({
          ...activeOrder,
          current_stage: "at_delivery",
          current_target_location: activeOrder.delivery_location,
        });
        showSnackbarWithConfig({
          message: "Arrived at delivery location",
          type: "info",
          duration: 1000,
        });
        return true;
      } catch (error) {
        console.error("Error marking arrival at customer:", error);
        return false;
      }
    },
    [activeOrder, showSnackbarWithConfig, updateOrderStage]
  );

  /**
   * Confirm pickup at location - updates server and local state
   */
  const handleConfirmPickup = useCallback(
    async (order_id: string, pickup_location_id: string) => {
      try {
        if (activeOrder?.id !== order_id) {
          showSnackbarWithConfig({
            message: "No active order",
            type: "error",
            duration: 1000,
          });
          return null;
        }

        const result = await confirmOrderPickup({ order_id }).unwrap();

        if (result.success) {
          const itemsAtLocation = activeOrder.items.filter(
            (item) => item.pickup_location.id === pickup_location_id
          );
          const itemIds = itemsAtLocation.map((item) => item.id);
          const updatedPickedUpItems = [
            ...(activeOrder.picked_up_items || []),
            ...itemIds,
          ];

          const allItemIds = activeOrder.items.map((item) => item.id);
          const allPicked =
            allItemIds.length > 0 &&
            allItemIds.every((id) => updatedPickedUpItems.includes(id));

          const updatedOrder: OrderInterface = {
            ...activeOrder,
            picked_up_items: updatedPickedUpItems,
            current_stage: allPicked ? "picking_up" : "enroute_pickup",
            status: allPicked ? "picked_up" : activeOrder.status,
          };

          setActiveOrder(updatedOrder);
          setIsArrivedAtPickup(false);
          showSnackbarWithConfig({
            message: allPicked
              ? "All pickups complete — start delivery when ready"
              : "Pickup confirmed!",
            type: "success",
            duration: 2000,
          });
          return updatedOrder;
        }
        return null;
      } catch (error) {
        console.error("Error confirming pickup:", error);
        showSnackbarWithConfig({
          message: "Failed to confirm pickup",
          type: "error",
          duration: 1000,
        });
        return null;
      }
    },
    [activeOrder, confirmOrderPickup, showSnackbarWithConfig]
  );

  const finalizeDeliveryAfterVerification = useCallback(async () => {
    restoreAttemptedForFlagRef.current = true;
    await clearActiveDeliveryState();
    await refreshAvailabilityState();
    await refetchOrders();
    showSnackbarWithConfig({
      message: "Delivery completed!",
      type: "success",
      duration: 2000,
    });
  }, [
    clearActiveDeliveryState,
    refreshAvailabilityState,
    refetchOrders,
    showSnackbarWithConfig,
  ]);

  /**
   * Submit delivery verification code
   */
  const handleDeliveryCodeSubmit = useCallback(
    async (order_id: string, verification_code: string) => {
      try {
        if (activeOrder?.id !== order_id) {
          showSnackbarWithConfig({
            message: "No active order",
            type: "error",
            duration: 1000,
          });
          return { success: false };
        }

        const result = await confirmOrderDeliveryCode({
          order_id,
          verification_code,
        }).unwrap();

        if (result.pending) {
          return {
            success: true,
            pending: true,
            message: result.message || "Verification in progress...",
          };
        }

        if (result.success && !result.pending) {
          return { success: true, pending: false };
        }

        return { success: false, message: result.message };
      } catch (error: any) {
        console.error("Error submitting delivery code:", error);
        const errorMessage =
          error?.data?.message || "Invalid verification code";
        showSnackbarWithConfig({
          message: errorMessage,
          type: "error",
          duration: 1000,
        });
        return { success: false, message: errorMessage };
      }
    },
    [activeOrder, confirmOrderDeliveryCode, showSnackbarWithConfig]
  );

  /**
   * Submit proof of delivery with photo
   */
  const handleProofSubmit = useCallback(
    async (
      order_id: string,
      proofData: {
        photo: { uri: string; name: string; type: string };
        latitude: number;
        longitude: number;
        notes: string;
        delivered_to: string;
      }
    ) => {
      try {
        const formData = new FormData();
        formData.append("order_id", order_id);
        formData.append("verification_method", "photo");
        formData.append("photo", {
          uri: proofData.photo.uri,
          name: proofData.photo.name,
          type: proofData.photo.type,
        } as any);
        formData.append("latitude", proofData.latitude.toString());
        formData.append("longitude", proofData.longitude.toString());
        formData.append("notes", proofData.notes);
        formData.append("delivered_to", proofData.delivered_to);

        const result = await submitProofOfDelivery(formData).unwrap();

        if (result.success) {
          restoreAttemptedForFlagRef.current = true;
          await clearActiveDeliveryState();
          await refreshAvailabilityState();
          await refetchOrders();
          showSnackbarWithConfig({
            message: "Delivery completed successfully!",
            type: "success",
            duration: 2000,
          });
          return { success: true };
        }

        return { success: false, message: result.message };
      } catch (error: any) {
        console.error("Error submitting proof:", error);
        const errorMessage = error?.data?.message || "Failed to submit proof";
        showSnackbarWithConfig({
          message: errorMessage,
          type: "error",
          duration: 2000,
        });
        return { success: false, message: errorMessage };
      }
    },
    [
      clearActiveDeliveryState,
      refreshAvailabilityState,
      refetchOrders,
      submitProofOfDelivery,
      showSnackbarWithConfig,
    ]
  );

  const refreshOrders = useCallback(async () => {
    await refetchOrders();
  }, [refetchOrders]);

  const notifyNewOrderAssigned = useCallback(() => {
    setNewOrderNotificationCount((count) => count + 1);
  }, []);

  const onNewOrderReceived = useCallback(async () => {
    if (isHandlingNewOrderRef.current) {
      return;
    }
    isHandlingNewOrderRef.current = true;
    try {
      await refetchOrders();
      notifyNewOrderAssigned();
      showSnackbarWithConfig({
        message: "New delivery assigned!",
        type: "success",
        duration: 3000,
      });
    } finally {
      isHandlingNewOrderRef.current = false;
    }
  }, [notifyNewOrderAssigned, refetchOrders, showSnackbarWithConfig]);

  const onNewOrderTapped = useCallback(
    async (_orderId?: string) => {
      if (isHandlingNewOrderRef.current) {
        return;
      }
      isHandlingNewOrderRef.current = true;
      try {
        await refetchOrders();
        notifyNewOrderAssigned();
        router.replace("/main/(tabs)/home/DashboardScreen");
      } finally {
        isHandlingNewOrderRef.current = false;
      }
    },
    [notifyNewOrderAssigned, refetchOrders]
  );

  return {
    pendingOrders,
    activeOrder,
    isArrivedAtPickup,
    loading,
    error,
    refreshOrders,
    newOrderNotificationCount,
    onNewOrderReceived,
    onNewOrderTapped,
    restoreActiveOrder,
    dismissStaleActiveDelivery,
    handleOrderAccept,
    handleArrivalAtPickup,
    handleConfirmPickup,
    handleStartDelivery,
    handleArrivedAtCustomer,
    handleDeliveryCodeSubmit,
    finalizeDeliveryAfterVerification,
    handleProofSubmit,
    isWithinProximity,
    setActiveOrder,
    clearActiveOrder: () => {
      void clearActiveDeliveryState();
    },
  };
}
