import { createApi } from "@reduxjs/toolkit/query/react";
import { axiosBaseQuery } from "./rtkBaseQuery";
import { EmergencyContactDTO } from "@/app/interfaces/SettingsInterface";

export const settingsApi = createApi({
  reducerPath: "settingsApi",
  baseQuery: axiosBaseQuery(),
  endpoints: (builder) => ({
    getEmergencyContacts: builder.query<EmergencyContactDTO[], void>({
      query: () => ({
        url: "api/v1/settings/get_emergency_contacts/",
        method: "GET",
      }),

      transformResponse: (response: any) => {
        if (Array.isArray(response)) return response as EmergencyContactDTO[];
        if (response && Array.isArray(response.results))
          return response.results;
        if (response && Array.isArray(response.data)) return response.data;
        return [] as EmergencyContactDTO[];
      },
    }),

    createEmergencyContact: builder.mutation<
      EmergencyContactDTO,
      Partial<EmergencyContactDTO>
    >({
      query: (body) => ({
        url: "api/v1/settings/create_emergency_contact/",
        method: "POST",
        data: body,
      }),
    }),

    updateEmergencyContact: builder.mutation<
      EmergencyContactDTO,
      Partial<EmergencyContactDTO> & { id: number }
    >({
      query: ({ id, ...rest }) => ({
        url: "api/v1/settings/update_emergency_contact/",
        method: "PATCH",
        data: { id, ...rest },
      }),
    }),

    deleteEmergencyContact: builder.mutation<
      { success: boolean },
      { id: number }
    >({
      query: ({ id }) => ({
        url: "api/v1/settings/delete_emergency_contact/",
        method: "DELETE",
        params: { id },
      }),
    }),
  }),
});

export const {
  useGetEmergencyContactsQuery,
  useCreateEmergencyContactMutation,
  useUpdateEmergencyContactMutation,
  useDeleteEmergencyContactMutation,
} = settingsApi;
