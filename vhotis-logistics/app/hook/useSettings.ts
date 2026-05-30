import { useCallback, useMemo, useState } from "react";
import { useThemeContext } from "@/app/context/ThemeProvider";
import { useModalService } from "@/app/context/ModalServiceProvider";
import ThemeSettings from "@/app/components/settings/ThemeSettings";
import FollowMyRideSettings from "@/app/components/settings/FollowMyRideSettings";
import EmergencyContactsSettings from "@/app/components/settings/EmergencyContactsSettings";
import type { ReactNode } from "react";
import {
  useGetEmergencyContactsQuery,
  useCreateEmergencyContactMutation,
  useUpdateEmergencyContactMutation,
  useDeleteEmergencyContactMutation,
} from "@/app/store/apis/settingsApi";
import { EmergencyContactDTO } from "@/app/interfaces/SettingsInterface";
import { useSnackbar } from "../context/SnackbarContext";
import { useAlertContext } from "../context/AlertContext";

type ThemeMode = "light" | "dark" | "system";

export default function useSettings() {
  const { showSnackbarWithConfig } = useSnackbar();
  const { setAlertConfig, setIsVisible } = useAlertContext();

  /* Import the mutations and queries for the settings */
  const [createEmergencyContact, { isLoading: isCreatingEmergencyContact }] =
    useCreateEmergencyContactMutation();

  const [updateEmergencyContact, { isLoading: isUpdatingEmergencyContact }] =
    useUpdateEmergencyContactMutation();

  const [deleteEmergencyContact, { isLoading: isDeletingEmergencyContact }] =
    useDeleteEmergencyContactMutation();

  const {
    data: emergencyContacts,
    isLoading: isLoadingEmergencyContacts,
    error: errorEmergencyContacts,
    refetch: refetchEmergencyContacts,
  } = useGetEmergencyContactsQuery();

  const [form, setForm] = useState({
    name: "",
    relationship: "",
    phone: "",
    phone_alternative: "",
    email: "",
    is_primary: false,
  });

  const saveNewEmergencyContact = useCallback(async () => {
    try {
      const response = await createEmergencyContact({
        name: form.name,
        relationship: form.relationship,
        phone: form.phone,
      });

      if (response) {
        showSnackbarWithConfig({
          message: "Emergency contact saved successfully",
          type: "success",
          duration: 3000,
        });
        setForm({
          name: "",
          relationship: "",
          phone: "",
          phone_alternative: "",
          email: "",
          is_primary: false,
        });
      }
    } catch (e: any) {
      let message = "";
      if (e.data?.error) {
        message = e.data.error;
      } else {
        message = "Failed to save emergency contact";
      }
      showSnackbarWithConfig({
        message: message,
        type: "error",
        duration: 3000,
      });
    }
  }, [form]);

  const handleUpdateEmergencyContact = useCallback(
    async (id: number, contact: Partial<EmergencyContactDTO>) => {
      try {
        const response = await updateEmergencyContact({ id, ...contact });
        if (response) {
          showSnackbarWithConfig({
            message: "Emergency contact updated successfully",
            type: "success",
            duration: 3000,
          });
          refetchEmergencyContacts();
        }
      } catch (e: any) {
        let message = "";
        if (e.data?.error) {
          message = e.data.error;
        } else {
          message = "Failed to update emergency contact";
        }
        showSnackbarWithConfig({
          message: message,
          type: "error",
          duration: 3000,
        });
      }
    },
    [updateEmergencyContact]
  );

  const handleDeleteEmergencyContact = useCallback(
    async (id: number) => {
      setAlertConfig({
        isVisible: true,
        title: `Delete Emergency Contact`,
        message: `Are you sure you want to delete this emergency contact?`,
        type: "warning",
        onConfirm: async () => {
          try {
            const response = await deleteEmergencyContact({ id });
            if (response) {
              showSnackbarWithConfig({
                message: "Emergency contact deleted successfully",
                type: "success",
                duration: 3000,
              });
              refetchEmergencyContacts();
            }
          } catch (e: any) {
            let message = "";
            if (e.data?.error) {
              message = e.data.error;
            } else {
              message = "Failed to delete emergency contact";
            }
            showSnackbarWithConfig({
              message: message,
              type: "error",
              duration: 3000,
            });
          }
        },
        onClose: () => {
          setIsVisible(false);
        },
      });
    },
    [deleteEmergencyContact]
  );

  return {
    saveNewEmergencyContact,
    handleUpdateEmergencyContact,
    handleDeleteEmergencyContact,
    emergencyContacts,
    isLoadingEmergencyContacts,
    isCreatingEmergencyContact,
    errorEmergencyContacts,
    setForm,
    form,

    refetchEmergencyContacts,
  };
}
