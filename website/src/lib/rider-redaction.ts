export function sanitizeAssignmentForRider<T extends Record<string, unknown>>(
  assignment: T
): T {
  const order = assignment.order as Record<string, unknown> | undefined;
  if (!order) return assignment;

  const isB2B = String(order.buyerAccountType || "").toUpperCase() === "B2B";
  if (!isB2B) return assignment;

  // Strictly redact all financial fields for B2B deliveries
  const sanitizedItems = Array.isArray(order.items)
    ? order.items.map((it: Record<string, unknown>) => ({
        id: it.id,
        productId: it.productId,
        productName: it.productName,
        quantity: it.quantity,
        unit: it.unit,
        image: it.image,
      }))
    : [];

  return {
    ...assignment,
    order: {
      id: order.id,
      orderNumber: order.orderNumber,
      buyerAccountType: order.buyerAccountType,
      status: order.status,
      addressSnapshot: order.addressSnapshot,
      deliveryAddressSnapshot: order.deliveryAddressSnapshot ?? order.addressSnapshot,
      deliveryDate: order.deliveryDate,
      deliverySlot: order.deliverySlot ?? order.deliverySlotLabel,
      deliveryNotes: order.deliveryNotes,
      deliveryLat: order.deliveryLat ?? null,
      deliveryLng: order.deliveryLng ?? null,
      createdAt: order.createdAt,
      user: order.user,
      items: sanitizedItems,
      financialsRedacted: true,
    },
  };
}
