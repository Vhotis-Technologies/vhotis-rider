import { GOOGLE_MAPS_CONFIG } from "@/constants/Config";

export interface PlacePrediction {
  description: string;
  place_id: string;
  structured_formatting: {
    main_text: string;
    secondary_text: string;
  };
  types?: string[];
}

export interface PlaceDetails {
  place_id: string;
  formatted_address: string;
  geometry: {
    location: {
      lat: number;
      lng: number;
    };
  };
  name?: string;
  address_components?: Array<{
    long_name: string;
    short_name: string;
    types: string[];
  }>;
}

export interface PlacesApiResponse {
  predictions: PlacePrediction[];
  status: string;
}

export interface PlaceDetailsApiResponse {
  result: PlaceDetails;
  status: string;
}

/**
 * Get place predictions (autocomplete) as user types
 * @param input - User input text
 * @param location - Optional bias location (lat, lng) to prioritize results near user
 * @param radius - Optional radius in meters for location bias (default: 50000 = 50km)
 * @returns Array of place predictions
 */
export async function getPlacePredictions(
  input: string,
  location?: { latitude: number; longitude: number },
  radius: number = 50000
): Promise<PlacePrediction[]> {
  if (!GOOGLE_MAPS_CONFIG.apiKey) {
    console.error("Google Maps API key not configured");
    return [];
  }

  if (!input || input.length < 2) {
    return [];
  }

  try {
    let url = `https://maps.googleapis.com/maps/api/place/autocomplete/json?input=${encodeURIComponent(
      input
    )}&key=${GOOGLE_MAPS_CONFIG.apiKey}`;

    // Add location bias if provided (helps prioritize results near user)
    if (location) {
      url += `&location=${location.latitude},${location.longitude}&radius=${radius}`;
    }

    const response = await fetch(url);
    const data: PlacesApiResponse = await response.json();

    console.log("data address predictions", data);

    if (data.status !== "OK" && data.status !== "ZERO_RESULTS") {
      console.error("Places API error:", data.status);
      return [];
    }

    return data.predictions || [];
  } catch (error) {
    console.error("Error fetching place predictions:", error);
    return [];
  }
}

/**
 * Get place details by place_id
 * @param placeId - Place ID from prediction
 * @returns Place details including coordinates and formatted address
 */
export async function getPlaceDetails(
  placeId: string
): Promise<PlaceDetails | null> {
  if (!GOOGLE_MAPS_CONFIG.apiKey) {
    console.error("Google Maps API key not configured");
    return null;
  }

  try {
    const fields = [
      "place_id",
      "formatted_address",
      "geometry",
      "name",
      "address_components",
    ].join(",");

    const url = `https://maps.googleapis.com/maps/api/place/details/json?place_id=${placeId}&fields=${fields}&key=${GOOGLE_MAPS_CONFIG.apiKey}`;

    const response = await fetch(url);
    const data: PlaceDetailsApiResponse = await response.json();
    console.log("data address details", data);

    if (data.status !== "OK") {
      console.error("Place details API error:", data.status);
      return null;
    }

    return data.result;
  } catch (error) {
    console.error("Error fetching place details:", error);
    return null;
  }
}

/**
 * Convert place details to RoutePoint format
 * @param placeDetails - Place details from getPlaceDetails
 * @returns RoutePoint with latitude, longitude, and address
 */
export function placeDetailsToRoutePoint(placeDetails: PlaceDetails): {
  latitude: number;
  longitude: number;
  address: string;
} {
  return {
    latitude: placeDetails.geometry.location.lat,
    longitude: placeDetails.geometry.location.lng,
    address: placeDetails.formatted_address,
  };
}
