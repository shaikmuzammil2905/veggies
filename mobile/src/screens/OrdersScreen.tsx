import React, { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  RefreshControl,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import { apiFetch } from "../api/client";
import { useApp } from "../context/AppContext";
import { OrderRecord } from "../types";
import { COLORS, SHADOW } from "../theme";

export function OrdersScreen() {
  const navigation = useNavigation<any>();
  const { user, localOrders, addToCart, refreshCart, showInAppBanner } = useApp();
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadOrders = useCallback(async () => {
    if (!user) {
      setOrders([]);
      setLoading(false);
      setRefreshing(false);
      return;
    }
    try {
      const accountMode = user.accountType === "B2B" ? "B2B" : "B2C";
      const res = await apiFetch<{ orders?: OrderRecord[] }>(
        `/api/orders?type=${accountMode}`,
        { cache: "no-store" }
      );
      const apiOrders = (res.orders || []).filter(
        (o) => o.buyerAccountType === accountMode
      );
      const apiNums = new Set(apiOrders.map((o) => o.orderNumber));
      const merged = [
        ...apiOrders,
        ...localOrders.filter(
          (o) => o.buyerAccountType === accountMode && !apiNums.has(o.orderNumber)
        ),
      ];
      setOrders(merged);
    } catch {
      const accountMode = user.accountType === "B2B" ? "B2B" : "B2C";
      setOrders(localOrders.filter((o) => o.buyerAccountType === accountMode));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [localOrders, user]);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  const handleReorder = async (order: OrderRecord) => {
    try {
      await apiFetch(`/api/orders/${order.id}/reorder`, { method: "POST" });
      await refreshCart();
      showInAppBanner({
        title: "Items Added",
        message: "Previous order items added to your cart.",
        type: "INFO",
      });
      navigation.navigate("MainTabs", { screen: "CartTab" });
    } catch {
      try {
        for (const item of order.items) {
          const itemName =
            item.productName ||
            (item as unknown as { name?: string }).name ||
            "Fresh Produce";
          const itemSlug =
            (item as unknown as { slug?: string }).slug || item.productId;
          const itemImage =
            (item as unknown as { image?: string }).image || "";
          await addToCart(item.productId, item.quantity, {
            name: itemName,
            slug: itemSlug,
            unit: item.unit || "1 Unit",
            stock: 100,
            primaryImage: itemImage,
            effectivePrice: item.unitPrice,
            b2cPrice: item.unitPrice,
          });
        }
        showInAppBanner({
          title: "Items Added",
          message: "Previous order items added to your basket.",
          type: "INFO",
        });
        navigation.navigate("MainTabs", { screen: "CartTab" });
      } catch (err) {
        showInAppBanner({
          title: "Reorder Failed",
          message: err instanceof Error ? err.message : "Could not reorder",
          type: "ERROR",
        });
      }
    }
  };

  if (!user) {
    return (
      <View style={styles.center}>
        <Ionicons name="receipt-outline" size={48} color={COLORS.primaryGreen} />
        <Text style={styles.emptyTitle}>Sign in to view your orders</Text>
        <TouchableOpacity
          onPress={() => navigation.navigate("Login")}
          style={styles.loginBtn}
        >
          <Text style={styles.loginBtnText}>Sign In</Text>
        </TouchableOpacity>
      </View>
    );
  }

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={COLORS.primaryGreen} />
      </View>
    );
  }

  return (
    <FlatList
      style={styles.container}
      contentContainerStyle={styles.list}
      data={orders}
      keyExtractor={(item) => item.id}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => {
            setRefreshing(true);
            loadOrders();
          }}
          tintColor={COLORS.primaryGreen}
        />
      }
      ListEmptyComponent={
        <View style={styles.center}>
          <Text style={styles.emptySub}>You have not placed any orders yet.</Text>
        </View>
      }
      renderItem={({ item }) => (
        <View style={[styles.card, SHADOW]}>
          <View style={styles.topRow}>
            <Text style={styles.orderNum}>#{item.orderNumber}</Text>
            <View style={styles.statusPill}>
              <Text style={styles.statusText}>{item.status.replaceAll("_", " ")}</Text>
            </View>
          </View>
          <Text style={styles.meta}>
            {item.deliveryDate} • {item.deliverySlotLabel}
          </Text>
          <Text style={styles.itemsPreview} numberOfLines={2}>
            {item.items
              .map(
                (i) =>
                  `${i.productName || (i as unknown as { name?: string }).name || "Fresh Produce"} ×${i.quantity}`
              )
              .join(", ")}
          </Text>

          <View style={styles.bottomRow}>
            <Text style={styles.total}>₹{item.totalAmount}</Text>
            <View style={styles.btnRow}>
              <TouchableOpacity
                onPress={() => handleReorder(item)}
                style={styles.outlineBtn}
              >
                <Text style={styles.outlineText}>Reorder</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() =>
                  navigation.navigate("OrderTrack", {
                    id: item.orderNumber,
                    order: item,
                  })
                }
                style={styles.trackBtn}
              >
                <Text style={styles.trackText}>Track</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      )}
    />
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "transparent" },
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 32,
    backgroundColor: "transparent",
  },
  list: { padding: 16, gap: 12 },
  emptyTitle: { fontSize: 16, fontWeight: "800", color: COLORS.foreground, marginTop: 12 },
  emptySub: { fontSize: 14, color: COLORS.muted },
  loginBtn: {
    marginTop: 14,
    backgroundColor: COLORS.primaryGreen,
    paddingHorizontal: 22,
    paddingVertical: 11,
    borderRadius: 12,
  },
  loginBtnText: { color: COLORS.white, fontSize: 14, fontWeight: "800" },
  card: {
    backgroundColor: COLORS.white,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  topRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  orderNum: { fontSize: 15, fontWeight: "900", color: COLORS.foreground },
  statusPill: {
    backgroundColor: COLORS.lightGreen,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 10,
  },
  statusText: { fontSize: 11, fontWeight: "800", color: COLORS.darkGreen },
  meta: { fontSize: 12, color: COLORS.muted, marginTop: 4 },
  itemsPreview: { fontSize: 13, color: COLORS.foreground, marginTop: 8 },
  bottomRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: COLORS.lightGreen,
  },
  total: { fontSize: 16, fontWeight: "900", color: COLORS.darkGreen },
  btnRow: { flexDirection: "row", gap: 8 },
  outlineBtn: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.primaryGreen,
  },
  outlineText: { fontSize: 12, fontWeight: "700", color: COLORS.primaryGreen },
  trackBtn: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 10,
    backgroundColor: COLORS.primaryGreen,
  },
  trackText: { fontSize: 12, fontWeight: "700", color: COLORS.white },
});
