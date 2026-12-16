import React from "react";
import {
  FlatList,
  Image,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import { resolveImageUrl } from "../api/client";
import { useApp } from "../context/AppContext";
import { translateCatalogName } from "../i18n";
import { COLORS, SHADOW } from "../theme";

export function CartScreen() {
  const navigation = useNavigation<any>();
  const { user, cartItems, cartSummary, updateCartQty, removeFromCart, language } = useApp();

  if (cartItems.length === 0) {
    return (
      <View style={styles.emptyWrap}>
        <View style={styles.emptyIcon}>
          <Ionicons name="basket-outline" size={44} color={COLORS.primaryGreen} />
        </View>
        <Text style={styles.emptyTitle}>Your basket is empty</Text>
        <Text style={styles.emptySub}>
          Add fresh farm vegetables for next-day morning delivery.
        </Text>
        <TouchableOpacity
          onPress={() => navigation.navigate("HomeTab")}
          style={styles.shopBtn}
        >
          <Text style={styles.shopBtnText}>Browse Vegetables</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const freeDeliveryRemaining = Math.max(
    0,
    cartSummary.freeDeliveryAbove - cartSummary.itemTotal
  );

  return (
    <View style={styles.container}>
      {freeDeliveryRemaining > 0 ? (
        <View style={styles.freeBanner}>
          <Ionicons name="bicycle" size={16} color={COLORS.brandOrange} />
          <Text style={styles.freeText}>
            Add ₹{Math.round(freeDeliveryRemaining)} more for FREE next-day delivery!
          </Text>
        </View>
      ) : (
        <View style={[styles.freeBanner, { backgroundColor: COLORS.lightGreen }]}>
          <Ionicons name="checkmark-circle" size={16} color={COLORS.primaryGreen} />
          <Text style={[styles.freeText, { color: COLORS.darkGreen }]}>
            You unlocked FREE next-day morning delivery!
          </Text>
        </View>
      )}

      <FlatList
        data={cartItems}
        keyExtractor={(item) => item.productId}
        contentContainerStyle={{ padding: 16, paddingBottom: 170, gap: 12 }}
        renderItem={({ item }) => (
          <View style={[styles.card, SHADOW]}>
            <Image
              source={{ uri: resolveImageUrl(item.image) }}
              style={styles.thumb}
              resizeMode="cover"
            />
            <View style={styles.info}>
              <Text style={styles.name} numberOfLines={1}>
                {translateCatalogName(language, item.name)}
              </Text>
              <Text style={styles.unit}>
                ₹{item.unitPrice} / {item.unit}
              </Text>
              <Text style={styles.lineTotal}>₹{Math.round(item.lineTotal * 100) / 100}</Text>
            </View>

            <View style={styles.actions}>
              <TouchableOpacity
                onPress={() => removeFromCart(item.productId)}
                style={styles.trashBtn}
              >
                <Ionicons name="trash-outline" size={16} color={COLORS.danger} />
              </TouchableOpacity>
              <View style={styles.stepper}>
                <TouchableOpacity
                  onPress={() => updateCartQty(item.productId, item.quantity - 1)}
                  style={styles.stepBtn}
                >
                  <Ionicons name="remove" size={14} color={COLORS.white} />
                </TouchableOpacity>
                <Text style={styles.stepQty}>{item.quantity}</Text>
                <TouchableOpacity
                  onPress={() => updateCartQty(item.productId, item.quantity + 1)}
                  style={styles.stepBtn}
                >
                  <Ionicons name="add" size={14} color={COLORS.white} />
                </TouchableOpacity>
              </View>
            </View>
          </View>
        )}
      />

      <View style={[styles.summaryBox, SHADOW]}>
        <View style={styles.sumRow}>
          <Text style={styles.sumLabel}>Item Total ({cartSummary.totalUnits} units)</Text>
          <Text style={styles.sumVal}>₹{cartSummary.itemTotal}</Text>
        </View>
        {cartSummary.discount > 0 && (
          <View style={styles.sumRow}>
            <Text style={[styles.sumLabel, { color: COLORS.primaryGreen }]}>B2B Savings</Text>
            <Text style={[styles.sumVal, { color: COLORS.primaryGreen }]}>
              -₹{cartSummary.discount}
            </Text>
          </View>
        )}
        <View style={styles.sumRow}>
          <Text style={styles.sumLabel}>Delivery Charge</Text>
          <Text style={styles.sumVal}>
            {cartSummary.deliveryCharge === 0 ? "FREE" : `₹${cartSummary.deliveryCharge}`}
          </Text>
        </View>
        <View style={[styles.sumRow, styles.totalRow]}>
          <Text style={styles.totalLabel}>Total Payable</Text>
          <Text style={styles.totalVal}>₹{cartSummary.totalPayable}</Text>
        </View>

        <TouchableOpacity
          onPress={() => {
            if (!user) {
              navigation.navigate("Login");
            } else {
              navigation.navigate("Checkout");
            }
          }}
          style={styles.checkoutBtn}
        >
          <Text style={styles.checkoutText}>
            {user ? "Proceed to Checkout" : "Sign In to Checkout"}
          </Text>
          <Ionicons name="arrow-forward" size={17} color={COLORS.white} />
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "transparent" },
  emptyWrap: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 32,
    backgroundColor: "transparent",
  },
  emptyIcon: {
    width: 82,
    height: 82,
    borderRadius: 41,
    backgroundColor: COLORS.lightGreen,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
  },
  emptyTitle: { fontSize: 18, fontWeight: "800", color: COLORS.foreground },
  emptySub: { fontSize: 13, color: COLORS.muted, textAlign: "center", marginTop: 6 },
  shopBtn: {
    marginTop: 20,
    backgroundColor: COLORS.primaryGreen,
    paddingHorizontal: 22,
    paddingVertical: 12,
    borderRadius: 12,
  },
  shopBtnText: { color: COLORS.white, fontSize: 14, fontWeight: "800" },
  freeBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: COLORS.warningBg,
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  freeText: { fontSize: 12, fontWeight: "700", color: COLORS.warning },
  card: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.white,
    borderRadius: 16,
    padding: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 12,
  },
  thumb: { width: 66, height: 66, borderRadius: 12, backgroundColor: COLORS.lightGreen },
  info: { flex: 1 },
  name: { fontSize: 14, fontWeight: "800", color: COLORS.foreground },
  unit: { fontSize: 12, color: COLORS.muted, marginTop: 2 },
  lineTotal: { fontSize: 15, fontWeight: "800", color: COLORS.darkGreen, marginTop: 4 },
  actions: { alignItems: "flex-end", justifyContent: "space-between", height: 66 },
  trashBtn: { padding: 4 },
  stepper: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.primaryGreen,
    borderRadius: 10,
    paddingHorizontal: 6,
    paddingVertical: 4,
    gap: 8,
  },
  stepBtn: { width: 20, height: 20, alignItems: "center", justifyContent: "center" },
  stepQty: { color: COLORS.white, fontSize: 13, fontWeight: "800" },
  summaryBox: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: COLORS.white,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    padding: 16,
    gap: 6,
  },
  sumRow: { flexDirection: "row", justifyContent: "space-between" },
  sumLabel: { fontSize: 13, color: COLORS.muted },
  sumVal: { fontSize: 13, fontWeight: "700", color: COLORS.foreground },
  totalRow: {
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingTop: 8,
    marginTop: 2,
  },
  totalLabel: { fontSize: 15, fontWeight: "900", color: COLORS.foreground },
  totalVal: { fontSize: 17, fontWeight: "900", color: COLORS.darkGreen },
  checkoutBtn: {
    marginTop: 8,
    height: 46,
    borderRadius: 12,
    backgroundColor: COLORS.primaryGreen,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  checkoutText: { color: COLORS.white, fontSize: 15, fontWeight: "800" },
});
