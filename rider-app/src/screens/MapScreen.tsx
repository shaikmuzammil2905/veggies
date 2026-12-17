import React, { useState } from "react";
import {
  Alert,
  Linking,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import { useRider } from "../context/RiderContext";
import { RiderShellHeader } from "../components/RiderShellHeader";
import { COLORS, SHADOW } from "../theme";

export function MapScreen() {
  const navigation = useNavigation<any>();
  const { riderProfile, activeOrders, syncGpsLocation } = useRider();
  const [syncing, setSyncing] = useState(false);

  const lat = riderProfile?.currentLat ?? 17.4948;
  const lng = riderProfile?.currentLng ?? 78.3996;

  const handleSync = async () => {
    setSyncing(true);
    const coords = await syncGpsLocation();
    setSyncing(false);
    if (coords) {
      Alert.alert(
        "Location Synced",
        `Lat ${coords.lat.toFixed(5)}, Lng ${coords.lng.toFixed(5)}`
      );
    } else {
      Alert.alert("Location Permission", "Please grant GPS permission to sync your location.");
    }
  };

  const openGoogleMaps = (query?: string) => {
    const dest = query ? encodeURIComponent(query) : `${lat},${lng}`;
    Linking.openURL(`https://www.google.com/maps/dir/?api=1&destination=${dest}`);
  };

  return (
    <View style={styles.root}>
      <RiderShellHeader title="Delivery Map" activeKey="Map" />
      <ScrollView style={styles.container} contentContainerStyle={styles.scroll}>
        {/* Live Rider GPS Card matching image copy 28.png */}
        <View style={[styles.card, SHADOW]}>
          <View style={styles.gpsTop}>
            <View style={{ flex: 1 }}>
              <Text style={styles.gpsTitle}>Live Rider GPS</Text>
              <Text style={styles.gpsCoords}>
                Lat {lat.toFixed(5)}, Lng {lng.toFixed(5)}
              </Text>
            </View>
            <TouchableOpacity
              onPress={handleSync}
              disabled={syncing}
              style={styles.syncBtn}
            >
              <Ionicons name="locate" size={16} color={COLORS.white} />
              <Text style={styles.syncText}>
                {syncing ? "Syncing..." : "Sync My Location"}
              </Text>
            </TouchableOpacity>
          </View>

          <TouchableOpacity
            activeOpacity={0.9}
            onPress={() => openGoogleMaps()}
            style={styles.mapBox}
          >
            <Ionicons name="location" size={44} color="#147221" />
            <Text style={styles.mapTitle}>Hyderabad Delivery Zone</Text>
            <Text style={styles.mapSub}>Tap to open live route in Google Maps</Text>
          </TouchableOpacity>
        </View>

        {/* Active Route Stops */}
        <Text style={styles.stopsHeading}>
          Active Route Stops ({activeOrders.length})
        </Text>

        {activeOrders.length === 0 ? (
          <View style={[styles.emptyCard, SHADOW]}>
            <Ionicons name="cube-outline" size={38} color="#147221" />
            <Text style={styles.emptyText}>No active stops in queue.</Text>
          </View>
        ) : (
          activeOrders.map((asg, idx) => {
            let addr: Record<string, string> = {};
            try {
              addr = JSON.parse(asg.order.addressSnapshot || "{}") || {};
            } catch {
              addr = {};
            }
            const addrLine = [addr.houseNo, addr.street, addr.area, addr.city, addr.pincode]
              .filter(Boolean)
              .join(", ");
            return (
              <View key={asg.id} style={[styles.stopCard, SHADOW]}>
                <View style={styles.stopNum}>
                  <Text style={styles.stopNumText}>{idx + 1}</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.stopOrder}>
                    #{asg.order.orderNumber} • {asg.order.user?.name || "Customer"}
                  </Text>
                  <Text style={styles.stopAddr} numberOfLines={2}>
                    {addrLine || "Hyderabad"}
                  </Text>
                </View>
                <TouchableOpacity
                  onPress={() => openGoogleMaps(addrLine)}
                  style={styles.navIconBtn}
                >
                  <Ionicons name="navigate" size={18} color={COLORS.white} />
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => navigation.navigate("OrderDetail", { assignment: asg })}
                  style={styles.detailIconBtn}
                >
                  <Ionicons name="chevron-forward" size={18} color={COLORS.darkGreen} />
                </TouchableOpacity>
              </View>
            );
          })
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.softBg },
  container: { flex: 1 },
  scroll: { padding: 14, gap: 14, paddingBottom: 28 },
  card: {
    backgroundColor: COLORS.white,
    borderRadius: 20,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 12,
  },
  gpsTop: { flexDirection: "row", alignItems: "center", gap: 10 },
  gpsTitle: { fontSize: 16, fontWeight: "900", color: COLORS.foreground },
  gpsCoords: { fontSize: 12, color: COLORS.muted, marginTop: 2 },
  syncBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "#147221",
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 12,
  },
  syncText: { color: COLORS.white, fontSize: 12, fontWeight: "800" },
  mapBox: {
    height: 220,
    borderRadius: 16,
    backgroundColor: "#E8F4E2",
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: "center",
    justifyContent: "center",
  },
  mapTitle: { fontSize: 14, fontWeight: "800", color: COLORS.darkGreen, marginTop: 6 },
  mapSub: { fontSize: 12, color: COLORS.muted, marginTop: 2 },
  stopsHeading: { fontSize: 17, fontWeight: "900", color: COLORS.foreground },
  emptyCard: {
    backgroundColor: COLORS.white,
    borderRadius: 20,
    padding: 28,
    alignItems: "center",
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 8,
  },
  emptyText: { fontSize: 13, color: COLORS.muted, fontWeight: "600" },
  stopCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.white,
    borderRadius: 16,
    padding: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 10,
  },
  stopNum: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: "#147221",
    alignItems: "center",
    justifyContent: "center",
  },
  stopNumText: { color: COLORS.white, fontWeight: "900", fontSize: 12 },
  stopOrder: { fontSize: 13, fontWeight: "800", color: COLORS.foreground },
  stopAddr: { fontSize: 12, color: COLORS.muted, marginTop: 2 },
  navIconBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: "#147221",
    alignItems: "center",
    justifyContent: "center",
  },
  detailIconBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: COLORS.lightGreen,
    alignItems: "center",
    justifyContent: "center",
  },
});
