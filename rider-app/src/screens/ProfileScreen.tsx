import React from "react";
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import { useRider } from "../context/RiderContext";
import { RiderShellHeader } from "../components/RiderShellHeader";
import { COLORS, SHADOW } from "../theme";

export function ProfileScreen() {
  const navigation = useNavigation<any>();
  const { user, riderProfile, logout } = useRider();

  const initial = (user?.name || "R").slice(0, 1).toUpperCase();

  return (
    <View style={styles.root}>
      <RiderShellHeader title="Rider Profile" activeKey="Profile" />
      <ScrollView style={styles.container} contentContainerStyle={styles.scroll}>
        {/* Top Profile Card matching image copy 30.png */}
        <View style={[styles.profileCard, SHADOW]}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{initial}</Text>
          </View>
          <View style={{ flex: 1 }}>
            <View style={styles.nameRow}>
              <Text style={styles.name}>{user?.name || "Delivery Partner"}</Text>
              <View style={styles.approvedPill}>
                <Ionicons name="checkmark-circle-outline" size={12} color="#15803D" />
                <Text style={styles.approvedText}>
                  {riderProfile?.approvalStatus || "APPROVED"}
                </Text>
              </View>
            </View>
            <View style={styles.metaRow}>
              <Ionicons name="person-outline" size={13} color={COLORS.muted} />
              <Text style={styles.sub}>{riderProfile?.riderCode || "RDR"}</Text>
              <Ionicons name="call-outline" size={13} color="#16A34A" style={{ marginLeft: 8 }} />
              <Text style={styles.sub}>{user?.mobile || ""}</Text>
            </View>
          </View>
        </View>

        {/* VEHICLE & KYC DETAILS 2x2 Grid */}
        <View style={[styles.card, SHADOW]}>
          <View style={styles.cardHeader}>
            <Ionicons name="bicycle-outline" size={17} color="#147221" />
            <Text style={styles.sectionTitle}>VEHICLE &amp; KYC DETAILS</Text>
          </View>

          <View style={styles.grid}>
            <View style={styles.tile}>
              <Text style={styles.tileLabel}>Vehicle Type</Text>
              <Text style={styles.tileVal}>{riderProfile?.vehicleType || "Bike"}</Text>
            </View>
            <View style={styles.tile}>
              <Text style={styles.tileLabel}>Registration No.</Text>
              <Text style={styles.tileVal}>{riderProfile?.vehicleNumber || "—"}</Text>
            </View>
            <View style={styles.tile}>
              <Text style={styles.tileLabel}>Vehicle Model</Text>
              <Text style={styles.tileVal}>{riderProfile?.vehicleModel || "—"}</Text>
            </View>
            <View style={styles.tile}>
              <Text style={styles.tileLabel}>License Number</Text>
              <Text style={styles.tileVal}>{riderProfile?.licenseNumber || "—"}</Text>
            </View>
          </View>
        </View>

        {/* PAYOUT ACCOUNT */}
        <View style={[styles.card, SHADOW]}>
          <View style={styles.cardHeader}>
            <Ionicons name="card-outline" size={17} color="#147221" />
            <Text style={styles.sectionTitle}>PAYOUT ACCOUNT</Text>
          </View>

          <View style={styles.payoutBox}>
            <Text style={styles.tileLabel}>UPI ID</Text>
            <Text style={styles.tileVal}>{riderProfile?.upiId || "Not configured"}</Text>
          </View>

          <View style={styles.payoutBox}>
            <Text style={styles.tileLabel}>Bank Account</Text>
            <Text style={styles.tileVal}>
              {riderProfile?.bankAccountNo
                ? `${riderProfile.bankAccountNo}${riderProfile.ifscCode ? ` (${riderProfile.ifscCode})` : ""}`
                : "Not configured"}
            </Text>
          </View>

          <TouchableOpacity
            onPress={() => navigation.navigate("Earnings")}
            style={styles.earningsLinkRow}
          >
            <Ionicons name="shield-checkmark-outline" size={16} color="#147221" />
            <Text style={styles.earningsLinkText}>
              View Earnings &amp; Settlement History →
            </Text>
          </TouchableOpacity>
        </View>

        <TouchableOpacity onPress={logout} style={styles.logoutBtn}>
          <Ionicons name="log-out-outline" size={18} color={COLORS.danger} />
          <Text style={styles.logoutText}>Sign Out</Text>
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.softBg },
  container: { flex: 1 },
  scroll: { padding: 14, gap: 14, paddingBottom: 28 },
  profileCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.white,
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 14,
  },
  avatar: {
    width: 60,
    height: 60,
    borderRadius: 18,
    backgroundColor: "#E8F5E0",
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: { color: "#147221", fontSize: 22, fontWeight: "900" },
  nameRow: { flexDirection: "row", alignItems: "center", gap: 8, flexWrap: "wrap" },
  name: { fontSize: 18, fontWeight: "900", color: COLORS.foreground },
  approvedPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "#DCFCE7",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  approvedText: { fontSize: 11, fontWeight: "800", color: "#15803D" },
  metaRow: { flexDirection: "row", alignItems: "center", gap: 4, marginTop: 6 },
  sub: { fontSize: 12, color: COLORS.muted, fontWeight: "600" },
  card: {
    backgroundColor: COLORS.white,
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 12,
  },
  cardHeader: { flexDirection: "row", alignItems: "center", gap: 8 },
  sectionTitle: { fontSize: 13, fontWeight: "900", color: COLORS.darkGreen, letterSpacing: 0.4 },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  tile: {
    width: "48.3%",
    backgroundColor: "#F6FAF3",
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  payoutBox: {
    backgroundColor: "#F6FAF3",
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  tileLabel: { fontSize: 11, color: COLORS.muted, fontWeight: "600" },
  tileVal: { fontSize: 13, fontWeight: "800", color: COLORS.foreground, marginTop: 3 },
  earningsLinkRow: { flexDirection: "row", alignItems: "center", gap: 6, paddingTop: 4 },
  earningsLinkText: { fontSize: 13, fontWeight: "800", color: "#147221" },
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
