import React, { useCallback, useEffect, useState } from "react";
import { FlatList, RefreshControl, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { apiFetch } from "../api/client";
import { COLORS, SHADOW } from "../theme";

interface NotifItem {
  id: string;
  title: string;
  message: string;
  createdAt: string;
}

export function NotificationsScreen() {
  const [items, setItems] = useState<NotifItem[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await apiFetch<{ notifications?: NotifItem[] }>("/api/notifications", {
        cache: "no-store",
      });
      setItems(res.notifications || []);
    } catch {
      setItems([]);
    } finally {
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <FlatList
      style={styles.container}
      contentContainerStyle={styles.list}
      data={items}
      keyExtractor={(item) => item.id}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => {
            setRefreshing(true);
            load();
          }}
          tintColor={COLORS.primaryGreen}
        />
      }
      ListEmptyComponent={
        <View style={styles.empty}>
          <Ionicons name="notifications-off-outline" size={44} color={COLORS.muted} />
          <Text style={styles.emptyTitle}>No partner notifications yet</Text>
          <Text style={styles.emptySub}>
            New delivery assignments and payout updates will appear here.
          </Text>
        </View>
      }
      renderItem={({ item }) => (
        <View style={[styles.card, SHADOW]}>
          <Text style={styles.title}>{item.title}</Text>
          <Text style={styles.msg}>{item.message}</Text>
          <Text style={styles.time}>
            {new Date(item.createdAt).toLocaleString("en-IN")}
          </Text>
        </View>
      )}
    />
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.softBg },
  list: { padding: 14, gap: 10, flexGrow: 1 },
  empty: { flex: 1, alignItems: "center", justifyContent: "center", paddingVertical: 80 },
  emptyTitle: { fontSize: 16, fontWeight: "800", color: COLORS.foreground, marginTop: 10 },
  emptySub: { fontSize: 12, color: COLORS.muted, marginTop: 4, textAlign: "center" },
  card: {
    backgroundColor: COLORS.white,
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  title: { fontSize: 14, fontWeight: "800", color: COLORS.foreground },
  msg: { fontSize: 12, color: COLORS.muted, marginTop: 4 },
  time: { fontSize: 10, color: COLORS.muted, marginTop: 6 },
});
