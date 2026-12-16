import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation, useRoute } from "@react-navigation/native";
import { apiFetch, resolveImageUrl } from "../api/client";
import { useApp } from "../context/AppContext";
import { translateCatalogName } from "../i18n";
import { ProductItem } from "../types";
import { COLORS, SHADOW } from "../theme";

export function ProductDetailScreen() {
  const route = useRoute<any>();
  const navigation = useNavigation<any>();
  const { slug } = route.params as { slug: string };
  const { user, wishlistIds, addToCart, toggleWishlist, language } = useApp();

  const [product, setProduct] = useState<ProductItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [qty, setQty] = useState(1);

  useEffect(() => {
    apiFetch<{ product?: ProductItem }>(`/api/products/${encodeURIComponent(slug)}`, {
      cache: "no-store",
    })
      .then((res) => setProduct(res.product || null))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [slug]);

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={COLORS.primaryGreen} />
      </View>
    );
  }

  if (!product) {
    return (
      <View style={styles.center}>
        <Text style={styles.notFound}>Product not found.</Text>
      </View>
    );
  }

  const isApprovedB2B = user?.accountType === "B2B" && user?.businessStatus === "APPROVED";
  const isWishlisted = wishlistIds.includes(product.id);
  const basePrice = isApprovedB2B ? product.b2bPrice : product.b2cPrice;

  // Check bulk tier for current quantity
  let effectiveUnit = basePrice;
  if (isApprovedB2B && product.bulkTiers?.length) {
    const sorted = [...product.bulkTiers].sort((a, b) => b.minQty - a.minQty);
    const matched = sorted.find((t) => qty >= t.minQty);
    if (matched && matched.pricePerUnit < effectiveUnit) {
      effectiveUnit = matched.pricePerUnit;
    }
  }

  const badges = (product.badges || "Farm Fresh,No Chemicals,Quality Assured")
    .split(",")
    .map((b) => b.trim())
    .filter(Boolean);

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={{ paddingBottom: 110 }}>
        <View style={styles.imgBox}>
          <Image
            source={{ uri: resolveImageUrl(product.primaryImage) }}
            style={styles.heroImg}
            resizeMode="cover"
          />
          <TouchableOpacity
            onPress={() => toggleWishlist(product.id)}
            style={[styles.wishFab, SHADOW]}
          >
            <Ionicons
              name={isWishlisted ? "heart" : "heart-outline"}
              size={22}
              color={isWishlisted ? COLORS.danger : COLORS.muted}
            />
          </TouchableOpacity>
        </View>

        <View style={styles.body}>
          {product.category?.name && (
            <Text style={styles.catLabel}>
              {translateCatalogName(language, product.category.name)}
            </Text>
          )}
          <Text style={styles.title}>{translateCatalogName(language, product.name)}</Text>
          <Text style={styles.unit}>Sold per {product.unit}</Text>

          <View style={styles.priceBox}>
            <Text style={styles.price}>₹{effectiveUnit}</Text>
            <Text style={styles.perUnit}>/ {product.unit}</Text>
            {isApprovedB2B && product.b2cPrice > effectiveUnit && (
              <Text style={styles.strike}>₹{product.b2cPrice}</Text>
            )}
            {isApprovedB2B && (
              <View style={styles.b2bPill}>
                <Text style={styles.b2bPillText}>B2B Rate</Text>
              </View>
            )}
          </View>

          <View style={styles.badgesRow}>
            {badges.map((b) => (
              <View key={b} style={styles.badgeChip}>
                <Ionicons name="checkmark-circle" size={13} color={COLORS.primaryGreen} />
                <Text style={styles.badgeText}>{b}</Text>
              </View>
            ))}
          </View>

          <Text style={styles.sectionHeading}>About this produce</Text>
          <Text style={styles.desc}>{product.description}</Text>

          {product.bulkTiers && product.bulkTiers.length > 0 && (
            <View style={[styles.tiersCard, SHADOW]}>
              <Text style={styles.tiersTitle}>B2B Bulk Pricing Tiers</Text>
              {product.bulkTiers.map((tier, idx) => (
                <View key={idx} style={styles.tierRow}>
                  <Text style={styles.tierQty}>
                    {tier.minQty}+ {product.unit}
                  </Text>
                  <Text style={styles.tierPrice}>
                    ₹{tier.pricePerUnit} / {product.unit}
                  </Text>
                </View>
              ))}
            </View>
          )}
        </View>
      </ScrollView>

      <View style={[styles.footer, SHADOW]}>
        <View style={styles.qtyBox}>
          <TouchableOpacity
            onPress={() => setQty((q) => Math.max(1, q - 1))}
            style={styles.qtyBtn}
          >
            <Ionicons name="remove" size={18} color={COLORS.darkGreen} />
          </TouchableOpacity>
          <Text style={styles.qtyVal}>{qty}</Text>
          <TouchableOpacity
            onPress={() => setQty((q) => Math.min(product.stock || 99, q + 1))}
            style={styles.qtyBtn}
          >
            <Ionicons name="add" size={18} color={COLORS.darkGreen} />
          </TouchableOpacity>
        </View>

        <TouchableOpacity
          disabled={!product.isAvailable || product.stock <= 0}
          onPress={async () => {
            const ok = await addToCart(product.id, qty, {
              slug: product.slug,
              name: product.name,
              unit: product.unit,
              effectivePrice: effectiveUnit,
              b2cPrice: product.b2cPrice,
              primaryImage: product.primaryImage,
              stock: product.stock,
            });
            if (ok) {
              navigation.navigate("MainTabs", { screen: "CartTab" });
            }
          }}
          style={[
            styles.addCartBtn,
            (!product.isAvailable || product.stock <= 0) && { opacity: 0.5 },
          ]}
        >
          <Ionicons name="bag-add" size={18} color={COLORS.white} />
          <Text style={styles.addCartText}>
            {!product.isAvailable || product.stock <= 0
              ? "Out of Stock"
              : `Add to Cart • ₹${Math.round(effectiveUnit * qty)}`}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "transparent" },
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  notFound: { fontSize: 15, color: COLORS.muted },
  imgBox: { height: 270, backgroundColor: COLORS.lightGreen, position: "relative" },
  heroImg: { width: "100%", height: "100%" },
  wishFab: {
    position: "absolute",
    bottom: 14,
    right: 14,
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: COLORS.white,
    alignItems: "center",
    justifyContent: "center",
  },
  body: { padding: 18 },
  catLabel: {
    fontSize: 12,
    fontWeight: "700",
    color: COLORS.primaryGreen,
    textTransform: "uppercase",
    letterSpacing: 0.6,
  },
  title: { fontSize: 22, fontWeight: "900", color: COLORS.foreground, marginTop: 4 },
  unit: { fontSize: 13, color: COLORS.muted, marginTop: 2 },
  priceBox: { flexDirection: "row", alignItems: "baseline", gap: 6, marginTop: 14 },
  price: { fontSize: 24, fontWeight: "900", color: COLORS.darkGreen },
  perUnit: { fontSize: 13, color: COLORS.muted },
  strike: { fontSize: 15, color: COLORS.muted, textDecorationLine: "line-through", marginLeft: 4 },
  b2bPill: {
    backgroundColor: COLORS.brandPurple,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    marginLeft: 6,
  },
  b2bPillText: { color: COLORS.white, fontSize: 11, fontWeight: "700" },
  badgesRow: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 14 },
  badgeChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: COLORS.lightGreen,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  badgeText: { fontSize: 11, fontWeight: "700", color: COLORS.darkGreen },
  sectionHeading: { fontSize: 15, fontWeight: "800", color: COLORS.foreground, marginTop: 20 },
  desc: { fontSize: 13, color: COLORS.muted, lineHeight: 20, marginTop: 6 },
  tiersCard: {
    marginTop: 18,
    backgroundColor: COLORS.white,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  tiersTitle: { fontSize: 14, fontWeight: "800", color: COLORS.brandPurple, marginBottom: 8 },
  tierRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 6,
    borderTopWidth: 1,
    borderTopColor: COLORS.lightGreen,
  },
  tierQty: { fontSize: 13, fontWeight: "600", color: COLORS.foreground },
  tierPrice: { fontSize: 13, fontWeight: "800", color: COLORS.darkGreen },
  footer: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: COLORS.white,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  qtyBox: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.lightGreen,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 6,
    height: 46,
  },
  qtyBtn: { width: 32, height: 32, alignItems: "center", justifyContent: "center" },
  qtyVal: { fontSize: 15, fontWeight: "800", color: COLORS.foreground, minWidth: 24, textAlign: "center" },
  addCartBtn: {
    flex: 1,
    height: 46,
    borderRadius: 12,
    backgroundColor: COLORS.primaryGreen,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  addCartText: { color: COLORS.white, fontSize: 14, fontWeight: "800" },
});
