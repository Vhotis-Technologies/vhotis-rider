import { GOOGLE_MAPS_CONFIG } from "@/constants/Config";

export interface RoutePoint {
  latitude: number;
  longitude: number;
  address?: string;
}

export interface RouteResponse {
  routes: Array<{
    overview_polyline: {
      points: string;
    };
    legs: Array<{
      distance: {
        value: number; // in meters
        text: string;
      };
      duration: {
        value: number; // in seconds
        text: string;
      };
      start_location: {
        lat: number;
        lng: number;
      };
      end_location: {
        lat: number;
        lng: number;
      };
    }>;
    bounds: {
      northeast: { lat: number; lng: number };
      southwest: { lat: number; lng: number };
    };
  }>;
  status: string;
}

export interface DecodedPolylinePoint {
  latitude: number;
  longitude: number;
}

/**
 * Decode polyline string from Google Directions API
 * @param encoded - Encoded polyline string
 * @returns Array of coordinate points
 */
export function decodePolyline(encoded: string): DecodedPolylinePoint[] {
  const points: DecodedPolylinePoint[] = [];
  let index = 0;
  const len = encoded.length;
  let lat = 0;
  let lng = 0;

  while (index < len) {
    let b: number;
    let shift = 0;
    let result = 0;
    do {
      b = encoded.charCodeAt(index++) - 63;
      result |= (b & 0x1f) << shift;
      shift += 5;
    } while (b >= 0x20);
    const dlat = (result & 1) !== 0 ? ~(result >> 1) : result >> 1;
    lat += dlat;

    shift = 0;
    result = 0;
    do {
      b = encoded.charCodeAt(index++) - 63;
      result |= (b & 0x1f) << shift;
      shift += 5;
    } while (b >= 0x20);
    const dlng = (result & 1) !== 0 ? ~(result >> 1) : result >> 1;
    lng += dlng;

    points.push({
      latitude: lat * 1e-5,
      longitude: lng * 1e-5,
    });
  }

  return points;
}

/**
 * Fetch route from Google Directions API
 * @param origin - Starting point
 * @param destination - End point
 * @param waypoints - Optional intermediate points
 * @returns Route response or null if error
 */
export async function fetchRoute(
  origin: RoutePoint,
  destination: RoutePoint,
  waypoints?: RoutePoint[]
): Promise<RouteResponse | null> {
  if (!GOOGLE_MAPS_CONFIG.apiKey) {
    console.error("Google Maps API key not configured");
    return null;
  }

  try {
    const originStr = `${origin.latitude},${origin.longitude}`;
    const destStr = `${destination.latitude},${destination.longitude}`;
    let waypointsStr = "";

    if (waypoints && waypoints.length > 0) {
      const waypointsCoords = waypoints.map(
        (wp) => `${wp.latitude},${wp.longitude}`
      );
      waypointsStr = `&waypoints=${waypointsCoords.join("|")}`;
    }

    const url = `https://maps.googleapis.com/maps/api/directions/json?origin=${originStr}&destination=${destStr}${waypointsStr}&key=${GOOGLE_MAPS_CONFIG.apiKey}&mode=driving`;

    const response = await fetch(url);
    const data: RouteResponse = await response.json();

    if (data.status !== "OK") {
      console.error("Directions API error:", data.status);
      return null;
    }

    return data;
  } catch (error) {
    console.error("Error fetching route:", error);
    return null;
  }
}

/**
 * Calculate distance between two coordinates (Haversine formula)
 * @param lat1 - Latitude of first point
 * @param lon1 - Longitude of first point
 * @param lat2 - Latitude of second point
 * @param lon2 - Longitude of second point
 * @returns Distance in kilometers
 */
export function calculateDistance(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371; // Earth's radius in kilometers
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

/** Distance in meters between two points. */
export function calculateDistanceMeters(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  return calculateDistance(lat1, lon1, lat2, lon2) * 1000;
}

export function isValidCoordinate(
  latitude: number | null | undefined,
  longitude: number | null | undefined
): boolean {
  if (latitude == null || longitude == null) return false;
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return false;
  if (latitude === 0 && longitude === 0) return false;
  return Math.abs(latitude) <= 90 && Math.abs(longitude) <= 180;
}

export function formatDistanceText(meters: number): string {
  if (meters < 1000) {
    return `${Math.round(meters)} m`;
  }
  return `${(meters / 1000).toFixed(1)} km`;
}

export function formatDurationText(seconds: number): string {
  const mins = Math.max(1, Math.round(seconds / 60));
  return `${mins} min${mins === 1 ? "" : "s"}`;
}

/** Rough driving ETA from straight-line distance (~30 km/h average). */
export function estimateDrivingRouteInfo(
  origin: RoutePoint,
  destination: RoutePoint
): { distance: { value: number; text: string }; duration: { value: number; text: string } } {
  const meters = calculateDistanceMeters(
    origin.latitude,
    origin.longitude,
    destination.latitude,
    destination.longitude
  );
  const seconds = Math.round((meters / 1000 / 30) * 3600);
  return {
    distance: { value: Math.round(meters), text: formatDistanceText(meters) },
    duration: { value: seconds, text: formatDurationText(seconds) },
  };
}

/**
 * Build route info for the current leg only (rider → destination).
 * Uses haversine fallback when Directions returns an implausible detour.
 */
export function buildLegRouteInfo(
  origin: RoutePoint,
  destination: RoutePoint,
  route: RouteResponse
): { distance: { value: number; text: string }; duration: { value: number; text: string } } | null {
  const leg = route.routes[0]?.legs[0];
  if (!leg) return null;

  const straightM = calculateDistanceMeters(
    origin.latitude,
    origin.longitude,
    destination.latitude,
    destination.longitude
  );
  const legM = leg.distance.value;

  if (straightM < 3000 && legM > 10000) {
    return estimateDrivingRouteInfo(origin, destination);
  }

  return {
    distance: { value: leg.distance.value, text: leg.distance.text },
    duration: { value: leg.duration.value, text: leg.duration.text },
  };
}

/**
 * Get center point of multiple coordinates
 * @param coordinates - Array of coordinates
 * @returns Center coordinate
 */
export function getCenterCoordinate(
  coordinates: Array<{ latitude: number; longitude: number }>
): { latitude: number; longitude: number } {
  if (coordinates.length === 0) {
    return { latitude: 0, longitude: 0 };
  }

  if (coordinates.length === 1) {
    return coordinates[0];
  }

  let latSum = 0;
  let lngSum = 0;

  coordinates.forEach((coord) => {
    latSum += coord.latitude;
    lngSum += coord.longitude;
  });

  return {
    latitude: latSum / coordinates.length,
    longitude: lngSum / coordinates.length,
  };
}

/**
 * Calculate region bounds for multiple coordinates
 * @param coordinates - Array of coordinates
 * @param padding - Padding multiplier (default 1.2)
 * @returns Region object for map view
 */
export function calculateRegion(
  coordinates: Array<{ latitude: number; longitude: number }>,
  padding: number = 1.2
): {
  latitude: number;
  longitude: number;
  latitudeDelta: number;
  longitudeDelta: number;
} {
  if (coordinates.length === 0) {
    return {
      latitude: 0,
      longitude: 0,
      latitudeDelta: 0.1,
      longitudeDelta: 0.1,
    };
  }

  if (coordinates.length === 1) {
    return {
      latitude: coordinates[0].latitude,
      longitude: coordinates[0].longitude,
      latitudeDelta: 0.01,
      longitudeDelta: 0.01,
    };
  }

  const latitudes = coordinates.map((c) => c.latitude);
  const longitudes = coordinates.map((c) => c.longitude);

  const minLat = Math.min(...latitudes);
  const maxLat = Math.max(...latitudes);
  const minLng = Math.min(...longitudes);
  const maxLng = Math.max(...longitudes);

  const latDelta = (maxLat - minLat) * padding;
  const lngDelta = (maxLng - minLng) * padding;

  return {
    latitude: (minLat + maxLat) / 2,
    longitude: (minLng + maxLng) / 2,
    latitudeDelta: Math.max(latDelta, 0.01),
    longitudeDelta: Math.max(lngDelta, 0.01),
  };
}

/**
 * Format duration from seconds to readable string
 * @param seconds - Duration in seconds
 * @returns Formatted string (e.g., "15 min", "1 hr 30 min")
 */
export function formatDuration(seconds: number): string {
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;

  if (hours > 0) {
    return remainingMinutes > 0
      ? `${hours} hr ${remainingMinutes} min`
      : `${hours} hr`;
  }
  return `${minutes} min`;
}

/**
 * Format distance from meters to readable string
 * @param meters - Distance in meters
 * @returns Formatted string (e.g., "500 m", "2.5 km")
 */
export function formatDistance(meters: number): string {
  if (meters < 1000) {
    return `${Math.round(meters)} m`;
  }
  return `${(meters / 1000).toFixed(1)} km`;
}

/**
 * Calculate zoom level from region deltas
 * @param region - Region object with latitudeDelta and longitudeDelta
 * @param padding - Padding multiplier (default 0.8 for extra space)
 * @returns Zoom level (clamped between 8 and 18)
 */
export function calculateZoomFromRegion(
  region: {
    latitudeDelta: number;
    longitudeDelta: number;
  },
  padding: number = 0.8
): number {
  const maxDelta = Math.max(region.latitudeDelta, region.longitudeDelta);
  const zoom = Math.log2(360 / maxDelta) + Math.log2(padding);
  return Math.max(8, Math.min(18, Math.round(zoom)));
}
