import React from "react";
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import { useApp } from "../context/AppContext";
import { COLORS, SHADOW } from "../theme";

export function AccountScreen() {
  const navigation = useNavigation<any>();
  const { user, unreadCount, logout, t } = useApp();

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
            <Text style={styles.sub}>
              {user.mobile || user.email || "Verified Customer"}
            </Text>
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
                    ? `B2B Business (${user.businessStatus})`
                    : "B2C Personal Account"}
                </Text>
              </View>
            </View>
          </View>
        </View>
      ) : (
        <View style={[styles.guestCard, SHADOW]}>
          <Text style={styles.guestTitle}>Welcome to THE VEGGIES</Text>
          <Text style={styles.guestSub}>
            Sign in for B2B wholesale rates, live order tracking, and instant updates.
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

      {/* Account Menu */}
      <View style={[styles.menuCard, SHADOW]}>
        <TouchableOpacity
          onPress={() => navigation.navigate("Notifications")}
          style={styles.menuRow}
        >
          <Ionicons name="notifications-outline" size={20} color={COLORS.primaryGreen} />
          <Text style={styles.menuLabel}>{t("notifications")}</Text>
          {user && unreadCount > 0 && (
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
              <Text style={styles.menuLabel}>
                {user.accountType === "B2B" ? "B2B Business Orders" : t("myOrders")}
              </Text>
              <Ionicons name="chevron-forward" size={18} color={COLORS.muted} />
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => navigation.navigate("Addresses")}
              style={styles.menuRow}
            >
              <Ionicons name="location-outline" size={20} color={COLORS.primaryGreen} />
              <Text style={styles.menuLabel}>{t("deliveryAddresses")}</Text>
              <Ionicons name="chevron-forward" size={18} color={COLORS.muted} />
            </TouchableOpacity>
          </>
        )}

        <TouchableOpacity
          onPress={() => navigation.navigate("Videos")}
          style={styles.menuRow}
        >
          <Ionicons name="play-circle-outline" size={20} color={COLORS.primaryGreen} />
          <Text style={styles.menuLabel}>{t("farmVideos")}</Text>
          <Ionicons name="chevron-forward" size={18} color={COLORS.muted} />
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => navigation.navigate("Info", { topic: "contact" })}
          style={styles.menuRow}
        >
          <Ionicons name="help-circle-outline" size={20} color={COLORS.primaryGreen} />
          <Text style={styles.menuLabel}>{t("contactSupport")}</Text>
          <Ionicons name="chevron-forward" size={18} color={COLORS.muted} />
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => navigation.navigate("Info", { topic: "privacy" })}
          style={styles.menuRow}
        >
          <Ionicons name="shield-checkmark-outline" size={20} color={COLORS.primaryGreen} />
          <Text style={styles.menuLabel}>{t("privacyPolicy")}</Text>
          <Ionicons name="chevron-forward" size={18} color={COLORS.muted} />
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => navigation.navigate("Info", { topic: "terms" })}
          style={[styles.menuRow, { borderBottomWidth: 0 }]}
        >
          <Ionicons name="document-text-outline" size={20} color={COLORS.primaryGreen} />
          <Text style={styles.menuLabel}>{t("termsConditions")}</Text>
          <Ionicons name="chevron-forward" size={18} color={COLORS.muted} />
        </TouchableOpacity>
      </View>

      {user && (
        <TouchableOpacity onPress={logout} style={styles.logoutBtn}>
          <Ionicons name="log-out-outline" size={18} color={COLORS.danger} />
          <Text style={styles.logoutText}>{t("signOut")}</Text>
        </TouchableOpacity>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "transparent" },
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
    paddingVertical: 15,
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
