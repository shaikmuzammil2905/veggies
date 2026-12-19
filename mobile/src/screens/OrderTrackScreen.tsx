import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useRoute } from "@react-navigation/native";
import { apiFetch } from "../api/client";
import { useApp } from "../context/AppContext";
import { ScreenBackground } from "../components/ScreenBackground";
import { OrderRecord } from "../types";
import { COLORS, SHADOW } from "../theme";

const TIMELINE_STEPS = [
  {
    key: "PLACED",
    label: "Placed",
    icon: "checkmark" as const,
    sub: "Order received by THE VEGGIES",
  },
  {
    key: "CONFIRMED",
    label: "Confirmed",
    icon: "checkmark" as const,
    sub: "Verified & assigned to nearest hub",
  },
  {
    key: "PACKED",
    label: "Packed",
    icon: "checkmark" as const,
    sub: "Hand-sorted & triple-checked fresh produce",
  },
  {
    key: "OUT_FOR_DELIVERY",
    label: "Out for Delivery",
    icon: "bicycle" as const,
    sub: "On the way to your address.",
  },
  {
    key: "DELIVERED",
    label: "Delivered",
    icon: "checkmark-done" as const,
    sub: "Delivered to your doorstep",
  },
];

export function OrderTrackScreen() {
  const route = useRoute<any>();
  const { id, order: paramOrder } = (route.params || {}) as {
    id: string;
    order?: OrderRecord;
  };
  const { localOrders } = useApp();
  const localMatch =
    paramOrder ||
    localOrders.find((o) => o.id === id || o.orderNumber === id) ||
    null;

  const [order, setOrder] = useState<OrderRecord | null>(localMatch);
  const [loading, setLoading] = useState(!localMatch);
  const [invoiceOpen, setInvoiceOpen] = useState(false);

  useEffect(() => {
    if (localMatch && !order) {
      setOrder(localMatch);
      setLoading(false);
    }
    const load = () => {
      apiFetch<{ order?: OrderRecord }>(`/api/orders/${encodeURIComponent(id)}`, {
        cache: "no-store",
      })
        .then((res) => {
          if (res.order) {
            setOrder(res.order);
          } else if (localMatch) {
            setOrder(localMatch);
          }
        })
        .catch(() => {
          if (localMatch) {
            setOrder(localMatch);
          }
        })
        .finally(() => setLoading(false));
    };
    load();
    const poll = setInterval(load, 5000);
    return () => clearInterval(poll);
  }, [id, localMatch]);

  if (loading) {
    return (
      <ScreenBackground>
        <View style={styles.center}>
          <ActivityIndicator size="large" color={COLORS.primaryGreen} />
        </View>
      </ScreenBackground>
    );
  }

  if (!order) {
    return (
      <ScreenBackground>
        <View style={styles.center}>
          <Ionicons name="receipt-outline" size={44} color={COLORS.muted} />
          <Text style={styles.empty}>Order not found.</Text>
        </View>
      </ScreenBackground>
    );
  }

  const currentIdx = Math.max(
    0,
    TIMELINE_STEPS.findIndex((s) => s.key === order.status)
  );

  let parsedAddr: Record<string, string> = {};
  try {
    parsedAddr = JSON.parse(order.addressSnapshot || "{}") || {};
  } catch {
    parsedAddr = {};
  }

  const placedTimeText = order.createdAt
    ? new Date(order.createdAt).toLocaleString("en-IN", {
        weekday: "short",
        day: "numeric",
        month: "short",
        hour: "2-digit",
        minute: "2-digit",
      })
    : "";

  return (
    <ScreenBackground>
      <ScrollView style={styles.container} contentContainerStyle={styles.scroll}>
        {/* Order Header Bar matching reference */}
        <View style={[styles.headerBanner, SHADOW]}>
          <View style={{ flex: 1 }}>
            <Text style={styles.orderIdLabel}>Order ID: {order.orderNumber}</Text>
            <Text style={styles.slotText}>
              {order.deliveryDate} • {order.deliverySlotLabel}
            </Text>
          </View>
          <TouchableOpacity
            onPress={() => setInvoiceOpen(true)}
            style={styles.invoiceBtn}
          >
            <Text style={styles.invoiceBtnText}>View Invoice</Text>
            <Ionicons name="arrow-forward" size={14} color={COLORS.darkGreen} />
          </TouchableOpacity>
        </View>

        {/* Connected Vertical Timeline */}
        <View style={[styles.card, SHADOW]}>
          <View style={styles.cardHeaderRow}>
            <Text style={styles.sectionTitle}>Live Delivery Timeline</Text>
            <View style={styles.statusBadge}>
              <Text style={styles.statusBadgeText}>
                {order.status.replaceAll("_", " ")}
              </Text>
            </View>
          </View>

          <View style={styles.timelineWrap}>
            {TIMELINE_STEPS.map((step, idx) => {
              const isCompleted = idx < currentIdx;
              const isCurrent = idx === currentIdx;
              const isDone = idx <= currentIdx;
              const isLast = idx === TIMELINE_STEPS.length - 1;
              const historyMatch = order.statusHistory?.find(
                (h) => h.status === step.key
              );
              const stepTime = historyMatch?.createdAt
                ? new Date(historyMatch.createdAt).toLocaleString("en-IN", {
                    weekday: "short",
                    day: "numeric",
                    month: "short",
                    hour: "2-digit",
                    minute: "2-digit",
                  })
                : idx === 0
                  ? placedTimeText
                  : idx === TIMELINE_STEPS.length - 1
                    ? `Expected ${order.deliveryDate}`
                    : "";

              return (
                <View key={step.key} style={styles.timelineItem}>
                  <View style={styles.railCol}>
                    <View
                      style={[
                        styles.dot,
                        isDone && styles.dotActive,
                        isCurrent && styles.dotCurrent,
                      ]}
                    >
                      {isDone ? (
                        <Ionicons
                          name={isCurrent && step.key === "OUT_FOR_DELIVERY" ? "bicycle" : step.icon}
                          size={isCurrent ? 16 : 14}
                          color={COLORS.white}
                        />
                      ) : null}
                    </View>
                    {!isLast && (
                      <View
                        style={[
                          styles.connector,
                          isCompleted && styles.connectorActive,
                        ]}
                      />
                    )}
                  </View>

                  <View
                    style={[
                      styles.stepContent,
                      isCurrent && styles.stepContentActive,
                    ]}
                  >
                    <View style={styles.stepTitleRow}>
                      <Text
                        style={[
                          styles.stepLabel,
                          isDone && styles.stepLabelActive,
                        ]}
                      >
                        {step.label}
                      </Text>
                      {isCurrent && (
                        <Ionicons
                          name="arrow-forward-circle"
                          size={18}
                          color={COLORS.primaryGreen}
                        />
                      )}
                    </View>
                    {!!stepTime && (
                      <Text style={styles.stepTime}>{stepTime}</Text>
                    )}
                    <Text
                      style={[
                        styles.stepSub,
                        isCurrent && styles.stepSubActive,
                      ]}
                    >
                      {historyMatch?.note || step.sub}
                    </Text>
                  </View>
                </View>
              );
            })}
          </View>
        </View>

        {/* Delivery Address */}
        {!!(parsedAddr.fullName || parsedAddr.area || parsedAddr.street) && (
          <View style={[styles.card, SHADOW]}>
            <View style={styles.cardHeaderRow}>
              <Text style={styles.sectionTitle}>Delivery Address</Text>
              <Ionicons name="location" size={18} color={COLORS.primaryGreen} />
            </View>
            <Text style={styles.addrName}>
              {parsedAddr.label || "Delivery"} • {parsedAddr.fullName || "Customer"}
            </Text>
            <Text style={styles.addrLine}>
              {[
                parsedAddr.houseNo,
                parsedAddr.street,
                parsedAddr.area,
                parsedAddr.city,
                parsedAddr.pincode,
              ]
                .filter(Boolean)
                .join(", ")}
            </Text>
            {!!parsedAddr.mobile && (
              <Text style={styles.addrMobile}>Phone: {parsedAddr.mobile}</Text>
            )}
          </View>
        )}

        {/* Order Items */}
        <View style={[styles.card, SHADOW]}>
          <Text style={styles.sectionTitle}>
            Order Items ({order.items.length})
          </Text>
          {order.items.map((item) => (
            <View key={item.id} style={styles.itemRow}>
              <Text style={styles.itemName}>
                {item.productName ||
                  (item as unknown as { name?: string }).name ||
                  "Fresh Produce"}{" "}
                × {item.quantity} ({item.unit})
              </Text>
              <Text style={styles.itemPrice}>₹{item.lineTotal}</Text>
            </View>
          ))}
          <View style={styles.totalRow}>
            <Text style={styles.totalLabel}>
              Total ({order.paymentMethod} • {order.paymentStatus})
            </Text>
            <Text style={styles.totalVal}>₹{order.totalAmount}</Text>
          </View>
        </View>
      </ScrollView>

      {/* In-App Invoice Modal */}
      <Modal
        visible={invoiceOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setInvoiceOpen(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Invoice #{order.orderNumber}</Text>
              <TouchableOpacity onPress={() => setInvoiceOpen(false)}>
                <Ionicons name="close" size={24} color={COLORS.foreground} />
              </TouchableOpacity>
            </View>
            <Text style={styles.modalMeta}>
              THE VEGGIES • Hyderabad Next-Day Delivery
            </Text>
            <Text style={styles.modalMeta}>
              Date: {placedTimeText || order.deliveryDate}
            </Text>
            <View style={styles.modalDivider} />
            {order.items.map((item) => (
              <View key={item.id} style={styles.itemRow}>
                <Text style={styles.itemName}>
                  {item.productName ||
                    (item as unknown as { name?: string }).name ||
                    "Fresh Produce"}{" "}
                  × {item.quantity}
                </Text>
                <Text style={styles.itemPrice}>₹{item.lineTotal}</Text>
              </View>
            ))}
            <View style={styles.modalDivider} />
            <View style={styles.invRow}>
              <Text style={styles.invLabel}>Subtotal</Text>
              <Text style={styles.invVal}>₹{order.subtotal}</Text>
            </View>
            <View style={styles.invRow}>
              <Text style={styles.invLabel}>Delivery Charge</Text>
              <Text style={styles.invVal}>₹{order.deliveryCharge}</Text>
            </View>
            <View style={styles.invRow}>
              <Text style={styles.invLabel}>Payment</Text>
              <Text style={styles.invVal}>
                {order.paymentMethod} ({order.paymentStatus})
              </Text>
            </View>
            <View style={[styles.invRow, { marginTop: 8 }]}>
              <Text style={styles.totalLabel}>Grand Total</Text>
              <Text style={styles.totalVal}>₹{order.totalAmount}</Text>
            </View>
            <TouchableOpacity
              onPress={() => setInvoiceOpen(false)}
              style={styles.closeBtn}
            >
              <Text style={styles.closeBtnText}>Close Invoice</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </ScreenBackground>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "transparent" },
  center: { flex: 1, alignItems: "center", justifyContent: "center", gap: 10 },
  empty: { fontSize: 15, color: COLORS.muted, fontWeight: "700" },
  scroll: { padding: 16, gap: 14, paddingBottom: 32 },
  headerBanner: {
    backgroundColor: "#F2F8EA",
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  orderIdLabel: { fontSize: 16, fontWeight: "900", color: COLORS.foreground },
  slotText: { fontSize: 12, color: COLORS.muted, marginTop: 2 },
  invoiceBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: COLORS.white,
    borderWidth: 1.5,
    borderColor: COLORS.primaryGreen,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
  },
  invoiceBtnText: { fontSize: 12, fontWeight: "800", color: COLORS.darkGreen },
  card: {
    backgroundColor: COLORS.white,
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  cardHeaderRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  sectionTitle: { fontSize: 15, fontWeight: "800", color: COLORS.foreground },
  statusBadge: {
    backgroundColor: COLORS.lightGreen,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  statusBadgeText: { fontSize: 11, fontWeight: "800", color: COLORS.darkGreen },
  timelineWrap: { marginTop: 8 },
  timelineItem: { flexDirection: "row", minHeight: 62 },
  railCol: { width: 34, alignItems: "center" },
  dot: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: "#E5E7EB",
    alignItems: "center",
    justifyContent: "center",
    zIndex: 2,
  },
  dotActive: {
    backgroundColor: "#4E9A16",
  },
  dotCurrent: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: "#4E9A16",
    borderWidth: 3,
    borderColor: "#D6F0BC",
  },
  connector: {
    width: 2.5,
    flex: 1,
    backgroundColor: "#E5E7EB",
    marginVertical: -2,
  },
  connectorActive: {
    backgroundColor: "#4E9A16",
  },
  stepContent: {
    flex: 1,
    marginLeft: 10,
    paddingBottom: 14,
    paddingHorizontal: 10,
    paddingTop: 2,
    borderRadius: 12,
  },
  stepContentActive: {
    backgroundColor: "#EFF8E6",
    paddingVertical: 10,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: "#CFE8B7",
  },
  stepTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  stepLabel: { fontSize: 15, fontWeight: "700", color: COLORS.muted },
  stepLabelActive: { color: "#1B2418", fontWeight: "900" },
  stepTime: { fontSize: 12, color: "#4B5563", marginTop: 2, fontWeight: "600" },
  stepSub: { fontSize: 12, color: COLORS.muted, marginTop: 2 },
  stepSubActive: { color: "#2D6114", fontWeight: "600" },
  addrName: { fontSize: 14, fontWeight: "800", color: COLORS.foreground },
  addrLine: { fontSize: 13, color: COLORS.muted, marginTop: 4, lineHeight: 18 },
  addrMobile: { fontSize: 12, color: COLORS.darkGreen, marginTop: 4, fontWeight: "700" },
  itemRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.lightGreen,
  },
  itemName: { fontSize: 13, color: COLORS.foreground, flex: 1 },
  itemPrice: { fontSize: 13, fontWeight: "700", color: COLORS.darkGreen },
  totalRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingTop: 12,
    marginTop: 4,
  },
  totalLabel: { fontSize: 14, fontWeight: "800", color: COLORS.foreground },
  totalVal: { fontSize: 16, fontWeight: "900", color: COLORS.darkGreen },
  modalBackdrop: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.45)",
    justifyContent: "flex-end",
  },
  modalCard: {
    backgroundColor: COLORS.white,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    maxHeight: "82%",
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 4,
  },
  modalTitle: { fontSize: 18, fontWeight: "900", color: COLORS.darkGreen },
  modalMeta: { fontSize: 12, color: COLORS.muted, marginTop: 2 },
  modalDivider: { height: 1, backgroundColor: COLORS.border, marginVertical: 12 },
  invRow: { flexDirection: "row", justifyContent: "space-between", marginVertical: 3 },
  invLabel: { fontSize: 13, color: COLORS.muted },
  invVal: { fontSize: 13, fontWeight: "700", color: COLORS.foreground },
  closeBtn: {
    marginTop: 18,
    backgroundColor: COLORS.primaryGreen,
    height: 46,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  closeBtnText: { color: COLORS.white, fontSize: 15, fontWeight: "800" },
});
