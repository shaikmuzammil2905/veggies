import React, { useCallback, useState } from "react";
import {
  Alert,
  Image,
  Linking,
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
import { RiderShellHeader } from "../components/RiderShellHeader";
import { COLORS, SHADOW } from "../theme";

export function DashboardScreen() {
  const navigation = useNavigation<any>();
  const {
    user,
    riderProfile,
    stats,
    activeOrders,
    refreshDashboard,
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
        "GPS Synced",
        `Lat: ${coords.lat.toFixed(4)}, Lng: ${coords.lng.toFixed(4)}`
      );
    } else {
      Alert.alert("Location Permission", "Please enable GPS permission to sync location.");
    }
  };

  const firstName = (user?.name || "Partner").split(" ")[0];
  const isOnline = riderProfile?.isOnline ?? false;
  const lat = riderProfile?.currentLat ?? 17.4948;
  const lng = riderProfile?.currentLng ?? 78.3996;
  const primaryActive = activeOrders[0];

  const openNavigate = () => {
    if (primaryActive) {
      let addr: Record<string, string> = {};
      try {
        addr = JSON.parse(primaryActive.order.addressSnapshot || "{}") || {};
      } catch {
        addr = {};
      }
      const q = encodeURIComponent(
        [addr.houseNo, addr.street, addr.area, addr.city, addr.pincode]
          .filter(Boolean)
          .join(", ") || `${lat},${lng}`
      );
      Linking.openURL(`https://www.google.com/maps/dir/?api=1&destination=${q}`);
    } else {
      Linking.openURL(`https://www.google.com/maps/search/?api=1&query=${lat},${lng}`);
    }
  };

  const callCustomer = () => {
    const phone = primaryActive?.order.user?.mobile;
    if (phone) {
      Linking.openURL(`tel:${phone}`);
    } else {
      Alert.alert("No Active Order", "Assign or open an active delivery to call the customer.");
    }
  };

  return (
    <View style={styles.root}>
      <RiderShellHeader title="The Veggies" activeKey="Home" />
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
        {/* Hero Banner matching image copy 25.png */}
        <View style={[styles.heroCard, SHADOW]}>
          <Image
            source={require("../../assets/rider-hero.jpg")}
            style={styles.heroImg}
            resizeMode="cover"
          />
          <View style={styles.heroOverlay}>
            <Text style={styles.heroTitle}>Hi {firstName} 👋</Text>
            <Text style={styles.heroSub}>
              {isOnline ? "You're Online" : "You're Offline"}
            </Text>
            <View style={styles.heroActions}>
              <View style={styles.codeBadge}>
                <View
                  style={[
                    styles.codeDot,
                    { backgroundColor: isOnline ? "#16A34A" : COLORS.muted },
                  ]}
                />
                <Text style={styles.codeText}>
                  {riderProfile?.riderCode || "RDR-101"}
                </Text>
              </View>
              <TouchableOpacity
                onPress={handleSyncGps}
                disabled={syncingGps}
                style={styles.syncBtn}
              >
                <Ionicons name="location-outline" size={14} color={COLORS.white} />
                <Text style={styles.syncBtnText}>
                  {syncingGps ? "Syncing..." : "Sync GPS"}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>

        {/* 4 Stat Cards matching image copy 25.png */}
        <View style={styles.statsGrid}>
          <View style={[styles.statCard, { backgroundColor: "#EDF9EB" }]}>
            <View style={styles.statTop}>
              <Text style={styles.statLabel}>Today&apos;s Orders</Text>
              <View style={styles.statIcon}>
                <Ionicons name="cube-outline" size={16} color="#16A34A" />
              </View>
            </View>
            <Text style={styles.statVal}>{stats.todaysOrders}</Text>
          </View>

          <View style={[styles.statCard, { backgroundColor: "#EDF9EB" }]}>
            <View style={styles.statTop}>
              <Text style={styles.statLabel}>Completed</Text>
              <View style={styles.statIcon}>
                <Ionicons name="checkmark-circle-outline" size={16} color="#16A34A" />
              </View>
            </View>
            <Text style={styles.statVal}>{stats.completed}</Text>
          </View>

          <View style={[styles.statCard, { backgroundColor: "#FFF5E0" }]}>
            <View style={styles.statTop}>
              <Text style={styles.statLabel}>On the Way</Text>
              <View style={styles.statIcon}>
                <Ionicons name="bicycle-outline" size={16} color="#D97706" />
              </View>
            </View>
            <Text style={[styles.statVal, { color: "#9A3412" }]}>{stats.onTheWay}</Text>
          </View>

          <View style={[styles.statCard, { backgroundColor: "#EDF9EB" }]}>
            <View style={styles.statTop}>
              <Text style={styles.statLabel}>Today&apos;s Earnings</Text>
              <View style={styles.statIcon}>
                <Text style={{ fontWeight: "900", color: "#16A34A" }}>₹</Text>
              </View>
            </View>
            <Text style={styles.statVal}>₹{stats.todaysEarnings}</Text>
          </View>
        </View>

        {/* Active Orders Header */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Active Orders</Text>
          <TouchableOpacity onPress={() => navigation.navigate("OrdersTab")}>
            <Text style={styles.seeAll}>View All &gt;</Text>
          </TouchableOpacity>
        </View>

        {activeOrders.length === 0 ? (
          <View style={[styles.emptyCard, SHADOW]}>
            <Ionicons name="cube-outline" size={34} color="#16A34A" />
            <Text style={styles.emptyTitle}>No active deliveries right now</Text>
            <Text style={styles.emptySub}>
              Keep your status Online to receive new vegetable order assignments.
            </Text>
          </View>
        ) : (
          activeOrders.map((asg) => (
            <TouchableOpacity
              key={asg.id}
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
            </TouchableOpacity>
          ))
        )}

        {/* Live Delivery Route Card matching image copy 26.png */}
        <View style={[styles.routeCard, SHADOW]}>
          <View style={styles.routeTop}>
            <View>
              <Text style={styles.routeTitle}>Live Delivery Route</Text>
              <Text style={styles.routeGps}>
                GPS: {lat.toFixed(4)}, {lng.toFixed(4)}
              </Text>
            </View>
            <TouchableOpacity
              onPress={() => navigation.navigate("MapTab")}
              style={styles.fullMapBtn}
            >
              <Text style={styles.fullMapText}>Full Map</Text>
            </TouchableOpacity>
          </View>

          <TouchableOpacity
            activeOpacity={0.9}
            onPress={() => navigation.navigate("MapTab")}
            style={styles.mapPreview}
          >
            <Ionicons name="location" size={38} color="#147221" />
            <Text style={styles.mapLabel}>Hyderabad Delivery Zone</Text>
            <Text style={styles.mapCoords}>
              {lat.toFixed(5)}, {lng.toFixed(5)}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Bottom 3 Action Pills matching image copy 26.png */}
        <View style={styles.bottomActions}>
          <TouchableOpacity
            onPress={() =>
              primaryActive
                ? navigation.navigate("OrderDetail", { assignment: primaryActive })
                : Alert.alert("No Active Order", "Select an assigned order to verify OTP / QR.")
            }
            style={styles.actionPillDark}
          >
            <Ionicons name="qr-code-outline" size={16} color={COLORS.white} />
            <Text style={styles.actionPillText}>Scan QR</Text>
          </TouchableOpacity>

          <TouchableOpacity onPress={openNavigate} style={styles.actionPillGreen}>
            <Ionicons name="paper-plane-outline" size={16} color={COLORS.white} />
            <Text style={styles.actionPillText}>Navigate</Text>
          </TouchableOpacity>

          <TouchableOpacity onPress={callCustomer} style={styles.actionPillDark}>
            <Ionicons name="call-outline" size={16} color={COLORS.white} />
            <Text style={styles.actionPillText}>Call User</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.softBg },
  container: { flex: 1 },
  scroll: { padding: 14, gap: 14, paddingBottom: 28 },
  heroCard: {
    height: 158,
    borderRadius: 22,
    overflow: "hidden",
    backgroundColor: "#E5F3DF",
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  heroImg: { width: "100%", height: "100%" },
  heroOverlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: "rgba(235, 248, 232, 0.72)",
    padding: 18,
    justifyContent: "center",
  },
  heroTitle: { fontSize: 25, fontWeight: "900", color: "#0B531B" },
  heroSub: { fontSize: 14, fontWeight: "700", color: "#156E2A", marginTop: 2 },
  heroActions: { flexDirection: "row", alignItems: "center", gap: 10, marginTop: 12 },
  codeBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: COLORS.white,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
  },
  codeDot: { width: 8, height: 8, borderRadius: 4 },
  codeText: { fontSize: 12, fontWeight: "800", color: COLORS.darkGreen },
  syncBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: "#147221",
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 999,
  },
  syncBtnText: { color: COLORS.white, fontSize: 12, fontWeight: "800" },
  statsGrid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  statCard: {
    width: "48.4%",
    borderRadius: 18,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  statTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  statLabel: { fontSize: 12, color: COLORS.foreground, fontWeight: "700" },
  statIcon: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: COLORS.white,
    alignItems: "center",
    justifyContent: "center",
  },
  statVal: { fontSize: 24, fontWeight: "900", color: "#0B531B", marginTop: 8 },
  sectionHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  sectionTitle: { fontSize: 17, fontWeight: "900", color: COLORS.foreground },
  seeAll: { fontSize: 13, fontWeight: "800", color: "#147221" },
  emptyCard: {
    backgroundColor: COLORS.white,
    borderRadius: 20,
    padding: 24,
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
  custName: { fontSize: 13, fontWeight: "700", color: COLORS.foreground },
  slotText: { fontSize: 12, color: COLORS.muted },
  routeCard: {
    backgroundColor: COLORS.white,
    borderRadius: 20,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 10,
  },
  routeTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  routeTitle: { fontSize: 16, fontWeight: "900", color: COLORS.foreground },
  routeGps: { fontSize: 12, color: COLORS.muted, marginTop: 2 },
  fullMapBtn: {
    backgroundColor: COLORS.lightGreen,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
  },
  fullMapText: { fontSize: 12, fontWeight: "800", color: COLORS.darkGreen },
  mapPreview: {
    height: 150,
    borderRadius: 16,
    backgroundColor: "#E8F4E2",
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: "center",
    justifyContent: "center",
  },
  mapLabel: { fontSize: 13, fontWeight: "800", color: COLORS.darkGreen, marginTop: 4 },
  mapCoords: { fontSize: 11, color: COLORS.muted, marginTop: 2 },
  bottomActions: { flexDirection: "row", gap: 8 },
  actionPillDark: {
    flex: 1,
    height: 44,
    borderRadius: 14,
    backgroundColor: "#146B22",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
  actionPillGreen: {
    flex: 1,
    height: 44,
    borderRadius: 14,
    backgroundColor: "#189E44",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
  actionPillText: { color: COLORS.white, fontSize: 12, fontWeight: "800" },
});
