import React, { createContext, useContext, useRef, ReactNode } from "react";
import { AppleMaps, GoogleMaps } from "expo-maps";

interface MapsContextType {
  // mapRef: React.RefObject<typeof AppleMaps.View | typeof GoogleMaps.View | null>;
  // fitToCoordinates: (
  //   coordinates: Array<{ latitude: number; longitude: number }>,
  //   options?: {
  //     edgePadding?: {
  //       top: number;
  //       right: number;
  //       bottom: number;
  //       left: number;
  //     };
  //     animated?: boolean;
  //   }
  // ) => void;
  // animateToRegion: (region: typeof AppleMaps.Region | typeof GoogleMaps.Region, duration?: number) => void;
  // getCurrentRegion: () => Promise<typeof AppleMaps.Region | typeof GoogleMaps.Region | null>;
}

const MapsContext = createContext<MapsContextType | undefined>(undefined);

interface MapsProviderProps {
  children: ReactNode;
}

export const MapsProvider: React.FC<MapsProviderProps> = ({ children }) => {
  // const mapRef = useRef<typeof AppleMaps.View | typeof GoogleMaps.View | null>(null);

  // const fitToCoordinates = (
  //   coordinates: Array<{ latitude: number; longitude: number }>,
  //   options?: {
  //     edgePadding?: {
  //       top: number;
  //       right: number;
  //       bottom: number;
  //       left: number;
  //     };
  //     animated?: boolean;
  //   }
  // ) => {
  //   if (mapRef.current && coordinates.length > 0) {
  //     mapRef.current.fitToCoordinates(coordinates, {
  //       edgePadding: options?.edgePadding || {
  //         top: 100,
  //         right: 50,
  //         bottom: 100,
  //         left: 50,
  //       },
  //       animated: options?.animated !== false,
  //     });
  //   }
  // };

  // const animateToRegion = (region: Region, duration: number = 1000) => {
  //   if (mapRef.current) {
  //     mapRef.current.animateToRegion(region, duration);
  //   }
  // };

  // const getCurrentRegion = async (): Promise<Region | null> => {
  //   if (mapRef.current) {
  //     try {
  //       // This is a workaround since react-native-maps doesn't have a direct method
  //       // You might need to track region state separately or use onRegionChangeComplete
  //       return null;
  //     } catch (error) {
  //       console.error("Error getting current region:", error);
  //       return null;
  //     }
  //   }
  //   return null;
  // };

  // const value: MapsContextType = {
  //   mapRef,
  //   fitToCoordinates,
  //   animateToRegion,
  //   getCurrentRegion,
  // };

  return <MapsContext.Provider value={{}}>{children}</MapsContext.Provider>;
};

export const useMaps = (): MapsContextType => {
  const context = useContext(MapsContext);
  if (context === undefined) {
    throw new Error("useMaps must be used within a MapsProvider");
  }
  return context;
};
