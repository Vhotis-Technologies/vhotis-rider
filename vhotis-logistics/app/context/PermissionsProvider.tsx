import React, { createContext, useContext, useEffect, useState } from "react";
import { BackHandler } from "react-native";
import { usePermissions } from "@/app/hook/usePermissions";
import { useModalService } from "./ModalServiceProvider";
import PermissionModal from "@/app/components/helpers/PermissionModal";
import { useAppSelector } from "@/app/store/store";

interface PermissionsContextType {
  permissions: {
    location: boolean;
    notifications: boolean;
    loading: boolean;
    error: string | null;
  };
  locationData: {
    latitude: number;
    longitude: number;
  } | null;
  pushToken: string | null;
  requestAllPermissions: () => Promise<any>;
  hasAllPermissions: () => boolean;
}

const PermissionsContext = createContext<PermissionsContextType | undefined>(
  undefined
);

export const PermissionsProvider = ({
  children,
}: {
  children: React.ReactNode;
}) => {
  const {
    permissions,
    locationData,
    pushToken,
    requestAllPermissions,
    hasAllPermissions,
    sendPushTokenToBackend,
  } = usePermissions();

  const { isAuthenticated } = useAppSelector((state) => state.auth);

  const { showSheetModal, closeAllModals } = useModalService();
  const [hasCheckedPermissions, setHasCheckedPermissions] = useState(false);

  // Function to exit the app
  const exitApp = () => {
    BackHandler.exitApp();
  };

  useEffect(() => {
    const initializePermissions = async () => {
      // Wait for permissions to be checked
      if (!permissions.loading && !hasCheckedPermissions) {
        setHasCheckedPermissions(true);

        // If permissions are not granted, show the blocking modal as a sheet
        if (!hasAllPermissions()) {
          showSheetModal(
            <PermissionModal
              onRequestPermissions={async () => {
                const result = await requestAllPermissions();
                if (result.location && result.notifications) {
                  closeAllModals();

                  // Send push token to backend if user is authenticated
                  if (isAuthenticated && result.pushToken) {
                    console.log(
                      "Permissions granted, sending push token to backend"
                    );
                    sendPushTokenToBackend();
                  }
                } else {
                  // If permissions were denied, exit the app
                  exitApp();
                }
              }}
              hasLocation={permissions.location}
              hasNotifications={permissions.notifications}
            />,
            "Permissions Required",
            () => {
              // If modal is closed without granting permissions, exit the app
              exitApp();
            }
          );
        }
      }
    };

    initializePermissions();
  }, [
    permissions.loading,
    permissions.location,
    permissions.notifications,
    hasCheckedPermissions,
    hasAllPermissions,
    showSheetModal,
    requestAllPermissions,
    pushToken,
    closeAllModals,
    isAuthenticated,
    sendPushTokenToBackend,
  ]);

  // Send push token when both authentication and permissions are available
  useEffect(() => {
    const sendTokenIfReady = async () => {
      // Only send if user is authenticated and has push token
      if (isAuthenticated && pushToken && permissions.notifications) {
        console.log(
          "User authenticated with push token, attempting to send to backend"
        );
        await sendPushTokenToBackend();
      }
    };

    sendTokenIfReady();
  }, [
    isAuthenticated,
    pushToken,
    permissions.notifications,
    sendPushTokenToBackend,
  ]);

  const value: PermissionsContextType = {
    permissions,
    locationData,
    pushToken,
    requestAllPermissions,
    hasAllPermissions,
  };

  return (
    <PermissionsContext.Provider value={value}>
      {children}
    </PermissionsContext.Provider>
  );
};

export const usePermissionsContext = () => {
  const context = useContext(PermissionsContext);
  if (!context) {
    throw new Error(
      "usePermissionsContext must be used within a PermissionsProvider"
    );
  }
  return context;
};
