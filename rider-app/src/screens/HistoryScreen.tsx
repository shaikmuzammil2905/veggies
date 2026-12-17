import React, { useCallback, useMemo, useState } from "react";
import {
  FlatList,
  RefreshControl,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect, useNavigation } from "@react-navigation/native";
import { useRider } from "../context/RiderContext";
import { RiderShellHeader } from "../components/RiderShellHeader";
import { COLORS, SHADOW } from "../theme";

export function HistoryScreen() {
  const navigation = useNavigation<any>();
  const { allOrders, refreshOrders } = useRider();
  const [refreshing, setRefreshing] = useState(false);

  useFocusEffect(
    useCallback(() => {
      refreshOrders("ALL");
    }, [refreshOrders])
  );

  const historyList = useMemo(
    () =>
      allOrders.filter((a) =>
        ["DELIVERED", "FAILED", "CANCELLED"].includes(a.status)
      ),
    [allOrders]
  );

  const completedCount = historyList.filter((a) => a.status === "DELIVERED").length;
  const failedCount = historyList.filter((a) =>
    ["FAILED", "CANCELLED"].includes(a.status)
  ).length;
  const totalCount = completedCount + failedCount;
  const successRate =
    totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 100;
  const deliveredValue = historyList
    .filter((a) => a.status === "DELIVERED")
    .reduce((s, a) => s + Number(a.order.totalAmount || 0), 0);

  return (
    <View style={styles.root}>
      <RiderShellHeader title="Delivery History" activeKey="History" />
      <FlatList
        data={historyList}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={async () => {
              setRefreshing(true);
              await refreshOrders("ALL");
              setRefreshing(false);
            }}
            tintColor={COLORS.primaryGreen}
          />
        }
        ListHeaderComponent={
          <View style={{ gap: 14, marginBottom: 6 }}>
            <View style={[styles.analysisCard, SHADOW]}>
              <View style={styles.analysisHeader}>
                <View style={styles.titleRow}>
                  <Ionicons name="bar-chart-outline" size={18} color="#147221" />
                  <Text style={styles.analysisTitle}>Past Delivery Analysis</Text>
                </View>
                <TouchableOpacity onPress={() => navigation.navigate("Earnings")}>
                  <Text style={styles.analyticsLink}>Earnings Analytics →</Text>
                </TouchableOpacity>
              </View>

              <View style={styles.grid}>
                <View style={[styles.tile, { backgroundColor: "#F2FBF0" }]}>
                  <Text style={styles.tileLabel}>Completed Trips</Text>
                  <Text style={styles.tileVal}>{completedCount}</Text>
                </View>
                <View style={[styles.tile, { backgroundColor: "#FEF2F2" }]}>
                  <Text style={styles.tileLabel}>Failed Trips</Text>
                  <Text style={[styles.tileVal, { color: COLORS.danger }]}>
                    {failedCount}
                  </Text>
                </View>
                <View style={[styles.tile, { backgroundColor: "#F2FBF0" }]}>
                  <Text style={styles.tileLabel}>Success Rate</Text>
                  <Text style={styles.tileVal}>{successRate}%</Text>
                </View>
                <View style={[styles.tile, { backgroundColor: "#F2FBF0" }]}>
                  <Text style={styles.tileLabel}>Order Value Delivered</Text>
                  <Text style={styles.tileVal}>₹{deliveredValue}</Text>
                </View>
              </View>
            </View>

            <Text style={styles.sectionTitle}>Completed &amp; Failed Trips</Text>
          </View>
        }
        ListEmptyComponent={
          <View style={[styles.emptyCard, SHADOW]}>
            <Text style={styles.emptyText}>No completed or failed trips yet.</Text>
          </View>
        }
        renderItem={({ item }) => {
          const isDelivered = item.status === "DELIVERED";
          return (
            <TouchableOpacity
              activeOpacity={0.88}
              onPress={() => navigation.navigate("OrderDetail", { assignment: item })}
              style={[styles.tripCard, SHADOW]}
            >
              <View
                style={[
                  styles.tripIcon,
                  !isDelivered && { backgroundColor: COLORS.dangerBg },
                ]}
              >
                <Ionicons
                  name={isDelivered ? "checkmark-circle-outline" : "close-circle-outline"}
                  size={22}
                  color={isDelivered ? "#16A34A" : COLORS.danger}
                />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.tripTitle}>
                  #{item.order.orderNumber} • {item.order.user?.name || "Customer"}
                </Text>
                <Text style={styles.tripDate}>
                  {new Date(item.deliveredAt || item.assignedAt).toLocaleString("en-IN")}
                </Text>
              </View>
              <View style={{ alignItems: "flex-end" }}>
                <Text style={styles.tripAmt}>₹{item.order.totalAmount}</Text>
                <Text
                  style={[
                    styles.tripStatus,
                    !isDelivered && { color: COLORS.danger },
                  ]}
                >
                  {item.status}
                </Text>
              </View>
            </TouchableOpacity>
          );
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.softBg },
  list: { padding: 14, gap: 10, paddingBottom: 28 },
  analysisCard: {
    backgroundColor: COLORS.white,
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 12,
  },
  analysisHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  titleRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  analysisTitle: { fontSize: 15, fontWeight: "900", color: COLORS.darkGreen },
  analyticsLink: { fontSize: 12, fontWeight: "800", color: "#147221" },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  tile: {
    width: "48.3%",
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  tileLabel: { fontSize: 11, color: COLORS.muted, fontWeight: "700" },
  tileVal: { fontSize: 22, fontWeight: "900", color: "#147221", marginTop: 4 },
  sectionTitle: { fontSize: 16, fontWeight: "900", color: COLORS.foreground },
  emptyCard: {
    backgroundColor: COLORS.white,
    borderRadius: 16,
    padding: 24,
    alignItems: "center",
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  emptyText: { fontSize: 13, color: COLORS.muted, fontWeight: "600" },
  tripCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.white,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 12,
  },
  tripIcon: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: "#EDF9EB",
    alignItems: "center",
    justifyContent: "center",
  },
  tripTitle: { fontSize: 14, fontWeight: "800", color: COLORS.foreground },
  tripDate: { fontSize: 11, color: COLORS.muted, marginTop: 2 },
  tripAmt: { fontSize: 15, fontWeight: "900", color: "#147221" },
  tripStatus: { fontSize: 11, fontWeight: "800", color: "#16A34A", marginTop: 2 },
});
