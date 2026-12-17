import React, { useCallback, useState } from "react";
import { FlatList, RefreshControl, StyleSheet, Text, View } from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import { useRider } from "../context/RiderContext";
import { COLORS, SHADOW } from "../theme";

export function EarningsScreen() {
  const { earningsSummary, earningsList, refreshEarnings } = useRider();
  const [refreshing, setRefreshing] = useState(false);

  useFocusEffect(
    useCallback(() => {
      refreshEarnings();
    }, [refreshEarnings])
  );

  return (
    <FlatList
      style={styles.container}
      contentContainerStyle={styles.list}
      data={earningsList}
      keyExtractor={(item) => item.id}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={async () => {
            setRefreshing(true);
            await refreshEarnings();
            setRefreshing(false);
          }}
          tintColor={COLORS.primaryGreen}
        />
      }
      ListHeaderComponent={
        <View style={{ gap: 12, marginBottom: 6 }}>
          <View style={[styles.heroCard, SHADOW]}>
            <Text style={styles.heroLabel}>Lifetime Earnings</Text>
            <Text style={styles.heroVal}>₹{earningsSummary.lifetime}</Text>
            <Text style={styles.heroSub}>
              {earningsSummary.completedDeliveries} completed deliveries
            </Text>
          </View>

          <View style={styles.grid}>
            <View style={styles.tile}>
              <Text style={styles.tileVal}>₹{earningsSummary.today}</Text>
              <Text style={styles.tileLabel}>Today</Text>
            </View>
            <View style={styles.tile}>
              <Text style={styles.tileVal}>₹{earningsSummary.weekly}</Text>
              <Text style={styles.tileLabel}>This Week</Text>
            </View>
            <View style={styles.tile}>
              <Text style={styles.tileVal}>₹{earningsSummary.pendingSettlement}</Text>
              <Text style={styles.tileLabel}>Pending Payout</Text>
            </View>
            <View style={styles.tile}>
              <Text style={styles.tileVal}>₹{earningsSummary.paidSettlement}</Text>
              <Text style={styles.tileLabel}>Paid Out</Text>
            </View>
          </View>

          <Text style={styles.sectionTitle}>Payout History</Text>
        </View>
      }
      ListEmptyComponent={
        <View style={styles.emptyCard}>
          <Text style={styles.emptyText}>No earnings recorded yet.</Text>
        </View>
      }
      renderItem={({ item }) => (
        <View style={[styles.rowCard, SHADOW]}>
          <View>
            <Text style={styles.orderNum}>#{item.order.orderNumber}</Text>
            <Text style={styles.dateText}>
              {new Date(item.createdAt).toLocaleDateString("en-IN")}
            </Text>
          </View>
          <View style={{ alignItems: "flex-end" }}>
            <Text style={styles.amount}>+₹{item.totalEarning}</Text>
            <Text
              style={[
                styles.status,
                {
                  color:
                    item.payoutStatus === "PAID"
                      ? COLORS.primaryGreen
                      : COLORS.amber,
                },
              ]}
            >
              {item.payoutStatus}
            </Text>
          </View>
        </View>
      )}
    />
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.softBg },
  list: { padding: 16, gap: 10, paddingBottom: 32 },
  heroCard: {
    backgroundColor: COLORS.primaryGreen,
    borderRadius: 20,
    padding: 20,
  },
  heroLabel: { color: "#DCFCE7", fontSize: 12, fontWeight: "700" },
  heroVal: { color: COLORS.white, fontSize: 32, fontWeight: "900", marginTop: 4 },
  heroSub: { color: "#DCFCE7", fontSize: 12, marginTop: 4, fontWeight: "600" },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  tile: {
    width: "48.4%",
    backgroundColor: COLORS.white,
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  tileVal: { fontSize: 18, fontWeight: "900", color: COLORS.foreground },
  tileLabel: { fontSize: 12, color: COLORS.muted, fontWeight: "700", marginTop: 2 },
  sectionTitle: { fontSize: 16, fontWeight: "900", color: COLORS.foreground },
  emptyCard: {
    backgroundColor: COLORS.white,
    borderRadius: 14,
    padding: 24,
    alignItems: "center",
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  emptyText: { fontSize: 13, color: COLORS.muted, fontWeight: "600" },
  rowCard: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: COLORS.white,
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  orderNum: { fontSize: 14, fontWeight: "800", color: COLORS.foreground },
  dateText: { fontSize: 11, color: COLORS.muted, marginTop: 2 },
  amount: { fontSize: 15, fontWeight: "900", color: COLORS.darkGreen },
  status: { fontSize: 11, fontWeight: "800", marginTop: 2 },
});
