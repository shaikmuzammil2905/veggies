import React from "react";
import {
  Alert,
  FlatList,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import { useApp } from "../context/AppContext";
import { ScreenBackground } from "../components/ScreenBackground";
import { COLORS, SHADOW } from "../theme";

export function NotificationsScreen() {
  const navigation = useNavigation<any>();
  const {
    user,
    notifications,
    unreadCount,
    markNotificationRead,
    deleteNotification,
    clearAllNotifications,
    refreshNotifications,
  } = useApp();

  const handleClearAll = () => {
    Alert.alert(
      "Clear All Notifications",
      "Are you sure you want to delete all notifications from your account?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Clear All",
          style: "destructive",
          onPress: () => clearAllNotifications(),
        },
      ]
    );
  };

  if (!user) {
    return (
      <ScreenBackground>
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
      </ScreenBackground>
    );
  }

  return (
    <ScreenBackground>
      <View style={styles.container}>
        <View style={styles.topBar}>
          <View>
            <Text style={styles.topTitle}>Your Notifications</Text>
            <Text style={styles.topSub}>
              {unreadCount > 0 ? `${unreadCount} unread` : "All caught up"} •{" "}
              {notifications.length} total
            </Text>
          </View>
          <View style={styles.actionRow}>
            {unreadCount > 0 && (
              <TouchableOpacity
                onPress={() => markNotificationRead()}
                style={styles.markAllBtn}
              >
                <Text style={styles.markAllText}>Mark All Read</Text>
              </TouchableOpacity>
            )}
            {notifications.length > 0 && (
              <TouchableOpacity
                onPress={handleClearAll}
                style={styles.clearAllBtn}
              >
                <Ionicons name="trash-outline" size={14} color={COLORS.danger} />
                <Text style={styles.clearAllText}>Clear All</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>

        <FlatList
          data={notifications}
          keyExtractor={(item) => item.id}
          onRefresh={() => refreshNotifications()}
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
                if (!item.isRead) {
                  await markNotificationRead(item.id);
                }
                if (item.link?.startsWith("/track/")) {
                  const orderId = item.link.replace("/track/", "");
                  navigation.navigate("OrderTrack", { id: orderId });
                } else if (item.link && item.link.startsWith("TVG")) {
                  navigation.navigate("OrderTrack", { id: item.link });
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
                  name={
                    item.type === "ORDER"
                      ? "cube"
                      : item.type === "PAYMENT"
                        ? "card"
                        : "notifications"
                  }
                  size={20}
                  color={COLORS.primaryGreen}
                />
              </View>
              <View style={{ flex: 1 }}>
                <View style={styles.rowHeader}>
                  <Text style={styles.title} numberOfLines={1}>
                    {item.title}
                  </Text>
                  {!item.isRead && <View style={styles.unreadDot} />}
                </View>
                <Text style={styles.msg}>{item.message}</Text>
                <Text style={styles.time}>
                  {new Date(item.createdAt).toLocaleString("en-IN")}
                </Text>
              </View>
              <TouchableOpacity
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                onPress={() => deleteNotification(item.id)}
                style={styles.deleteBtn}
              >
                <Ionicons name="trash-outline" size={18} color={COLORS.muted} />
              </TouchableOpacity>
            </TouchableOpacity>
          )}
        />
      </View>
    </ScreenBackground>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "transparent" },
  authGate: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 30,
    backgroundColor: "transparent",
  },
  authTitle: { fontSize: 18, fontWeight: "800", color: COLORS.foreground, marginTop: 12 },
  authSub: { fontSize: 13, color: COLORS.muted, textAlign: "center", marginTop: 6 },
  loginBtn: {
    marginTop: 18,
    backgroundColor: COLORS.primaryGreen,
    paddingHorizontal: 28,
    paddingVertical: 12,
    borderRadius: 12,
  },
  loginBtnText: { color: COLORS.white, fontWeight: "800", fontSize: 14 },
  topBar: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: COLORS.white,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  topTitle: { fontSize: 16, fontWeight: "800", color: COLORS.foreground },
  topSub: { fontSize: 12, color: COLORS.muted, marginTop: 1 },
  actionRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  markAllBtn: {
    backgroundColor: COLORS.lightGreen,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
  },
  markAllText: { fontSize: 11, fontWeight: "700", color: COLORS.darkGreen },
  clearAllBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "#FEF2F2",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#FECACA",
  },
  clearAllText: { fontSize: 11, fontWeight: "700", color: COLORS.danger },
  list: { padding: 14, gap: 10, flexGrow: 1 },
  emptyWrap: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 80,
  },
  emptyTitle: { fontSize: 16, fontWeight: "800", color: COLORS.foreground, marginTop: 10 },
  emptySub: { fontSize: 12, color: COLORS.muted, marginTop: 4, textAlign: "center" },
  card: {
    flexDirection: "row",
    backgroundColor: COLORS.white,
    borderRadius: 14,
    padding: 12,
    gap: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: "flex-start",
  },
  unreadCard: {
    borderColor: COLORS.primaryGreen,
    backgroundColor: "#FAFDF6",
  },
  iconBox: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: COLORS.lightGreen,
    alignItems: "center",
    justifyContent: "center",
  },
  rowHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 6 },
  title: { fontSize: 14, fontWeight: "800", color: COLORS.foreground, flex: 1 },
  unreadDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: COLORS.brandOrange,
  },
  msg: { fontSize: 12, color: COLORS.muted, marginTop: 3, lineHeight: 17 },
  time: { fontSize: 10, color: COLORS.muted, marginTop: 6 },
  deleteBtn: {
    padding: 4,
    alignSelf: "center",
  },
});
