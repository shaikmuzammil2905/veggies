import React from "react";
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useRider } from "../context/RiderContext";
import { COLORS, SHADOW } from "../theme";

export function ProfileScreen() {
  const { user, riderProfile, logout } = useRider();

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.scroll}>
      <View style={[styles.profileCard, SHADOW]}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>
            {(user?.name || "RD").slice(0, 2).toUpperCase()}
          </Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.name}>{user?.name || "Delivery Partner"}</Text>
          <Text style={styles.sub}>{user?.mobile || user?.email || ""}</Text>
          <View style={styles.badge}>
            <Text style={styles.badgeText}>
              {riderProfile?.riderCode || "RDR"} • {riderProfile?.approvalStatus || "APPROVED"}
            </Text>
          </View>
        </View>
      </View>

      <View style={[styles.card, SHADOW]}>
        <Text style={styles.sectionTitle}>Vehicle &amp; Payout Info</Text>
        <View style={styles.row}>
          <Text style={styles.label}>Vehicle Type</Text>
          <Text style={styles.val}>{riderProfile?.vehicleType || "Bike"}</Text>
        </View>
        <View style={styles.row}>
          <Text style={styles.label}>Vehicle Number</Text>
          <Text style={styles.val}>{riderProfile?.vehicleNumber || "—"}</Text>
        </View>
        <View style={[styles.row, { borderBottomWidth: 0 }]}>
          <Text style={styles.label}>UPI ID</Text>
          <Text style={styles.val}>{riderProfile?.upiId || "Not set"}</Text>
        </View>
      </View>

      <TouchableOpacity onPress={logout} style={styles.logoutBtn}>
        <Ionicons name="log-out-outline" size={18} color={COLORS.danger} />
        <Text style={styles.logoutText}>Sign Out</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.softBg },
  scroll: { padding: 16, gap: 14 },
  profileCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.white,
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 14,
  },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: COLORS.primaryGreen,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: { color: COLORS.white, fontSize: 18, fontWeight: "900" },
  name: { fontSize: 17, fontWeight: "800", color: COLORS.foreground },
  sub: { fontSize: 12, color: COLORS.muted, marginTop: 2 },
  badge: {
    alignSelf: "flex-start",
    marginTop: 6,
    backgroundColor: COLORS.lightGreen,
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 10,
  },
  badgeText: { fontSize: 11, fontWeight: "800", color: COLORS.darkGreen },
  card: {
    backgroundColor: COLORS.white,
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  sectionTitle: { fontSize: 15, fontWeight: "800", color: COLORS.foreground, marginBottom: 8 },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.lightGreen,
  },
  label: { fontSize: 13, color: COLORS.muted },
  val: { fontSize: 13, fontWeight: "700", color: COLORS.foreground },
  logoutBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: COLORS.dangerBg,
    borderRadius: 14,
    paddingVertical: 14,
    borderWidth: 1,
    borderColor: "#FECACA",
  },
  logoutText: { color: COLORS.danger, fontSize: 14, fontWeight: "800" },
});
