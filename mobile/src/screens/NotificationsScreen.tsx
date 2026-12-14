import React from "react";
import {
  FlatList,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import { useApp } from "../context/AppContext";
import { COLORS, SHADOW } from "../theme";

export function NotificationsScreen() {
  const navigation = useNavigation<any>();
  const {
    user,
    notifications,
    unreadCount,
    markNotificationRead,
    refreshNotifications,
  } = useApp();

  if (!user) {
    return (
      <View style={styles.authGate}>
        <Ionicons name="lock-closed-outline" size={46} color={COLORS.primaryGreen} />
        <Text style={styles.authTitle}>Sign in to view your notifications</Text>
        <Text style={styles.authSub}>
          Order updates and account alerts are private to your signed-in account.
        </Text>
        <TouchableOpacity
          onPress={() => navigation.navigate("Login")}
          style={styles.loginBtn}
        >
          <Text style={styles.loginBtnText}>Sign In</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.topBar}>
        <View>
          <Text style={styles.topTitle}>Your Notifications</Text>
          <Text style={styles.topSub}>
            {unreadCount > 0 ? `${unreadCount} unread` : "All caught up"}
          </Text>
        </View>
        {unreadCount > 0 && (
          <TouchableOpacity
            onPress={() => markNotificationRead()}
            style={styles.markAllBtn}
          >
            <Text style={styles.markAllText}>Mark All Read</Text>
          </TouchableOpacity>
        )}
      </View>

      <FlatList
        data={notifications}
        keyExtractor={(item) => item.id}
        onRefresh={refreshNotifications}
        refreshing={false}
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          <View style={styles.emptyWrap}>
            <Ionicons name="notifications-off-outline" size={42} color={COLORS.muted} />
            <Text style={styles.emptyTitle}>No notifications yet</Text>
            <Text style={styles.emptySub}>
              Updates for your orders and account will appear here.
            </Text>
          </View>
        }
        renderItem={({ item }) => (
          <TouchableOpacity
            activeOpacity={0.85}
            onPress={async () => {
              if (!item.isRead) await markNotificationRead(item.id);
              if (item.link?.startsWith("/track/")) {
                const orderId = item.link.replace("/track/", "");
                navigation.navigate("OrderTrack", { id: orderId });
              }
            }}
            style={[
              styles.card,
              SHADOW,
              !item.isRead && styles.unreadCard,
            ]}
          >
            <View style={styles.iconBox}>
              <Ionicons
                name={item.type === "ORDER" ? "cube" : "notifications"}
                size={20}
                color={COLORS.primaryGreen}
              />
            </View>
            <View style={{ flex: 1 }}>
              <View style={styles.rowHeader}>
                <Text style={styles.title}>{item.title}</Text>
                {!item.isRead && <View style={styles.unreadDot} />}
              </View>
              <Text style={styles.msg}>{item.message}</Text>
              <Text style={styles.time}>
                {new Date(item.createdAt).toLocaleString("en-IN")}
              </Text>
            </View>
          </TouchableOpacity>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "transparent" },
  authGate: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 32,
  },
  authTitle: { fontSize: 17, fontWeight: "800", color: COLORS.foreground, marginTop: 12 },
  authSub: { fontSize: 13, color: COLORS.muted, textAlign: "center", marginTop: 6 },
  loginBtn: {
    marginTop: 16,
    backgroundColor: COLORS.primaryGreen,
    paddingHorizontal: 24,
    paddingVertical: 11,
    borderRadius: 12,
  },
  loginBtnText: { color: COLORS.white, fontSize: 14, fontWeight: "800" },
  topBar: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 16,
    backgroundColor: COLORS.white,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  topTitle: { fontSize: 16, fontWeight: "800", color: COLORS.foreground },
  topSub: { fontSize: 11, color: COLORS.muted, marginTop: 2 },
  markAllBtn: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
    backgroundColor: COLORS.lightGreen,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  markAllText: { fontSize: 12, fontWeight: "700", color: COLORS.darkGreen },
  list: { padding: 16, gap: 10 },
  emptyWrap: { alignItems: "center", marginTop: 60, paddingHorizontal: 24 },
  emptyTitle: { fontSize: 16, fontWeight: "800", color: COLORS.foreground, marginTop: 10 },
  emptySub: { fontSize: 12, color: COLORS.muted, textAlign: "center", marginTop: 4 },
  card: {
    flexDirection: "row",
    backgroundColor: COLORS.white,
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 12,
  },
  unreadCard: {
    backgroundColor: COLORS.lightGreen,
    borderColor: COLORS.primaryGreen,
  },
  iconBox: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: COLORS.white,
    alignItems: "center",
    justifyContent: "center",
  },
  rowHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  title: { fontSize: 14, fontWeight: "800", color: COLORS.foreground, flex: 1 },
  unreadDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: COLORS.brandOrange,
  },
  msg: { fontSize: 13, color: COLORS.foreground, marginTop: 3 },
  time: { fontSize: 11, color: COLORS.muted, marginTop: 4 },
});
