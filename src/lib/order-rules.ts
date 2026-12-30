export const ORDER_STATUSES = ["PENDING", "PROCESSING", "SHIPPED", "DELIVERED", "CANCELLED", "RETURNED"] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];
export const PAYMENT_METHODS = ["COD", "BANK", "ONLINE"] as const;
export type PaymentMethod = (typeof PAYMENT_METHODS)[number];

export const STATUS_LABEL: Record<OrderStatus, string> = {
  PENDING: "Waiting for payment",
  PROCESSING: "Being prepared",
  SHIPPED: "Sent",
  DELIVERED: "Delivered",
  CANCELLED: "Cancelled",
  RETURNED: "Returned",
};
export const PAYMENT_LABEL: Record<string, string> = {
  UNPAID: "Not paid",
  PAID: "Paid",
  PARTLY_REFUNDED: "Partly refunded",
  REFUNDED: "Refunded",
};
export const METHOD_LABEL: Record<PaymentMethod, string> = {
  COD: "Cash on delivery",
  BANK: "Bank transfer",
  ONLINE: "Pay online",
};

const NEXT: Record<OrderStatus, OrderStatus[]> = {
  PENDING: ["PROCESSING", "CANCELLED"],
  PROCESSING: ["SHIPPED", "CANCELLED"],
  SHIPPED: ["DELIVERED", "RETURNED"],
  DELIVERED: ["RETURNED"],
  CANCELLED: [],
  RETURNED: [],
};

/** Steps an order may take now. An unpaid prepaid order cannot be prepared. */
export function nextStatuses(order: { status: string; paymentMethod: string; paymentStatus: string }): OrderStatus[] {
  return (NEXT[order.status as OrderStatus] ?? []).filter(
    (status) => status !== "PROCESSING" || order.paymentMethod === "COD" || order.paymentStatus === "PAID",
  );
}

/** Goods go back on the shelf when an order is cancelled or returned. */
export const returnsStock = (status: OrderStatus) => status === "CANCELLED" || status === "RETURNED";
