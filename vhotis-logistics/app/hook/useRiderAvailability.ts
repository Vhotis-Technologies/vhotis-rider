import { useCallback, useEffect, useRef, useState } from "react";
import { Alert } from "react-native";
import * as Location from "expo-location";
import { useLocation } from "@/app/context/LocationProvider";
import {
  useLazyGetRiderAvailabilityQuery,
  usePostAvailabilityLocationMutation,
  useSetRiderAvailabilityMutation,
} from "@/app/store/apis/locationApi";
import { useAppDispatch, useAppSelector } from "@/app/store/store";
import {
  setRiderAvailabilityState,
  setRiderOnlineStatus,
} from "@/app/store/slices/authSlice";
import { saveRiderAvailabilityToStorage } from "@/app/utils/authenticationUtils";

const AVAILABILITY_HEARTBEAT_MS = 15000;
let availabilitySyncedThisSession = false;

export function useRiderAvailability() {
  const dispatch = useAppDispatch();
  const isAuthenticated = useAppSelector((state) => state.auth.isAuthenticated);
  const isOnline = useAppSelector((state) => state.auth.status === "online");
  const hasActiveOrder = useAppSelector((state) => state.auth.hasActiveOrder);
  const { location, requestPermission, startTracking } = useLocation();
  const [setAvailability, { isLoading: isToggling }] =
    useSetRiderAvailabilityMutation();
  const [fetchAvailability] = useLazyGetRiderAvailabilityQuery();
  const [postAvailabilityLocation] = usePostAvailabilityLocationMutation();
  const [error, setError] = useState<string | null>(null);
  const [isSyncing, setIsSyncing] = useState(false);
  const heartbeatRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const locationCoordsRef = useRef<{ latitude: number; longitude: number } | null>(
    null
  );
  const lastHeartbeatAtRef = useRef(0);

  const applyAvailabilityState = useCallback(
    async (online: boolean, activeOrder: boolean) => {
      dispatch(setRiderAvailabilityState({ online, hasActiveOrder: activeOrder }));
      await saveRiderAvailabilityToStorage(online, activeOrder);
    },
    [dispatch]
  );

  useEffect(() => {
    if (location) {
      locationCoordsRef.current = {
        latitude: location.latitude,
        longitude: location.longitude,
      };
    }
  }, [location?.latitude, location?.longitude]);

  const postHeartbeat = useCallback(async () => {
    const coords = locationCoordsRef.current;
    if (!coords) return;

    const now = Date.now();
    if (now - lastHeartbeatAtRef.current < AVAILABILITY_HEARTBEAT_MS - 500) {
      return;
    }
    lastHeartbeatAtRef.current = now;

    try {
      await postAvailabilityLocation(coords).unwrap();
    } catch (err) {
      console.warn("Availability heartbeat failed:", err);
    }
  }, [postAvailabilityLocation]);

  const stopHeartbeat = useCallback(() => {
    if (heartbeatRef.current) {
      clearInterval(heartbeatRef.current);
      heartbeatRef.current = null;
    }
  }, []);

  useEffect(() => {
    if (!isOnline) {
      stopHeartbeat();
      return;
    }

    void postHeartbeat();
    heartbeatRef.current = setInterval(() => {
      void postHeartbeat();
    }, AVAILABILITY_HEARTBEAT_MS);

    return stopHeartbeat;
  }, [isOnline, postHeartbeat, stopHeartbeat]);

  const ensureLocation = useCallback(async () => {
    const hasPermission = await requestPermission();
    if (!hasPermission) {
      throw new Error("Location permission is required to go online");
    }
    await startTracking();

    if (location) {
      return location;
    }

    const current = await Location.getCurrentPositionAsync({
      accuracy: Location.Accuracy.Balanced,
    });
    return {
      latitude: current.coords.latitude,
      longitude: current.coords.longitude,
      accuracy: current.coords.accuracy,
      altitude: current.coords.altitude,
      heading: current.coords.heading,
      speed: current.coords.speed,
      timestamp: current.timestamp,
    };
  }, [location, requestPermission, startTracking]);

  const syncAvailabilityFromServer = useCallback(async () => {
    if (!isAuthenticated) return;
    setIsSyncing(true);
    setError(null);
    try {
      let coords: { latitude: number; longitude: number } | undefined;
      try {
        const current = await ensureLocation();
        coords = {
          latitude: current.latitude,
          longitude: current.longitude,
        };
      } catch {
        // Sync without GPS — backend can still force online for active deliveries.
      }

      const result = await fetchAvailability(coords).unwrap();
      await applyAvailabilityState(
        Boolean(result.online),
        Boolean(result.has_active_order)
      );
      return result;
    } catch (err: unknown) {
      console.warn("Failed to sync rider availability:", err);
      return null;
    } finally {
      setIsSyncing(false);
    }
  }, [
    applyAvailabilityState,
    ensureLocation,
    fetchAvailability,
    isAuthenticated,
  ]);

  useEffect(() => {
    if (!isAuthenticated) {
      availabilitySyncedThisSession = false;
      return;
    }
    if (availabilitySyncedThisSession) return;
    availabilitySyncedThisSession = true;
    syncAvailabilityFromServer();
  }, [isAuthenticated, syncAvailabilityFromServer]);

  const goOnline = useCallback(async () => {
    setError(null);
    try {
      const coords = await ensureLocation();
      const result = await setAvailability({
        online: true,
        latitude: coords.latitude,
        longitude: coords.longitude,
      }).unwrap();

      if (!result.success) {
        throw new Error(result.message || "Failed to go online");
      }
      await applyAvailabilityState(
        Boolean(result.online),
        Boolean(result.has_active_order)
      );
    } catch (err: unknown) {
      const message =
        (err as { data?: { error?: string } })?.data?.error ||
        (err as Error)?.message ||
        "Failed to go online";
      setError(message);
      Alert.alert("Cannot Go Online", message);
      dispatch(setRiderOnlineStatus(false));
    }
  }, [applyAvailabilityState, dispatch, ensureLocation, setAvailability]);

  const goOffline = useCallback(async () => {
    if (hasActiveOrder) {
      Alert.alert(
        "Active delivery",
        "Complete your current delivery before going offline."
      );
      return;
    }
    setError(null);
    stopHeartbeat();
    try {
      const result = await setAvailability({ online: false }).unwrap();
      await applyAvailabilityState(
        Boolean(result.online),
        Boolean(result.has_active_order)
      );
    } catch (err: unknown) {
      const message =
        (err as { data?: { error?: string } })?.data?.error ||
        (err as Error)?.message ||
        "Failed to go offline";
      setError(message);
      Alert.alert("Error", message);
    }
  }, [
    applyAvailabilityState,
    hasActiveOrder,
    setAvailability,
    stopHeartbeat,
  ]);

  const toggleOnline = useCallback(
    async (nextOnline: boolean) => {
      if (isToggling || isSyncing) return;
      if (nextOnline) {
        await goOnline();
      } else {
        await goOffline();
      }
    },
    [goOffline, goOnline, isSyncing, isToggling]
  );

  return {
    isOnline,
    hasActiveOrder,
    isToggling: isToggling || isSyncing,
    error,
    toggleOnline,
    goOnline,
    goOffline,
    syncAvailabilityFromServer,
  };
}
