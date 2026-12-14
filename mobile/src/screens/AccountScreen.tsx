import React, { useState } from "react";
import {
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import { useApp } from "../context/AppContext";
import { COLORS, SHADOW } from "../theme";

export function AccountScreen() {
  const navigation = useNavigation<any>();
  const {
    user,
    apiUrl,
    expoPushToken,
    unreadCount,
    updateApiUrl,
    sendTestPush,
    logout,
  } = useApp();

  const [serverInput, setServerInput] = useState(apiUrl);
  const [editingUrl, setEditingUrl] = useState(false);

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.scroll}>
      {user ? (
        <View style={[styles.profileCard, SHADOW]}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>
              {user.name.slice(0, 2).toUpperCase()}
            </Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.name}>{user.name}</Text>
            <Text style={styles.sub}>{user.mobile} • {user.email || "No email"}</Text>
            <View style={styles.badgeRow}>
              <View
                style={[
                  styles.badge,
                  user.accountType === "B2B" && { backgroundColor: "#f3e8ff" },
                ]}
              >
                <Text
                  style={[
                    styles.badgeText,
                    user.accountType === "B2B" && { color: COLORS.brandPurple },
                  ]}
                >
                  {user.accountType === "B2B"
                    ? `B2B (${user.businessStatus})`
                    : "B2C Retail"}
                </Text>
              </View>
            </View>
          </View>
        </View>
      ) : (
        <View style={[styles.guestCard, SHADOW]}>
          <Text style={styles.guestTitle}>Welcome to THE VEGGIES</Text>
          <Text style={styles.guestSub}>
            Sign in for B2B wholesale rates, order tracking, and push alerts.
          </Text>
          <View style={styles.guestBtns}>
            <TouchableOpacity
              onPress={() => navigation.navigate("Login")}
              style={styles.primaryBtn}
            >
              <Text style={styles.primaryText}>Sign In</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => navigation.navigate("Register", { initialType: "B2C" })}
              style={styles.secondaryBtn}
            >
              <Text style={styles.secondaryText}>Create Account</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      {/* Quick Actions */}
      <View style={[styles.menuCard, SHADOW]}>
        <TouchableOpacity
          onPress={() => navigation.navigate("Notifications")}
          style={styles.menuRow}
        >
          <Ionicons name="notifications-outline" size={20} color={COLORS.primaryGreen} />
          <Text style={styles.menuLabel}>In-App & Push Notifications</Text>
          {unreadCount > 0 && (
            <View style={styles.countPill}>
              <Text style={styles.countText}>{unreadCount}</Text>
            </View>
          )}
          <Ionicons name="chevron-forward" size={18} color={COLORS.muted} />
        </TouchableOpacity>

        {user && (
          <>
            <TouchableOpacity
              onPress={() => navigation.navigate("OrdersTab")}
              style={styles.menuRow}
            >
              <Ionicons name="receipt-outline" size={20} color={COLORS.primaryGreen} />
              <Text style={styles.menuLabel}>My Orders</Text>
              <Ionicons name="chevron-forward" size={18} color={COLORS.muted} />
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => navigation.navigate("Addresses")}
              style={styles.menuRow}
            >
              <Ionicons name="location-outline" size={20} color={COLORS.primaryGreen} />
              <Text style={styles.menuLabel}>Delivery Addresses</Text>
              <Ionicons name="chevron-forward" size={18} color={COLORS.muted} />
            </TouchableOpacity>
          </>
        )}

        <TouchableOpacity onPress={sendTestPush} style={styles.menuRow}>
          <Ionicons name="paper-plane-outline" size={20} color={COLORS.brandOrange} />
          <Text style={styles.menuLabel}>Send Test Expo Notification</Text>
          <Ionicons name="chevron-forward" size={18} color={COLORS.muted} />
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => navigation.navigate("Info", { topic: "contact" })}
          style={styles.menuRow}
        >
          <Ionicons name="help-circle-outline" size={20} color={COLORS.primaryGreen} />
          <Text style={styles.menuLabel}>Contact & Support</Text>
          <Ionicons name="chevron-forward" size={18} color={COLORS.muted} />
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => navigation.navigate("Info", { topic: "privacy" })}
          style={styles.menuRow}
        >
          <Ionicons name="shield-checkmark-outline" size={20} color={COLORS.primaryGreen} />
          <Text style={styles.menuLabel}>Privacy Policy</Text>
          <Ionicons name="chevron-forward" size={18} color={COLORS.muted} />
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => navigation.navigate("Info", { topic: "terms" })}
          style={[styles.menuRow, { borderBottomWidth: 0 }]}
        >
          <Ionicons name="document-text-outline" size={20} color={COLORS.primaryGreen} />
          <Text style={styles.menuLabel}>Terms & Conditions</Text>
          <Ionicons name="chevron-forward" size={18} color={COLORS.muted} />
        </TouchableOpacity>
      </View>

      {/* Expo Push + Backend Connection Card */}
      <View style={[styles.menuCard, SHADOW, { padding: 14, gap: 8 }]}>
        <Text style={styles.connTitle}>Shared Backend & Expo Push</Text>
        <Text style={styles.connMeta}>API URL: {apiUrl}</Text>
        <Text style={styles.connMeta} numberOfLines={1}>
          Expo Token: {expoPushToken || "Local/Emulator mode (Physical device gets ExponentPushToken)"}
        </Text>

        {editingUrl ? (
          <View style={{ gap: 8, marginTop: 6 }}>
            <TextInput
              value={serverInput}
              onChangeText={setServerInput}
              placeholder="http://192.168.1.5:3000"
              autoCapitalize="none"
              style={styles.urlInput}
            />
            <View style={{ flexDirection: "row", gap: 8 }}>
              <TouchableOpacity
                onPress={async () => {
                  await updateApiUrl(serverInput);
                  setEditingUrl(false);
                }}
                style={[styles.primaryBtn, { flex: 1, height: 38 }]}
              >
                <Text style={styles.primaryText}>Save URL</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => setEditingUrl(false)}
                style={[styles.secondaryBtn, { flex: 1, height: 38 }]}
              >
                <Text style={styles.secondaryText}>Cancel</Text>
              </TouchableOpacity>
            </View>
          </View>
        ) : (
          <TouchableOpacity onPress={() => setEditingUrl(true)}>
            <Text style={styles.editUrlLink}>Change Backend Server URL</Text>
          </TouchableOpacity>
        )}
      </View>

      {user && (
        <TouchableOpacity onPress={logout} style={styles.logoutBtn}>
          <Ionicons name="log-out-outline" size={18} color={COLORS.danger} />
          <Text style={styles.logoutText}>Sign Out</Text>
        </TouchableOpacity>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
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
  badgeRow: { flexDirection: "row", marginTop: 6 },
  badge: {
    backgroundColor: COLORS.lightGreen,
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 10,
  },
  badgeText: { fontSize: 11, fontWeight: "800", color: COLORS.darkGreen },
  guestCard: {
    backgroundColor: COLORS.white,
    borderRadius: 18,
    padding: 18,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  guestTitle: { fontSize: 18, fontWeight: "900", color: COLORS.foreground },
  guestSub: { fontSize: 13, color: COLORS.muted, marginTop: 4 },
  guestBtns: { flexDirection: "row", gap: 10, marginTop: 14 },
  primaryBtn: {
    flex: 1,
    height: 42,
    borderRadius: 12,
    backgroundColor: COLORS.primaryGreen,
    alignItems: "center",
    justifyContent: "center",
  },
  primaryText: { color: COLORS.white, fontSize: 14, fontWeight: "800" },
  secondaryBtn: {
    flex: 1,
    height: 42,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.primaryGreen,
    alignItems: "center",
    justifyContent: "center",
  },
  secondaryText: { color: COLORS.primaryGreen, fontSize: 14, fontWeight: "800" },
  menuCard: {
    backgroundColor: COLORS.white,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    overflow: "hidden",
  },
  menuRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.lightGreen,
    gap: 12,
  },
  menuLabel: { flex: 1, fontSize: 14, fontWeight: "700", color: COLORS.foreground },
  countPill: {
    backgroundColor: COLORS.brandOrange,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 10,
  },
  countText: { color: COLORS.white, fontSize: 11, fontWeight: "800" },
  connTitle: { fontSize: 13, fontWeight: "800", color: COLORS.foreground },
  connMeta: { fontSize: 11, color: COLORS.muted },
  editUrlLink: { fontSize: 12, fontWeight: "800", color: COLORS.primaryGreen, marginTop: 4 },
  urlInput: {
    backgroundColor: COLORS.background,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 10,
    height: 40,
    fontSize: 13,
  },
  logoutBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: COLORS.dangerBg,
    borderRadius: 14,
    paddingVertical: 13,
    borderWidth: 1,
    borderColor: "#fecaca",
  },
  logoutText: { color: COLORS.danger, fontSize: 14, fontWeight: "800" },
});
