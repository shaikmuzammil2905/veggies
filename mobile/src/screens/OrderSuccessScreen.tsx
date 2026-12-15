import React from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation, useRoute } from "@react-navigation/native";
import { OrderRecord } from "../types";
import { COLORS, SHADOW } from "../theme";

export function OrderSuccessScreen() {
  const route = useRoute<any>();
  const navigation = useNavigation<any>();
  const { orderNumber, totalAmount, deliveryDate, order } = (route.params || {}) as {
    orderNumber?: string;
    totalAmount?: number;
    deliveryDate?: string;
    order?: OrderRecord;
  };

  return (
    <View style={styles.container}>
      <View style={[styles.card, SHADOW]}>
        <View style={styles.checkCircle}>
          <Ionicons name="checkmark" size={44} color={COLORS.white} />
        </View>
        <Text style={styles.title}>Order Confirmed!</Text>
        <Text style={styles.sub}>
          Your fresh vegetables are scheduled for {deliveryDate || "tomorrow morning"}.
        </Text>

        <View style={styles.metaBox}>
          <View style={styles.metaRow}>
            <Text style={styles.metaLabel}>Order Number</Text>
            <Text style={styles.metaVal}>{orderNumber || "TVG"}</Text>
          </View>
          <View style={styles.metaRow}>
            <Text style={styles.metaLabel}>Amount</Text>
            <Text style={styles.metaVal}>₹{totalAmount ?? 0}</Text>
          </View>
        </View>

        <TouchableOpacity
          onPress={() =>
            navigation.replace("OrderTrack", {
              id: orderNumber || "",
              order,
            })
          }
          style={styles.primaryBtn}
        >
          <Text style={styles.primaryText}>Track Order</Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => navigation.navigate("MainTabs", { screen: "HomeTab" })}
          style={styles.secondaryBtn}
        >
          <Text style={styles.secondaryText}>Continue Shopping</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "transparent",
    alignItems: "center",
    justifyContent: "center",
    padding: 20,
  },
  card: {
    width: "100%",
    backgroundColor: COLORS.white,
    borderRadius: 24,
    padding: 24,
    alignItems: "center",
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  checkCircle: {
    width: 78,
    height: 78,
    borderRadius: 39,
    backgroundColor: COLORS.primaryGreen,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
  },
  title: { fontSize: 22, fontWeight: "900", color: COLORS.foreground },
  sub: { fontSize: 13, color: COLORS.muted, textAlign: "center", marginTop: 6 },
  metaBox: {
    width: "100%",
    backgroundColor: COLORS.lightGreen,
    borderRadius: 14,
    padding: 14,
    marginTop: 18,
    gap: 8,
  },
  metaRow: { flexDirection: "row", justifyContent: "space-between" },
  metaLabel: { fontSize: 13, color: COLORS.muted },
  metaVal: { fontSize: 14, fontWeight: "800", color: COLORS.darkGreen },
  primaryBtn: {
    width: "100%",
    height: 46,
    borderRadius: 12,
    backgroundColor: COLORS.primaryGreen,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 20,
  },
  primaryText: { color: COLORS.white, fontSize: 15, fontWeight: "800" },
  secondaryBtn: {
    width: "100%",
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 10,
  },
  secondaryText: { color: COLORS.foreground, fontSize: 14, fontWeight: "700" },
});
