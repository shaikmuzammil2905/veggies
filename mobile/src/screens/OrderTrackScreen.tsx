import React, { useEffect, useState } from "react";
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useRoute } from "@react-navigation/native";
import { apiFetch } from "../api/client";
import { useApp } from "../context/AppContext";
import { ScreenBackground } from "../components/ScreenBackground";
import { OrderRecord } from "../types";
import { COLORS, SHADOW } from "../theme";

const STEPS = ["PLACED", "CONFIRMED", "PACKED", "OUT_FOR_DELIVERY", "DELIVERED"];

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

  useEffect(() => {
    if (localMatch && !order) {
      setOrder(localMatch);
      setLoading(false);
    }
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
          <Text style={styles.empty}>Order not found.</Text>
        </View>
      </ScreenBackground>
    );
  }

  const currentIdx = Math.max(0, STEPS.indexOf(order.status));

  return (
    <ScreenBackground>
      <ScrollView style={styles.container} contentContainerStyle={styles.scroll}>
      <View style={[styles.card, SHADOW]}>
        <Text style={styles.orderNum}>Order #{order.orderNumber}</Text>
        <Text style={styles.slot}>
          {order.deliveryDate} • {order.deliverySlotLabel}
        </Text>
        <View style={styles.badge}>
          <Text style={styles.badgeText}>{order.status.replaceAll("_", " ")}</Text>
        </View>
      </View>

      <View style={[styles.card, SHADOW]}>
        <Text style={styles.sectionTitle}>Live Delivery Timeline</Text>
        <View style={{ marginTop: 12, gap: 14 }}>
          {STEPS.map((step, idx) => {
            const done = currentIdx >= idx;
            return (
              <View key={step} style={styles.stepRow}>
                <View style={[styles.stepDot, done && styles.stepDotActive]}>
                  {done && <Ionicons name="checkmark" size={13} color={COLORS.white} />}
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.stepLabel, done && styles.stepLabelActive]}>
                    {step.replaceAll("_", " ")}
                  </Text>
                </View>
              </View>
            );
          })}
        </View>
      </View>

      <View style={[styles.card, SHADOW]}>
        <Text style={styles.sectionTitle}>Order Items ({order.items.length})</Text>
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
          <Text style={styles.totalLabel}>Total ({order.paymentMethod})</Text>
          <Text style={styles.totalVal}>₹{order.totalAmount}</Text>
        </View>
      </View>
      </ScrollView>
    </ScreenBackground>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "transparent" },
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  empty: { fontSize: 14, color: COLORS.muted },
  scroll: { padding: 16, gap: 14 },
  card: {
    backgroundColor: COLORS.white,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  orderNum: { fontSize: 18, fontWeight: "900", color: COLORS.foreground },
  slot: { fontSize: 12, color: COLORS.muted, marginTop: 4 },
  badge: {
    alignSelf: "flex-start",
    marginTop: 10,
    backgroundColor: COLORS.lightGreen,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 10,
  },
  badgeText: { fontSize: 12, fontWeight: "800", color: COLORS.darkGreen },
  sectionTitle: { fontSize: 15, fontWeight: "800", color: COLORS.foreground },
  stepRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  stepDot: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: COLORS.border,
    backgroundColor: COLORS.white,
    alignItems: "center",
    justifyContent: "center",
  },
  stepDotActive: {
    backgroundColor: COLORS.primaryGreen,
    borderColor: COLORS.primaryGreen,
  },
  stepLabel: { fontSize: 13, fontWeight: "600", color: COLORS.muted },
  stepLabelActive: { color: COLORS.foreground, fontWeight: "800" },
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
  totalVal: { fontSize: 17, fontWeight: "900", color: COLORS.darkGreen },
});
