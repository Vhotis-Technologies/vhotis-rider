import type { OrderInterface } from "@/app/interfaces/OrderInterfaces";

/**
 * Leave-at-door / photo-proof orders must not use the delivery code flow.
 */
export function requiresPhotoProof(
  order: Pick<
    OrderInterface,
    "delivery_left_at_door" | "photo_required" | "code_verification_required"
  > | null | undefined
): boolean {
  if (!order) {
    return false;
  }
  if (order.delivery_left_at_door || order.photo_required) {
    return true;
  }
  if (order.code_verification_required === false) {
    return true;
  }
  return false;
}
