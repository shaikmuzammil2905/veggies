import React, { useCallback, useMemo, useState } from "react";
import {
  FlatList,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect, useNavigation } from "@react-navigation/native";
import { useRider } from "../context/RiderContext";
import { RiderShellHeader } from "../components/RiderShellHeader";
import { COLORS, SHADOW } from "../theme";

const FILTERS = [
  { key: "ALL", label: "All" },
  { key: "NEW", label: "New" },
  { key: "ONGOING", label: "Ongoing" },
  { key: "COMPLETED", label: "Completed" },
  { key: "CANCELLED", label: "Failed" },
];

export function OrdersScreen() {
  const navigation = useNavigation<any>();
  const { allOrders, refreshOrders } = useRider();
  const [filter, setFilter] = useState("ALL");
  const [query, setQuery] = useState("");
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

  const filteredOrders = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return allOrders;
    return allOrders.filter(
      (a) =>
        a.order.orderNumber.toLowerCase().includes(q) ||
        (a.order.user?.name || "").toLowerCase().includes(q) ||
        (a.order.addressSnapshot || "").toLowerCase().includes(q)
    );
  }, [allOrders, query]);

  return (
    <View style={styles.container}>
      <RiderShellHeader title="Assigned Orders" activeKey="Orders" />

      <View style={styles.searchWrap}>
        <View style={styles.searchBox}>
          <Ionicons name="search" size={18} color={COLORS.muted} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Search by Order ID, customer, or area..."
            placeholderTextColor={COLORS.muted}
            style={styles.searchInput}
          />
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterRow}
        >
          {FILTERS.map((f) => {
            const active = filter === f.key;
            return (
              <TouchableOpacity
                key={f.key}
                onPress={() => handleFilter(f.key)}
                style={[styles.chip, active && styles.chipActive]}
              >
                <Text style={[styles.chipText, active && styles.chipTextActive]}>
                  {f.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      <FlatList
        data={filteredOrders}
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
            <Text style={styles.emptyText}>No assigned orders found.</Text>
          </View>
        }
        renderItem={({ item }) => {
          let addr: Record<string, string> = {};
          try {
            addr = JSON.parse(item.order.addressSnapshot || "{}") || {};
          } catch {
            addr = {};
          }
          const addrLine = [addr.houseNo, addr.street, addr.area, addr.city]
            .filter(Boolean)
            .join(", ");
          const itemCount = item.order.items?.length || 0;

          return (
            <TouchableOpacity
              activeOpacity={0.88}
              onPress={() => navigation.navigate("OrderDetail", { assignment: item })}
              style={[styles.card, SHADOW]}
            >
              <View style={styles.topRow}>
                <Text style={styles.orderNum}>#{item.order.orderNumber}</Text>
                <View style={styles.badge}>
                  <Text style={styles.badgeText}>
                    {item.status.replaceAll("_", " ")}
                  </Text>
                </View>
                <View style={styles.slotWrap}>
                  <Ionicons name="time-outline" size={13} color={COLORS.muted} />
                  <Text style={styles.slotText} numberOfLines={1}>
                    {item.order.deliverySlotLabel}
                  </Text>
                </View>
              </View>

              <View style={styles.midRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.custName}>
                    {item.order.user?.name || addr.fullName || "Customer"}
                  </Text>
                  <View style={styles.addrRow}>
                    <Ionicons name="location-outline" size={14} color={COLORS.primaryGreen} />
                    <Text style={styles.addrText} numberOfLines={1}>
                      {addrLine || "Hyderabad"}
                    </Text>
                  </View>
                  <Text style={styles.itemsPay}>
                    {itemCount} items • {item.order.paymentMethod}
                  </Text>
                </View>
                <View style={styles.rightCol}>
                  <Text style={styles.totalAmt}>₹{item.order.totalAmount}</Text>
                  <Text style={styles.detailsLink}>Details &gt;</Text>
                </View>
              </View>
            </TouchableOpacity>
          );
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.softBg },
  searchWrap: {
    paddingTop: 12,
    paddingBottom: 6,
    gap: 10,
  },
  searchBox: {
    marginHorizontal: 14,
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.white,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 12,
    height: 44,
    gap: 8,
  },
  searchInput: { flex: 1, fontSize: 13, color: COLORS.foreground },
  filterRow: { paddingHorizontal: 14, gap: 8 },
  chip: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  chipActive: { backgroundColor: "#147221", borderColor: "#147221" },
  chipText: { fontSize: 13, fontWeight: "700", color: COLORS.foreground },
  chipTextActive: { color: COLORS.white },
  list: { padding: 14, gap: 12, flexGrow: 1 },
  emptyWrap: { flex: 1, alignItems: "center", justifyContent: "center", paddingVertical: 70 },
  emptyText: { fontSize: 14, fontWeight: "700", color: COLORS.muted, marginTop: 8 },
  card: {
    backgroundColor: COLORS.white,
    borderRadius: 18,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 10,
  },
  topRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  orderNum: { fontSize: 15, fontWeight: "900", color: COLORS.foreground },
  badge: {
    backgroundColor: "#E8F5E0",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  badgeText: { fontSize: 11, fontWeight: "800", color: "#15803D" },
  slotWrap: { flex: 1, flexDirection: "row", alignItems: "center", gap: 3, justifyContent: "flex-end" },
  slotText: { fontSize: 11, color: COLORS.muted, flexShrink: 1 },
  midRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  custName: { fontSize: 15, fontWeight: "800", color: COLORS.foreground },
  addrRow: { flexDirection: "row", alignItems: "center", gap: 4, marginTop: 3 },
  addrText: { fontSize: 12, color: COLORS.muted, flex: 1 },
  itemsPay: { fontSize: 12, color: COLORS.muted, marginTop: 4 },
  rightCol: { alignItems: "flex-end", gap: 4 },
  totalAmt: { fontSize: 16, fontWeight: "900", color: "#147221" },
  detailsLink: { fontSize: 12, fontWeight: "800", color: "#147221" },
});
