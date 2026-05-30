import type {
  OrderInterface,
  OrderStage,
} from "@/app/interfaces/OrderInterfaces";

const IN_PROGRESS_STATUSES: OrderInterface["status"][] = [
  "assigned",
  "picked_up",
];

export function findInProgressOrder(
  orders: OrderInterface[],
  activeOrderId?: string | null
): OrderInterface | undefined {
  if (activeOrderId) {
    const byId = orders.find((order) => order.id === activeOrderId);
    if (byId && IN_PROGRESS_STATUSES.includes(byId.status)) {
      return byId;
    }
  }

  return orders.find((order) => IN_PROGRESS_STATUSES.includes(order.status));
}

export function inferStageFromOrder(order: OrderInterface): OrderStage {
  if (order.current_stage) {
    return order.current_stage;
  }
  if (order.status === "picked_up") {
    return "enroute_delivery";
  }
  if (order.status === "assigned") {
    return "enroute_pickup";
  }
  return "pending";
}

export function toActiveOrder(order: OrderInterface): OrderInterface {
  return {
    ...order,
    current_stage: inferStageFromOrder(order),
    picked_up_items: order.picked_up_items ?? [],
  };
}
