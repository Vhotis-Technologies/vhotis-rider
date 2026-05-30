export interface EmergencyContactDTO {
  id: number;
  name: string;
  relationship: string;
  phone: string;
  phone_alternative?: string | null;
  email?: string | null;
  is_primary: boolean;
  created_at: string;
  updated_at: string;
}
