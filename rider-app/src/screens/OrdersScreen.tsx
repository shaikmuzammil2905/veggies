import React, { useCallback, useState } from "react";
import {
  FlatList,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect, useNavigation } from "@react-navigation/native";
import { useRider } from "../context/RiderContext";
import { COLORS, SHADOW } from "../theme";

const FILTERS = ["ALL", "NEW", "ONGOING", "COMPLETED", "CANCELLED"];

export function OrdersScreen() {
  const navigation = useNavigation<any>();
  const { allOrders, refreshOrders } = useRider();
  const [filter, setFilter] = useState("ALL");
  const [refreshing, setRefreshing] = useState(false);

  useFocusEffect(
    useCallback(() => {
      refreshOrders(filter);
    }, [filter, refreshOrders])
  );

  const handleFilter = async (next: string) => {
    setFilter(next);
    await refreshOrders(next);
  };

  return (
    <View style={styles.container}>
      <View style={styles.filterWrap}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterRow}
        >
          {FILTERS.map((f) => {
            const active = filter === f;
            return (
              <TouchableOpacity
                key={f}
                onPress={() => handleFilter(f)}
                style={[styles.chip, active && styles.chipActive]}
              >
                <Text style={[styles.chipText, active && styles.chipTextActive]}>
                  {f}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      <FlatList
        data={allOrders}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={async () => {
              setRefreshing(true);
              await refreshOrders(filter);
              setRefreshing(false);
            }}
            tintColor={COLORS.primaryGreen}
          />
        }
        ListEmptyComponent={
          <View style={styles.emptyWrap}>
            <Ionicons name="receipt-outline" size={44} color={COLORS.muted} />
            <Text style={styles.emptyText}>No {filter.toLowerCase()} orders found.</Text>
          </View>
        }
        renderItem={({ item }) => (
          <TouchableOpacity
            activeOpacity={0.88}
            onPress={() => navigation.navigate("OrderDetail", { assignment: item })}
            style={[styles.card, SHADOW]}
          >
            <View style={styles.topRow}>
              <Text style={styles.orderNum}>#{item.order.orderNumber}</Text>
              <View style={styles.badge}>
                <Text style={styles.badgeText}>{item.status.replaceAll("_", " ")}</Text>
              </View>
            </View>
            <Text style={styles.meta}>
              {item.order.user?.name || "Customer"} • ₹{item.order.totalAmount} (
              {item.order.paymentMethod})
            </Text>
            <Text style={styles.slot}>
              {item.order.deliveryDate} • {item.order.deliverySlotLabel}
            </Text>
          </TouchableOpacity>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.softBg },
  filterWrap: { backgroundColor: COLORS.white, borderBottomWidth: 1, borderBottomColor: COLORS.border },
  filterRow: { paddingHorizontal: 14, paddingVertical: 10, gap: 8 },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: COLORS.lightGreen,
  },
  chipActive: { backgroundColor: COLORS.primaryGreen },
  chipText: { fontSize: 12, fontWeight: "800", color: COLORS.darkGreen },
  chipTextActive: { color: COLORS.white },
  list: { padding: 14, gap: 10, flexGrow: 1 },
  emptyWrap: { flex: 1, alignItems: "center", justifyContent: "center", paddingVertical: 70 },
  emptyText: { fontSize: 14, fontWeight: "700", color: COLORS.muted, marginTop: 8 },
  card: {
    backgroundColor: COLORS.white,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 4,
  },
  topRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  orderNum: { fontSize: 15, fontWeight: "900", color: COLORS.darkGreen },
  badge: { backgroundColor: COLORS.lightGreen, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 },
  badgeText: { fontSize: 11, fontWeight: "800", color: COLORS.darkGreen },
  meta: { fontSize: 13, fontWeight: "700", color: COLORS.foreground },
  slot: { fontSize: 12, color: COLORS.muted },
});
