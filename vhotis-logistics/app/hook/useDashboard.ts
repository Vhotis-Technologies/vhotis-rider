import { useCallback, useEffect, useRef, useState } from "react";
import { Platform, Alert } from "react-native";
import * as Location from "expo-location";
import { AppleMaps, GoogleMaps } from "expo-maps";
import { useLocation } from "@/app/context/LocationProvider";
import {
  fetchRoute,
  decodePolyline,
  calculateRegion,
  calculateZoomFromRegion,
  calculateDistance,
  isValidCoordinate,
  buildLegRouteInfo,
  estimateDrivingRouteInfo,
} from "@/app/utils/maps";
import {
  OrderInterface,
  PickupLocationInterface,
  DeliveryLocationInterface,
} from "@/app/interfaces/OrderInterfaces";

const isBenignCameraError = (error: unknown): boolean => {
  const errorMessage =
    error instanceof Error ? error.message : String(error ?? "");
  return (
    errorMessage.includes("CancellationException") ||
    errorMessage.includes("Animation cancelled") ||
    errorMessage.includes("cancelled") ||
    errorMessage.includes("Cancelled") ||
    errorMessage.includes("durationMs must be positive") ||
    errorMessage.includes("cameraState has not been initialized") ||
    errorMessage.includes("UninitializedPropertyAccessException")
  );
};

export type MapCameraPosition = {
  coordinates: { latitude: number; longitude: number };
  zoom: number;
};

/**
 * Order destination data used to compute and display routes.
 */
export interface OrderDestination {
  latitude: number;
  longitude: number;
  address?: string;
  orderId?: string;
}

/**
 * Route information returned after fetching directions.
 */
export interface RouteInfo {
  distance: { value: number; text: string };
  duration: { value: number; text: string };
}

/**
 * Dashboard hook encapsulating map camera control, user interaction state,
 * active order/route management, and marker generation for Apple/Google Maps.
 *
 * This hook centralizes all logic previously in `DashboardScreen.tsx` so the screen
 * becomes a thin view layer. It handles:
 * - Location permission + tracking lifecycle
 * - Debounced camera updates following user location
 * - Priority-based camera animation queue with safe error handling
 * - Route fetching/decoding and route camera fitting
 * - Markers for current location and destination
 * - Helpers for testing, clearing route, and recentering
 */
export function useDashboard() {
  // Map refs for camera control
  const appleMapRef = useRef<AppleMaps.MapView>(null);
  const googleMapRef = useRef<GoogleMaps.MapView>(null);
  const isMapReadyRef = useRef(false);

  // Location and map hooks
  const {
    location,
    error: locationError,
    isTracking,
    startTracking,
    stopTracking,
    requestPermission,
  } = useLocation();

  // Initialize location tracking when component mounts
  useEffect(() => {
    const initializeLocation = async () => {
      try {
        const hasPermission = await requestPermission();
        if (hasPermission) {
          await startTracking();
        } else {
          Alert.alert(
            "Location Permission Required",
            "Please enable location permissions to use the map feature.",
            [{ text: "OK" }]
          );
        }
      } catch (error) {
        console.error("Error initializing location:", error);
      }
    };

    initializeLocation();

    // Cleanup on unmount (do not stopTracking — shared LocationProvider)
    return () => {
      isMapReadyRef.current = false;
      if (userInteractionTimeoutRef.current) {
        clearTimeout(userInteractionTimeoutRef.current);
        userInteractionTimeoutRef.current = null;
      }
      if (animationDebounceRef.current) {
        clearTimeout(animationDebounceRef.current);
        animationDebounceRef.current = null;
      }
      animationQueueRef.current = [];
      setIsCameraAnimating(false);
    };
  }, []);

  // Track if we've set initial camera position
  const [hasSetInitialCamera, setHasSetInitialCamera] = useState(false);
  const [initialCameraPosition, setInitialCameraPosition] =
    useState<MapCameraPosition | null>(null);
  const [lastCameraUpdate, setLastCameraUpdate] = useState<{
    lat: number;
    lng: number;
  } | null>(null);
  const [isUserInteracting, setIsUserInteracting] = useState(false);

  useEffect(() => {
    if (location && !initialCameraPosition) {
      setInitialCameraPosition({
        coordinates: {
          latitude: location.latitude,
          longitude: location.longitude,
        },
        zoom: Platform.OS === "android" ? 13 : 15,
      });
    }
  }, [location, initialCameraPosition]);

  const [isCameraAnimating, setIsCameraAnimating] = useState(false);

  // Animation queue and state management
  const animationQueueRef = useRef<
    Array<{
      priority: "immediate" | "high" | "normal" | "low";
      cameraPosition: any;
      duration?: number;
      resolve: (value: any) => void;
      reject: (error: any) => void;
    }>
  >([]);
  const lastAnimationTimestamp = useRef<number>(0);
  const userInteractionTimeoutRef = useRef<ReturnType<
    typeof setTimeout
  > | null>(null);
  const currentAnimationRef = useRef<Promise<any> | null>(null);
  const animationDebounceRef = useRef<ReturnType<typeof setTimeout> | null>(
    null
  );

  const setCameraPositionSafe = async (
    cameraPosition: {
      coordinates: { latitude: number; longitude: number };
      zoom?: number;
    },
    duration?: number
  ): Promise<void> => {
    if (Platform.OS === "android" && !isMapReadyRef.current) {
      return;
    }

    try {
      if (Platform.OS === "ios" && appleMapRef.current) {
        await Promise.resolve(
          appleMapRef.current.setCameraPosition(cameraPosition) as
            | Promise<unknown>
            | void
        );
      } else if (Platform.OS === "android" && googleMapRef.current) {
        const payload = duration
          ? { ...cameraPosition, duration: Math.max(1, duration) }
          : { ...cameraPosition, duration: 400 };
        await googleMapRef.current.setCameraPosition(payload);
      }
    } catch (error) {
      if (!isBenignCameraError(error)) {
        console.warn("Failed to set camera position:", error);
      }
    }
  };

  const onMapLoaded = useCallback(() => {
    isMapReadyRef.current = true;
    if (!location) return;

    const cameraPosition = {
      coordinates: {
        latitude: location.latitude,
        longitude: location.longitude,
      },
      zoom: Platform.OS === "android" ? 13 : 15,
    };

    void setCameraPositionSafe(cameraPosition, 400);
    setHasSetInitialCamera(true);
    setLastCameraUpdate({
      lat: location.latitude,
      lng: location.longitude,
    });
  }, [location]);

  // Order and route state
  const [activeOrder, setActiveOrder] = useState<OrderDestination | null>(null);
  const [routePolyline, setRoutePolyline] = useState<
    Array<{ latitude: number; longitude: number }>
  >([]);
  const [routeInfo, setRouteInfo] = useState<RouteInfo | null>(null);

  // Multi-location order state
  const [activeFullOrder, setActiveFullOrder] = useState<OrderInterface | null>(
    null
  );
  const [pickupLocations, setPickupLocations] = useState<
    PickupLocationInterface[]
  >([]);
  const [remainingPickupLocations, setRemainingPickupLocations] = useState<
    PickupLocationInterface[]
  >([]);
  const [currentTargetIndex, setCurrentTargetIndex] = useState(0);
  const [orderDeliveryLocation, setOrderDeliveryLocation] =
    useState<DeliveryLocationInterface | null>(null);
  const [currentRouteDestination, setCurrentRouteDestination] = useState<{
    latitude: number;
    longitude: number;
  } | null>(null);
  const lastRouteOriginRef = useRef<{ lat: number; lng: number } | null>(null);
  const routeRefreshTimerRef = useRef<ReturnType<typeof setInterval> | null>(
    null
  );

  const getFreshRouteOrigin = useCallback(async (): Promise<{
    latitude: number;
    longitude: number;
  } | null> => {
    try {
      const current = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });
      return {
        latitude: current.coords.latitude,
        longitude: current.coords.longitude,
      };
    } catch {
      if (location) {
        return {
          latitude: location.latitude,
          longitude: location.longitude,
        };
      }
      return null;
    }
  }, [location]);

  // Update map camera when location changes (with improved debouncing)
  useEffect(() => {
    if (!location || isUserInteracting) return;
    if (Platform.OS === "android" && !isMapReadyRef.current) return;

    const currentCoords = {
        lat: location.latitude,
        lng: location.longitude,
      };

      const shouldUpdateCamera =
        !hasSetInitialCamera ||
        !lastCameraUpdate ||
        (lastCameraUpdate &&
          (Math.abs(currentCoords.lat - lastCameraUpdate.lat) > 0.02 ||
            Math.abs(currentCoords.lng - lastCameraUpdate.lng) > 0.02));

      if (shouldUpdateCamera) {
        const cameraPosition = {
          coordinates: {
            latitude: location.latitude,
            longitude: location.longitude,
          },
          zoom: 15,
        };

        animateCamera(cameraPosition, {
          priority: "low",
          silent: true,
        }).catch((error) => {
          console.warn("Failed to update camera position silently:", error);
        });

        setHasSetInitialCamera(true);
        setLastCameraUpdate(currentCoords);
      }
  }, [location, hasSetInitialCamera, lastCameraUpdate, isUserInteracting]);

  /**
   * Animate camera with priority queueing and safe handling for iOS/Android.
   */
  const animateCamera = (
    cameraPosition: any,
    options: {
      priority?: "immediate" | "high" | "normal" | "low";
      duration?: number;
      silent?: boolean;
    } = {}
  ): Promise<any> => {
    const { priority = "normal", duration = 1000, silent = false } = options;

    return new Promise((resolve, reject) => {
      if (silent) {
        void setCameraPositionSafe(cameraPosition)
          .then(() => resolve(true))
          .catch((error) => {
            if (!isBenignCameraError(error)) {
              console.warn("Failed to set camera position silently:", error);
            }
            resolve(true);
          });
        return;
      }

      if (priority === "immediate") {
        animationQueueRef.current.forEach((item) => item.resolve(true));
        animationQueueRef.current = [];
        if (currentAnimationRef.current) {
          currentAnimationRef.current = null;
        }
        executeCameraAnimation(cameraPosition, duration, resolve, reject);
        return;
      }

      const animationItem = {
        priority,
        cameraPosition,
        duration,
        resolve,
        reject,
      };

      if (priority === "low") {
        animationQueueRef.current = animationQueueRef.current.filter(
          (item) => item.priority !== "low"
        );
      }

      const insertIndex = animationQueueRef.current.findIndex(
        (item) => getPriorityValue(item.priority) < getPriorityValue(priority)
      );

      if (insertIndex === -1) {
        animationQueueRef.current.push(animationItem);
      } else {
        animationQueueRef.current.splice(insertIndex, 0, animationItem);
      }

      if (!isCameraAnimating) {
        if (priority === "low") {
          if (animationDebounceRef.current) {
            clearTimeout(animationDebounceRef.current);
          }
          animationDebounceRef.current = setTimeout(() => {
            processAnimationQueue();
          }, 300);
        } else {
          processAnimationQueue();
        }
      }
    });
  };

  const getPriorityValue = (priority: string): number => {
    const priorityMap = {
      immediate: 0,
      high: 1,
      normal: 2,
      low: 3,
    } as const;
    return (priorityMap as any)[priority] ?? 2;
  };

  const executeCameraAnimation = async (
    cameraPosition: any,
    duration: number,
    resolve: (value: any) => void,
    reject: (error: any) => void
  ) => {
    try {
      if (!cameraPosition || !cameraPosition.coordinates) {
        console.warn("Invalid camera position, skipping animation");
        resolve(true);
        return;
      }

      const safeDuration = Math.max(1, duration || 1000);

      if (
        (Platform.OS === "ios" && appleMapRef.current) ||
        (Platform.OS === "android" && googleMapRef.current)
      ) {
        const timeoutId = setTimeout(() => {
          console.warn("Camera animation timeout, forcing completion");
          resolve(true);
        }, safeDuration + 1000);

        await setCameraPositionSafe(cameraPosition, safeDuration);
        clearTimeout(timeoutId);
        resolve(true);
      } else {
        resolve(true);
      }
    } catch (error: any) {
      console.error("Camera animation error:", error);
      resolve(true);
    }
  };

  const processAnimationQueue = async () => {
    if (isCameraAnimating || animationQueueRef.current.length === 0) {
      return;
    }

    const animationItem = animationQueueRef.current.shift();
    if (!animationItem) return;

    setIsCameraAnimating(true);
    lastAnimationTimestamp.current = Date.now();

    try {
      const { cameraPosition, duration, resolve, reject } = animationItem;
      await executeCameraAnimation(
        cameraPosition,
        duration || 1000,
        resolve,
        reject
      );
    } catch (error: any) {
      console.error("Animation queue processing error:", error);
      animationItem.resolve(true);
    } finally {
      setTimeout(() => {
        setIsCameraAnimating(false);
        if (animationQueueRef.current.length > 0) {
          processAnimationQueue();
        }
      }, 100);
    }
  };

  /**
   * Create current location marker with platform-specific settings.
   */
  const getCurrentLocationMarker = () => {
    if (!location) return null;

    const markerId = "current-location";
    const coordinates = {
      latitude: location.latitude,
      longitude: location.longitude,
    };

    if (Platform.OS === "ios") {
      return {
        id: markerId,
        coordinates,
        title: "Your Location",
        systemImage: "location.fill",
        tintColor: "#007AFF",
      } as AppleMaps.Marker;
    } else {
      return {
        id: markerId,
        coordinates,
        title: "Your Location",
        anchor: { x: 0.5, y: 0.5 },
      } as GoogleMaps.Marker;
    }
  };

  /**
   * Build markers for Apple Maps (current + all pickups + delivery when applicable).
   */
  const getAppleMapMarkers = (): AppleMaps.Marker[] => {
    const markers: AppleMaps.Marker[] = [];
    const currentMarker = getCurrentLocationMarker();
    if (currentMarker && Platform.OS === "ios") {
      markers.push(currentMarker as AppleMaps.Marker);
    }

    // Add pickup location markers with store icon
    pickupLocations.forEach((pickup, index) => {
      markers.push({
        id: `pickup_${pickup.id || index}`,
        coordinates: {
          latitude: pickup.latitude,
          longitude: pickup.longitude,
        },
        title: pickup.name,
        systemImage: "building.2",
        tintColor: "#4CAF50",
      });
    });

    // Add delivery location marker with person icon
    if (orderDeliveryLocation && Platform.OS === "ios") {
      markers.push({
        id: "delivery",
        coordinates: {
          latitude: orderDeliveryLocation.latitude,
          longitude: orderDeliveryLocation.longitude,
        },
        title: "Delivery Location",
        systemImage: "person.circle.fill",
        tintColor: "#FF3B30",
      });
    }

    // Fallback for legacy single destination order
    if (activeOrder && !orderDeliveryLocation && Platform.OS === "ios") {
      markers.push({
        id: "destination",
        coordinates: {
          latitude: activeOrder.latitude,
          longitude: activeOrder.longitude,
        },
        title: "Destination",
        systemImage: "mappin.circle.fill",
        tintColor: "#FF3B30",
      });
    }

    return markers;
  };

  /**
   * Build markers for Google Maps (current + all pickups + delivery when applicable).
   */
  const getGoogleMapMarkers = (): GoogleMaps.Marker[] => {
    const markers: GoogleMaps.Marker[] = [];
    const currentMarker = getCurrentLocationMarker();
    if (currentMarker && Platform.OS === "android") {
      markers.push(currentMarker as GoogleMaps.Marker);
    }

    // Add pickup location markers (Google Maps uses default markers, could be enhanced with custom views)
    pickupLocations.forEach((pickup, index) => {
      markers.push({
        id: `pickup_${pickup.id || index}`,
        coordinates: {
          latitude: pickup.latitude,
          longitude: pickup.longitude,
        },
        title: pickup.name,
        anchor: { x: 0.5, y: 0.5 },
      });
    });

    // Add delivery location marker
    if (orderDeliveryLocation && Platform.OS === "android") {
      markers.push({
        id: "delivery",
        coordinates: {
          latitude: orderDeliveryLocation.latitude,
          longitude: orderDeliveryLocation.longitude,
        },
        title: "Delivery Location",
        anchor: { x: 0.5, y: 0.5 },
      });
    }

    // Fallback for legacy single destination order
    if (activeOrder && !orderDeliveryLocation && Platform.OS === "android") {
      markers.push({
        id: "destination",
        coordinates: {
          latitude: activeOrder.latitude,
          longitude: activeOrder.longitude,
        },
        title: "Destination",
        anchor: { x: 0.5, y: 0.5 },
      });
    }

    return markers;
  };

  /**
   * Clear the current route and destination.
   */
  const clearRoute = () => {
    setActiveOrder(null);
    setRoutePolyline([]);
    setRouteInfo(null);
    setActiveFullOrder(null);
    setPickupLocations([]);
    setRemainingPickupLocations([]);
    setOrderDeliveryLocation(null);
    setCurrentTargetIndex(0);
    setCurrentRouteDestination(null);
    lastRouteOriginRef.current = null;
  };

  /**
   * Recenter camera back to the user's current location immediately.
   */
  const recenterMap = () => {
    if (location) {
      const cameraPosition = {
        coordinates: {
          latitude: location.latitude,
          longitude: location.longitude,
        },
        zoom: 15,
      };

      animateCamera(cameraPosition, { priority: "immediate", duration: 1000 })
        .then(() => {
          setLastCameraUpdate({
            lat: location.latitude,
            lng: location.longitude,
          });
          setIsUserInteracting(false);
        })
        .catch((error) => {
          console.warn("Failed to recenter map:", error);
        });
    }
  };

  /**
   * Set up multi-location order with all pickups and delivery
   */
  const setMultipleDestinations = async (
    order: OrderInterface,
    pickupLocationsList: PickupLocationInterface[],
    deliveryLocation: DeliveryLocationInterface
  ) => {
    setActiveFullOrder(order);
    setPickupLocations(pickupLocationsList);
    setOrderDeliveryLocation(deliveryLocation);
    setCurrentTargetIndex(0);

    // Find nearest pickup to current location
    if (location && pickupLocationsList.length > 0) {
      const distances = pickupLocationsList.map((pickup) => ({
        pickup,
        distance: calculateDistance(
          location.latitude,
          location.longitude,
          pickup.latitude,
          pickup.longitude
        ),
      }));
      distances.sort((a, b) => a.distance - b.distance);

      const nearestPickup = distances[0].pickup;
      const allPickups = distances.map((d) => d.pickup);
      setRemainingPickupLocations(allPickups);

      // Route to nearest pickup first
      await routeToLocation(nearestPickup);
    }
  };

  /**
   * Route to a specific location (pickup or delivery) — current leg only.
   */
  const routeToLocation = useCallback(
    async (
      destination: PickupLocationInterface | DeliveryLocationInterface
    ) => {
      if (
        !isValidCoordinate(destination.latitude, destination.longitude)
      ) {
        console.warn("Invalid destination coordinates for routing");
        return;
      }

      const origin = await getFreshRouteOrigin();
      if (!origin) return;

      setCurrentRouteDestination({
        latitude: destination.latitude,
        longitude: destination.longitude,
      });
      lastRouteOriginRef.current = {
        lat: origin.latitude,
        lng: origin.longitude,
      };

      const route = await fetchRoute(
        origin,
        {
          latitude: destination.latitude,
          longitude: destination.longitude,
        }
      );

      if (route?.routes[0]) {
        const polyline = decodePolyline(route.routes[0].overview_polyline.points);
        setRoutePolyline(polyline);

        const info =
          buildLegRouteInfo(origin, destination, route) ??
          estimateDrivingRouteInfo(origin, destination);
        setRouteInfo(info);

        const allPoints = [
          origin,
          {
            latitude: destination.latitude,
            longitude: destination.longitude,
          },
        ];
        const region = calculateRegion(allPoints);
        const zoom = calculateZoomFromRegion(region);

        animateCamera(
          {
            coordinates: {
              latitude: region.latitude,
              longitude: region.longitude,
            },
            zoom,
          },
          { priority: "high", duration: 1500 }
        ).catch((error) => {
          console.warn("Failed to update camera for route:", error);
        });
      }
    },
    [animateCamera, getFreshRouteOrigin]
  );

  const refreshCurrentLegRoute = useCallback(async () => {
    if (!currentRouteDestination) return;
    const origin = await getFreshRouteOrigin();
    if (!origin) return;

    const prev = lastRouteOriginRef.current;
    if (prev) {
      const movedM =
        calculateDistance(
          prev.lat,
          prev.lng,
          origin.latitude,
          origin.longitude
        ) * 1000;
      if (movedM < 80) return;
    }

    lastRouteOriginRef.current = {
      lat: origin.latitude,
      lng: origin.longitude,
    };

    const dest = currentRouteDestination;
    const route = await fetchRoute(origin, dest);
    if (!route?.routes[0]) return;

    setRoutePolyline(decodePolyline(route.routes[0].overview_polyline.points));
    const info =
      buildLegRouteInfo(origin, dest, route) ??
      estimateDrivingRouteInfo(origin, dest);
    setRouteInfo(info);
  }, [currentRouteDestination, getFreshRouteOrigin]);

  useEffect(() => {
    if (!activeFullOrder || !currentRouteDestination) {
      if (routeRefreshTimerRef.current) {
        clearInterval(routeRefreshTimerRef.current);
        routeRefreshTimerRef.current = null;
      }
      return;
    }

    routeRefreshTimerRef.current = setInterval(() => {
      void refreshCurrentLegRoute();
    }, 15000);

    return () => {
      if (routeRefreshTimerRef.current) {
        clearInterval(routeRefreshTimerRef.current);
        routeRefreshTimerRef.current = null;
      }
    };
  }, [activeFullOrder, currentRouteDestination, refreshCurrentLegRoute]);

  /**
   * Move to next location after pickup is completed
   */
  const moveToNextLocation = async () => {
    if (!location) return;

    const nextRemaining = remainingPickupLocations.slice(1);
    setRemainingPickupLocations(nextRemaining);

    if (nextRemaining.length > 0) {
      await routeToLocation(nextRemaining[0]);
    } else if (orderDeliveryLocation) {
      await routeToLocation(orderDeliveryLocation);
    }
  };

  return {
    // Refs
    appleMapRef,
    googleMapRef,
    userInteractionTimeoutRef,
    // Location
    location,
    locationError,
    isTracking,
    // Camera/interaction
    initialCameraPosition,
    onMapLoaded,
    isUserInteracting,
    setIsUserInteracting,
    isCameraAnimating,
    animateCamera,
    // Markers/providers
    getAppleMapMarkers,
    getGoogleMapMarkers,
    // Orders/routes
    activeOrder,
    activeFullOrder,
    routePolyline,
    routeInfo,
    clearRoute,
    recenterMap,
    // Multi-location routing
    setMultipleDestinations,
    moveToNextLocation,
    pickupLocations,
    remainingPickupLocations,
    orderDeliveryLocation,
    currentTargetIndex,
    routeToLocation,
    currentRouteDestination,
  };
}
