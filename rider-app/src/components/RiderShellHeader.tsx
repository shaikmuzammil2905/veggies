import React, { useState } from "react";
import {
  Image,
  Modal,
  StyleSheet,
  Switch,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useRider } from "../context/RiderContext";
import { COLORS } from "../theme";

interface Props {
  title: string;
  activeKey: "Home" | "Orders" | "Map" | "History" | "Profile";
}

export function RiderShellHeader({ title, activeKey }: Props) {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<any>();
  const { user, riderProfile, toggleOnline, logout } = useRider();
  const [drawerOpen, setDrawerOpen] = useState(false);

  const isOnline = riderProfile?.isOnline ?? false;

  const navItems: {
    key: string;
    label: string;
    icon: keyof typeof Ionicons.glyphMap;
    onPress: () => void;
  }[] = [
    {
      key: "Home",
      label: "Home",
      icon: "home-outline",
      onPress: () => navigation.navigate("MainTabs", { screen: "DashboardTab" }),
    },
    {
      key: "Orders",
      label: "Orders",
      icon: "cube-outline",
      onPress: () => navigation.navigate("MainTabs", { screen: "OrdersTab" }),
    },
    {
      key: "Map",
      label: "Map",
      icon: "location-outline",
      onPress: () => navigation.navigate("MainTabs", { screen: "MapTab" }),
    },
    {
      key: "History",
      label: "History",
      icon: "time-outline",
      onPress: () => navigation.navigate("MainTabs", { screen: "HistoryTab" }),
    },
    {
      key: "Profile",
      label: "Profile",
      icon: "person-outline",
      onPress: () => navigation.navigate("MainTabs", { screen: "ProfileTab" }),
    },
    {
      key: "Earnings",
      label: "Earnings & Payouts",
      icon: "cash-outline",
      onPress: () => navigation.navigate("Earnings"),
    },
    {
      key: "Notifications",
      label: "Notifications",
      icon: "notifications-outline",
      onPress: () => navigation.navigate("Notifications"),
    },
  ];

  return (
    <>
      <View style={[styles.header, { paddingTop: Math.max(insets.top + 8, 14) }]}>
        <TouchableOpacity
          onPress={() => setDrawerOpen(true)}
          style={styles.menuBtn}
        >
          <Ionicons name="menu" size={24} color={COLORS.foreground} />
        </TouchableOpacity>

        <View style={styles.brandRow}>
          <Image
            source={require("../../assets/logo.png")}
            style={styles.logo}
            resizeMode="contain"
          />
          <View style={{ flex: 1 }}>
            <Text style={styles.title} numberOfLines={1}>
              {title}
            </Text>
            <Text style={styles.sub}>Partner Panel</Text>
          </View>
        </View>

        <TouchableOpacity
          onPress={() => navigation.navigate("Notifications")}
          style={styles.bellBtn}
        >
          <Ionicons name="notifications-outline" size={20} color={COLORS.darkGreen} />
        </TouchableOpacity>

        <View
          style={[
            styles.onlinePill,
            !isOnline && { backgroundColor: "#F1F5F9", borderColor: "#CBD5E1" },
          ]}
        >
          <Text
            style={[
              styles.onlineText,
              !isOnline && { color: COLORS.muted },
            ]}
          >
            {isOnline ? "Online" : "Offline"}
          </Text>
          <Switch
            value={isOnline}
            onValueChange={toggleOnline}
            trackColor={{ false: "#CBD5E1", true: "#16A34A" }}
            thumbColor={COLORS.white}
            style={{ transform: [{ scaleX: 0.8 }, { scaleY: 0.8 }] }}
          />
        </View>
      </View>

      {/* Dark Green Slide-out Drawer matching image copy 24.png */}
      <Modal
        visible={drawerOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setDrawerOpen(false)}
      >
        <View style={styles.drawerOverlay}>
          <View
            style={[
              styles.drawerPanel,
              {
                paddingTop: Math.max(insets.top + 16, 28),
                paddingBottom: Math.max(insets.bottom + 16, 24),
              },
            ]}
          >
            <View>
              <View style={styles.drawerTop}>
                <Image
                  source={require("../../assets/logo.png")}
                  style={styles.drawerLogo}
                  resizeMode="contain"
                />
                <View style={{ flex: 1 }}>
                  <Text style={styles.drawerName} numberOfLines={1}>
                    {user?.name || "Delivery Partner"}
                  </Text>
                  <Text style={styles.drawerCode} numberOfLines={1}>
                    {riderProfile?.riderCode || "RDR"} • {riderProfile?.vehicleType || "Partner"}
                  </Text>
                </View>
                <TouchableOpacity onPress={() => setDrawerOpen(false)} style={styles.closeBtn}>
                  <Ionicons name="close" size={24} color={COLORS.white} />
                </TouchableOpacity>
              </View>

              <View style={styles.drawerDivider} />

              <View style={styles.drawerNav}>
                {navItems.map((item) => {
                  const active = item.key === activeKey;
                  return (
                    <TouchableOpacity
                      key={item.key}
                      onPress={() => {
                        setDrawerOpen(false);
                        item.onPress();
                      }}
                      style={[
                        styles.drawerItem,
                        active && styles.drawerItemActive,
                      ]}
                    >
                      <Ionicons
                        name={item.icon}
                        size={20}
                        color={active ? "#115A1C" : COLORS.white}
                      />
                      <Text
                        style={[
                          styles.drawerItemText,
                          active && styles.drawerItemTextActive,
                        ]}
                      >
                        {item.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>

            <View>
              <View style={styles.drawerDivider} />
              <TouchableOpacity
                onPress={() => {
                  setDrawerOpen(false);
                  logout();
                }}
                style={styles.logoutRow}
              >
                <Ionicons name="log-out-outline" size={20} color={COLORS.white} />
                <Text style={styles.logoutText}>Logout</Text>
              </TouchableOpacity>
            </View>
          </View>
          <TouchableOpacity
            style={{ flex: 1 }}
            activeOpacity={1}
            onPress={() => setDrawerOpen(false)}
          />
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.white,
    paddingHorizontal: 12,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    gap: 8,
  },
  menuBtn: { padding: 4 },
  brandRow: { flex: 1, flexDirection: "row", alignItems: "center", gap: 8 },
  logo: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  title: { fontSize: 16, fontWeight: "900", color: COLORS.darkGreen },
  sub: { fontSize: 11, color: COLORS.muted, fontWeight: "600" },
  bellBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: COLORS.lightGreen,
    alignItems: "center",
    justifyContent: "center",
  },
  onlinePill: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#DCFCE7",
    borderWidth: 1,
    borderColor: "#86EFAC",
    borderRadius: 999,
    paddingLeft: 10,
    paddingRight: 2,
    height: 34,
  },
  onlineText: { fontSize: 12, fontWeight: "800", color: "#15803D" },
  drawerOverlay: {
    flex: 1,
    flexDirection: "row",
    backgroundColor: "rgba(0,0,0,0.45)",
  },
  drawerPanel: {
    width: "76%",
    maxWidth: 310,
    backgroundColor: "#115A1C",
    paddingHorizontal: 16,
    justifyContent: "space-between",
  },
  drawerTop: { flexDirection: "row", alignItems: "center", gap: 10 },
  drawerLogo: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: COLORS.white,
  },
  drawerName: { color: COLORS.white, fontSize: 16, fontWeight: "800" },
  drawerCode: { color: "#BBF7D0", fontSize: 12, marginTop: 2 },
  closeBtn: { padding: 4 },
  drawerDivider: {
    height: 1,
    backgroundColor: "rgba(255,255,255,0.16)",
    marginVertical: 16,
  },
  drawerNav: { gap: 6 },
  drawerItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 14,
  },
  drawerItemActive: { backgroundColor: "#F2F8EA" },
  drawerItemText: { color: COLORS.white, fontSize: 15, fontWeight: "700" },
  drawerItemTextActive: { color: "#115A1C", fontWeight: "800" },
  logoutRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  logoutText: { color: COLORS.white, fontSize: 15, fontWeight: "800" },
});
