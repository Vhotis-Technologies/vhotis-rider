export type OrderStatus =
  | "pending"
  | "assigned"
  | "picked_up"
  | "delivered"
  | "cancelled";

export type OrderStage =
  | "pending"
  | "enroute_pickup"
  | "picking_up"
  | "enroute_delivery"
  | "at_delivery";

export type DeliveredToOption =
  | "customer"
  | "left_at_door"
  | "neighbor"
  | "reception"
  | "other";

export interface ProofOfDeliveryInterface {
  verification_method: "photo" | "code";
  photo?: string;
  notes?: string;
  latitude?: number;
  longitude?: number;
  delivered_to?: DeliveredToOption;
}

export interface ItemInterface {
  id: string;
  name: string;
  quantity: number;
  weight: number;
  pickup_location: PickupLocationInterface;
}

export interface BaseLocationInterface {
  id?: string;
  name: string;
  address: string;
  latitude: number;
  longitude: number;
  phone?: string;
  instructions?: string;
}

export interface PickupLocationInterface extends BaseLocationInterface {}
export interface DeliveryLocationInterface extends BaseLocationInterface {}

export interface OrderInterface {
  id: string;
  main_app_order_id?: string;
  status: OrderStatus;
  is_priority?: boolean;
  created_at: string;
  scheduled_at?: string;
  delivery_location: DeliveryLocationInterface;
  items: ItemInterface[];
  distance_meters?: number;
  duration_seconds?: number;
  delivery_fee?: number;
  current_stage?: OrderStage;
  picked_up_items?: string[]; 
  current_target_location?: PickupLocationInterface | DeliveryLocationInterface;
  photo_required?: boolean;
  delivery_left_at_door?: boolean;
  code_verification_required?: boolean;
  delivered_to?: DeliveredToOption;
  delivery_notes?: string;
}
