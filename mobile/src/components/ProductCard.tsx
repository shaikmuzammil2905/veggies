import React from "react";
import { Image, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { ProductItem } from "../types";
import { resolveImageUrl } from "../api/client";
import { useApp } from "../context/AppContext";
import { translateCatalogName } from "../i18n";
import { COLORS, SHADOW } from "../theme";

interface Props {
  product: ProductItem;
  onPress: () => void;
  compact?: boolean;
}

export function ProductCard({ product, onPress, compact }: Props) {
  const { user, cartItems, wishlistIds, addToCart, updateCartQty, toggleWishlist, language, t } = useApp();

  const cartItem = cartItems.find((c) => c.productId === product.id);
  const qty = cartItem?.quantity || 0;
  const isWishlisted = wishlistIds.includes(product.id);
  const isApprovedB2B = user?.accountType === "B2B" && user?.businessStatus === "APPROVED";
  const displayPrice = isApprovedB2B ? product.b2bPrice : product.effectivePrice || product.b2cPrice;
  const showStrike = isApprovedB2B && product.b2cPrice > product.b2bPrice;
  const outOfStock = !product.isAvailable || product.stock <= 0;

  return (
    <TouchableOpacity
      activeOpacity={0.88}
      onPress={onPress}
      style={[styles.card, SHADOW, compact && styles.compactCard]}
    >
      <View style={styles.imageWrap}>
        <Image
          source={{ uri: resolveImageUrl(product.primaryImage) }}
          style={styles.image}
          resizeMode="cover"
        />
        {isApprovedB2B && (
          <View style={styles.b2bBadge}>
            <Text style={styles.b2bBadgeText}>B2B</Text>
          </View>
        )}
        <TouchableOpacity
          onPress={() => toggleWishlist(product.id)}
          style={styles.wishBtn}
          hitSlop={8}
        >
          <Ionicons
            name={isWishlisted ? "heart" : "heart-outline"}
            size={17}
            color={isWishlisted ? COLORS.danger : COLORS.muted}
          />
        </TouchableOpacity>
      </View>

      <View style={styles.body}>
        <Text style={styles.name} numberOfLines={1}>
          {translateCatalogName(language, product.name)}
        </Text>
        <Text style={styles.unit}>
          / {String(product.unit || "KG").replace(/^1\s+/i, "").trim().toUpperCase()}
        </Text>

        <View style={styles.priceRow}>
          <View>
            <Text style={styles.price}>₹{displayPrice}</Text>
            {showStrike && <Text style={styles.strike}>₹{product.b2cPrice}</Text>}
          </View>

          {outOfStock ? (
            <View style={styles.oosBadge}>
              <Text style={styles.oosText}>Out</Text>
            </View>
          ) : qty > 0 ? (
            <View style={styles.stepper}>
              <TouchableOpacity
                onPress={() => updateCartQty(product.id, qty - 1)}
                style={styles.stepBtn}
              >
                <Ionicons name="remove" size={14} color={COLORS.white} />
              </TouchableOpacity>
              <Text style={styles.stepQty}>{qty}</Text>
              <TouchableOpacity
                onPress={() => updateCartQty(product.id, qty + 1)}
                style={styles.stepBtn}
              >
                <Ionicons name="add" size={14} color={COLORS.white} />
              </TouchableOpacity>
            </View>
          ) : (
            <TouchableOpacity
              onPress={() =>
                addToCart(product.id, 1, {
                  slug: product.slug,
                  name: product.name,
                  unit: product.unit,
                  effectivePrice: displayPrice,
                  b2cPrice: product.b2cPrice,
                  primaryImage: product.primaryImage,
                  stock: product.stock,
                })
              }
              style={styles.addBtn}
            >
              <Ionicons name="add" size={15} color={COLORS.white} />
              <Text style={styles.addBtnText}>{t("addToCart")}</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.white,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    overflow: "hidden",
    flex: 1,
  },
  compactCard: {
    width: 164,
    flex: 0,
    marginRight: 12,
  },
  imageWrap: {
    height: 120,
    backgroundColor: COLORS.lightGreen,
    position: "relative",
  },
  image: {
    width: "100%",
    height: "100%",
  },
  b2bBadge: {
    position: "absolute",
    top: 8,
    left: 8,
    backgroundColor: COLORS.brandPurple,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 8,
  },
  b2bBadgeText: {
    color: COLORS.white,
    fontSize: 10,
    fontWeight: "700",
  },
  wishBtn: {
    position: "absolute",
    top: 8,
    right: 8,
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: "rgba(255,255,255,0.92)",
    alignItems: "center",
    justifyContent: "center",
  },
  body: {
    padding: 10,
  },
  name: {
    fontSize: 14,
    fontWeight: "700",
    color: COLORS.foreground,
  },
  unit: {
    fontSize: 11,
    color: COLORS.muted,
    marginTop: 2,
  },
  priceRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 10,
  },
  price: {
    fontSize: 15,
    fontWeight: "800",
    color: COLORS.darkGreen,
  },
  strike: {
    fontSize: 11,
    color: COLORS.muted,
    textDecorationLine: "line-through",
  },
  addBtn: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.primaryGreen,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
    gap: 2,
  },
  addBtnText: {
    color: COLORS.white,
    fontSize: 12,
    fontWeight: "700",
  },
  stepper: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.primaryGreen,
    borderRadius: 10,
    paddingHorizontal: 4,
    paddingVertical: 4,
    gap: 6,
  },
  stepBtn: {
    width: 20,
    height: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  stepQty: {
    color: COLORS.white,
    fontSize: 12,
    fontWeight: "700",
    minWidth: 14,
    textAlign: "center",
  },
  oosBadge: {
    backgroundColor: COLORS.dangerBg,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  oosText: {
    color: COLORS.danger,
    fontSize: 11,
    fontWeight: "700",
  },
});
