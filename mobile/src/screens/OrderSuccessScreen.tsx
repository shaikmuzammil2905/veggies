import React from "react";
import { Image, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation, useRoute } from "@react-navigation/native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { OrderRecord } from "../types";
import { COLORS, SHADOW } from "../theme";

export function OrderSuccessScreen() {
  const route = useRoute<any>();
  const navigation = useNavigation<any>();
  const insets = useSafeAreaInsets();
  const { orderNumber, totalAmount, deliveryDate, order } = (route.params || {}) as {
    orderNumber?: string;
    totalAmount?: number;
    deliveryDate?: string;
    order?: OrderRecord;
  };

  const displayId = orderNumber || order?.orderNumber || "TVG";
  const displayDate = deliveryDate || order?.deliveryDate || "Tomorrow Morning";

  return (
    <View style={[styles.container, { paddingTop: Math.max(insets.top + 16, 36) }]}>
      <View style={styles.topContent}>
        {/* Confetti + Checkmark Badge */}
        <View style={styles.badgeStage}>
          <View style={[styles.confetti, { top: 6, left: 32, backgroundColor: "#F59E0B", transform: [{ rotate: "-25deg" }] }]} />
          <View style={[styles.confetti, { top: 2, right: 34, backgroundColor: "#9333EA", transform: [{ rotate: "30deg" }] }]} />
          <View style={[styles.confetti, { top: 44, left: 10, backgroundColor: "#EA580C", transform: [{ rotate: "18deg" }] }]} />
          <View style={[styles.confetti, { top: 42, right: 12, backgroundColor: "#FACC15", transform: [{ rotate: "-20deg" }] }]} />
          <View style={[styles.confettiDot, { bottom: 16, left: 26, backgroundColor: "#F59E0B" }]} />
          <View style={[styles.confettiDot, { bottom: 14, right: 26, backgroundColor: "#7C3AED" }]} />

          <View style={[styles.checkOuter, SHADOW]}>
            <View style={styles.checkCircle}>
              <Ionicons name="checkmark" size={54} color={COLORS.white} />
            </View>
          </View>
        </View>

        <Text style={styles.title}>Order Placed{"\n"}Successfully!</Text>

        <Text style={styles.orderIdText}>Order ID: #{displayId}</Text>

        <Text style={styles.sub}>
          Your order has been placed and will be confirmed.
        </Text>

        <Text style={styles.dateText}>{displayDate}.</Text>

        {typeof totalAmount === "number" && totalAmount > 0 && (
          <View style={styles.amountPill}>
            <Text style={styles.amountPillText}>Total Payable: ₹{totalAmount}</Text>
          </View>
        )}

        <TouchableOpacity
          activeOpacity={0.9}
          onPress={() =>
            navigation.replace("OrderTrack", {
              id: displayId,
              order,
            })
          }
          style={[styles.primaryBtn, SHADOW]}
        >
          <Text style={styles.primaryText}>Track Order</Text>
          <Ionicons name="arrow-forward" size={20} color={COLORS.white} />
        </TouchableOpacity>

        <TouchableOpacity
          activeOpacity={0.85}
          onPress={() => navigation.navigate("MainTabs", { screen: "HomeTab" })}
          style={styles.secondaryBtn}
        >
          <Text style={styles.secondaryText}>Continue Shopping</Text>
        </TouchableOpacity>
      </View>

      <Image
        source={require("../../assets/splash-bottom.png")}
        style={styles.bottomBasket}
        resizeMode="cover"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#FFFFFF",
    justifyContent: "space-between",
  },
  topContent: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 26,
  },
  badgeStage: {
    width: 170,
    height: 132,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 14,
  },
  confetti: {
    position: "absolute",
    width: 14,
    height: 7,
    borderRadius: 3,
  },
  confettiDot: {
    position: "absolute",
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  checkOuter: {
    width: 108,
    height: 108,
    borderRadius: 54,
    backgroundColor: "#E8F6D8",
    alignItems: "center",
    justifyContent: "center",
  },
  checkCircle: {
    width: 92,
    height: 92,
    borderRadius: 46,
    backgroundColor: "#53A318",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 3,
    borderColor: "#7AC832",
  },
  title: {
    fontSize: 28,
    lineHeight: 34,
    fontWeight: "900",
    color: "#225711",
    textAlign: "center",
  },
  orderIdText: {
    marginTop: 12,
    fontSize: 18,
    fontWeight: "800",
    color: "#1B2418",
  },
  sub: {
    fontSize: 14,
    lineHeight: 20,
    color: "#4B5563",
    textAlign: "center",
    marginTop: 8,
    maxWidth: 290,
  },
  dateText: {
    marginTop: 6,
    fontSize: 16,
    fontWeight: "800",
    color: "#1B2418",
  },
  amountPill: {
    marginTop: 10,
    backgroundColor: COLORS.lightGreen,
    paddingHorizontal: 14,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  amountPillText: {
    fontSize: 12,
    fontWeight: "800",
    color: COLORS.darkGreen,
  },
  primaryBtn: {
    width: "100%",
    height: 52,
    borderRadius: 26,
    backgroundColor: "#4E9A16",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    marginTop: 22,
  },
  primaryText: {
    color: COLORS.white,
    fontSize: 17,
    fontWeight: "800",
  },
  secondaryBtn: {
    width: "100%",
    height: 50,
    borderRadius: 25,
    borderWidth: 1.5,
    borderColor: "#374151",
    backgroundColor: COLORS.white,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 12,
  },
  secondaryText: {
    color: "#1B2418",
    fontSize: 16,
    fontWeight: "800",
  },
  bottomBasket: {
    width: "100%",
    height: 130,
  },
});
