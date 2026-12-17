import React, { useCallback, useState } from "react";
import {
  Alert,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect, useNavigation } from "@react-navigation/native";
import { useRider } from "../context/RiderContext";
import { COLORS, SHADOW } from "../theme";

export function DashboardScreen() {
  const navigation = useNavigation<any>();
  const {
    user,
    riderProfile,
    stats,
    activeOrders,
    refreshDashboard,
    toggleOnline,
    syncGpsLocation,
  } = useRider();
  const [refreshing, setRefreshing] = useState(false);
  const [syncingGps, setSyncingGps] = useState(false);

  useFocusEffect(
    useCallback(() => {
      refreshDashboard();
    }, [refreshDashboard])
  );

  const handleRefresh = async () => {
    setRefreshing(true);
    await refreshDashboard();
    setRefreshing(false);
  };

  const handleSyncGps = async () => {
    setSyncingGps(true);
    const coords = await syncGpsLocation();
    setSyncingGps(false);
    if (coords) {
      Alert.alert(
        "GPS Location Synced",
        `Lat: ${coords.lat.toFixed(4)}, Lng: ${coords.lng.toFixed(4)}`
      );
    } else {
      Alert.alert("Location Permission", "Please enable GPS permission to sync live location.");
    }
  };

  const isOnline = riderProfile?.isOnline ?? false;

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.scroll}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={handleRefresh}
          tintColor={COLORS.primaryGreen}
        />
      }
    >
      {/* Duty Status Card */}
      <View style={[styles.dutyCard, SHADOW]}>
        <View style={{ flex: 1 }}>
          <Text style={styles.greeting}>Hello, {user?.name || "Partner"}</Text>
          <Text style={styles.code}>
            {riderProfile?.riderCode || "RDR"} • {riderProfile?.vehicleType || "Delivery"}
          </Text>
          <View style={styles.statusRow}>
            <View
              style={[
                styles.dot,
                { backgroundColor: isOnline ? COLORS.primaryGreen : COLORS.muted },
              ]}
            />
            <Text style={styles.statusLabel}>
              {isOnline ? "On Duty — Accepting Deliveries" : "Offline"}
            </Text>
          </View>
        </View>
        <Switch
          value={isOnline}
          onValueChange={toggleOnline}
          trackColor={{ false: "#CBD5E1", true: "#BBF7D0" }}
          thumbColor={isOnline ? COLORS.primaryGreen : "#64748B"}
        />
      </View>

      {/* Live GPS Sync Bar */}
      <TouchableOpacity
        onPress={handleSyncGps}
        disabled={syncingGps}
        style={[styles.gpsBtn, SHADOW]}
      >
        <Ionicons name="navigate-circle" size={20} color={COLORS.primaryGreen} />
        <Text style={styles.gpsBtnText}>
          {syncingGps
            ? "Syncing Live GPS..."
            : riderProfile?.currentLat
              ? `Live GPS Active (${riderProfile.currentLat.toFixed(3)}, ${riderProfile.currentLng?.toFixed(3)}) • Tap to Refresh`
              : "Tap to Sync Live GPS Location"}
        </Text>
      </TouchableOpacity>

      {/* 4 Stat Cards */}
      <View style={styles.statsGrid}>
        <View style={[styles.statCard, { backgroundColor: "#EFF8E5" }]}>
          <Text style={styles.statVal}>{stats.todaysOrders}</Text>
          <Text style={styles.statLabel}>Today&apos;s Orders</Text>
        </View>
        <View style={[styles.statCard, { backgroundColor: "#FFF3E0" }]}>
          <Text style={styles.statVal}>{stats.onTheWay}</Text>
          <Text style={styles.statLabel}>On The Way</Text>
        </View>
        <View style={[styles.statCard, { backgroundColor: "#EFF6FF" }]}>
          <Text style={styles.statVal}>{stats.completed}</Text>
          <Text style={styles.statLabel}>Completed</Text>
        </View>
        <View style={[styles.statCard, { backgroundColor: "#F3E8FF" }]}>
          <Text style={styles.statVal}>₹{stats.todaysEarnings}</Text>
          <Text style={styles.statLabel}>Today&apos;s Earnings</Text>
        </View>
      </View>

      {/* Active Assigned Deliveries */}
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>
          Active Deliveries ({activeOrders.length})
        </Text>
        <TouchableOpacity onPress={() => navigation.navigate("OrdersTab")}>
          <Text style={styles.seeAll}>View All</Text>
        </TouchableOpacity>
      </View>

      {activeOrders.length === 0 ? (
        <View style={[styles.emptyCard, SHADOW]}>
          <Ionicons name="bicycle-outline" size={38} color={COLORS.primaryGreen} />
          <Text style={styles.emptyTitle}>No active deliveries right now</Text>
          <Text style={styles.emptySub}>
            Stay Online to receive orders assigned by THE VEGGIES Admin.
          </Text>
        </View>
      ) : (
        activeOrders.map((asg) => (
          <TouchableOpacity
            key={asg.id}
            activeOpacity={0.88}
            onPress={() => navigation.navigate("OrderDetail", { assignment: asg })}
            style={[styles.orderCard, SHADOW]}
          >
            <View style={styles.orderTop}>
              <Text style={styles.orderNum}>#{asg.order.orderNumber}</Text>
              <View style={styles.pill}>
                <Text style={styles.pillText}>{asg.status.replaceAll("_", " ")}</Text>
              </View>
            </View>
            <Text style={styles.custName}>
              {asg.order.user?.name || "Customer"} • ₹{asg.order.totalAmount} (
              {asg.order.paymentMethod})
            </Text>
            <Text style={styles.slotText}>
              {asg.order.deliveryDate} • {asg.order.deliverySlotLabel}
            </Text>
            <View style={styles.tapRow}>
              <Text style={styles.tapHint}>Tap to update status &amp; navigate</Text>
              <Ionicons name="chevron-forward" size={16} color={COLORS.primaryGreen} />
            </View>
          </TouchableOpacity>
        ))
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.softBg },
  scroll: { padding: 16, gap: 14, paddingBottom: 32 },
  dutyCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.white,
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  greeting: { fontSize: 18, fontWeight: "900", color: COLORS.foreground },
  code: { fontSize: 12, color: COLORS.muted, marginTop: 2, fontWeight: "600" },
  statusRow: { flexDirection: "row", alignItems: "center", gap: 6, marginTop: 8 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  statusLabel: { fontSize: 12, fontWeight: "700", color: COLORS.darkGreen },
  gpsBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: COLORS.white,
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  gpsBtnText: { flex: 1, fontSize: 12, fontWeight: "700", color: COLORS.darkGreen },
  statsGrid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  statCard: {
    width: "48.4%",
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  statVal: { fontSize: 22, fontWeight: "900", color: COLORS.foreground },
  statLabel: { fontSize: 12, color: COLORS.muted, fontWeight: "700", marginTop: 2 },
  sectionHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  sectionTitle: { fontSize: 16, fontWeight: "900", color: COLORS.foreground },
  seeAll: { fontSize: 13, fontWeight: "800", color: COLORS.primaryGreen },
  emptyCard: {
    backgroundColor: COLORS.white,
    borderRadius: 18,
    padding: 28,
    alignItems: "center",
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  emptyTitle: { fontSize: 15, fontWeight: "800", color: COLORS.foreground, marginTop: 8 },
  emptySub: { fontSize: 12, color: COLORS.muted, textAlign: "center", marginTop: 4 },
  orderCard: {
    backgroundColor: COLORS.white,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 4,
  },
  orderTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  orderNum: { fontSize: 15, fontWeight: "900", color: COLORS.darkGreen },
  pill: { backgroundColor: COLORS.lightGreen, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 },
  pillText: { fontSize: 11, fontWeight: "800", color: COLORS.darkGreen },
  custName: { fontSize: 13, fontWeight: "700", color: COLORS.foreground, marginTop: 2 },
  slotText: { fontSize: 12, color: COLORS.muted },
  tapRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginTop: 6 },
  tapHint: { fontSize: 12, fontWeight: "700", color: COLORS.primaryGreen },
});
