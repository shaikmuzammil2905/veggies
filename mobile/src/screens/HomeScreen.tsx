import React, { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Image,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect, useNavigation } from "@react-navigation/native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { apiFetch, resolveImageUrl } from "../api/client";
import { useApp } from "../context/AppContext";
import { useExpoLocation } from "../hooks/useExpoLocation";
import { CategoryItem, ProductItem } from "../types";
import { ProductCard } from "../components/ProductCard";
import { LANGUAGE_OPTIONS, translateCatalogName } from "../i18n";
import { COLORS, PASTEL_BG, SHADOW } from "../theme";

const HERO_SLIDES = [
  {
    id: "slide-1",
    badge: "Farm-to-Kitchen Freshness",
    titleTop: "Fresh Today,",
    titleBottom: "Delivered Tomorrow.",
    subtitle: "Farm-fresh vegetables for your home, restaurant, hotel and catering needs.",
    image: "/images/hero-bg.png",
  },
  {
    id: "slide-2",
    badge: "B2B Wholesale & B2C Retail",
    titleTop: "Wholesale B2B,",
    titleBottom: "Retail B2C Rates.",
    subtitle: "Dedicated bulk pricing for restaurants & hotels with next-day morning delivery.",
    image: "/images/hero-bg-2.png",
  },
  {
    id: "slide-3",
    badge: "Triple-Sorted Produce",
    titleTop: "Hand-Sorted,",
    titleBottom: "Quality Assured.",
    subtitle: "Hygienic farm produce packed fresh every evening for early morning arrival.",
    image: "/images/hero-bg-3.png",
  },
  {
    id: "slide-4",
    badge: "Next-Day Morning Slots",
    titleTop: "Direct From Farms,",
    titleBottom: "Zero Middlemen.",
    subtitle: "Crisp, chemical-safe vegetables delivered to your doorstep or kitchen dock.",
    image: "/images/splash-bottom.png",
  },
];

export function HomeScreen() {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<any>();
  const { user, selectedAddress, unreadCount, language, setLanguage, t, logout } = useApp();
  const { addressText, refreshLocation } = useExpoLocation();

  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [featured, setFeatured] = useState<ProductItem[]>([]);
  const [bestSellers, setBestSellers] = useState<ProductItem[]>([]);
  const [specials, setSpecials] = useState<ProductItem[]>([]);
  const [freshArrivals, setFreshArrivals] = useState<ProductItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [heroIdx, setHeroIdx] = useState(0);

  const loadCatalog = useCallback(async () => {
    try {
      const [catRes, prodRes] = await Promise.all([
        apiFetch<{ categories?: CategoryItem[] }>("/api/categories", { cache: "no-store" }),
        apiFetch<{ products?: ProductItem[] }>("/api/products", { cache: "no-store" }),
      ]);
      setCategories(catRes.categories || []);
      const all = prodRes.products || [];
      setFeatured(all.filter((p) => p.isFeatured).slice(0, 8));
      setBestSellers(all.filter((p) => p.isBestSeller).slice(0, 8));
      setSpecials(all.filter((p) => p.isTodaySpecial).slice(0, 6));
      setFreshArrivals(all.filter((p) => p.isFreshArrival).slice(0, 8));
    } catch {
      // keep existing
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadCatalog();
  }, [loadCatalog, user]);

  useFocusEffect(
    useCallback(() => {
      loadCatalog();
    }, [loadCatalog])
  );

  useEffect(() => {
    const timer = setInterval(() => {
      setHeroIdx((i) => (i + 1) % HERO_SLIDES.length);
    }, 4500);
    return () => clearInterval(timer);
  }, []);

  const activeHero = HERO_SLIDES[heroIdx];

  const renderSection = (title: string, subtitle: string, items: ProductItem[]) => {
    if (!items.length) return null;
    return (
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <View>
            <Text style={styles.sectionTitle}>{title}</Text>
            <Text style={styles.sectionSub}>{subtitle}</Text>
          </View>
          <TouchableOpacity onPress={() => navigation.navigate("Search")}>
            <Text style={styles.seeAll}>See All</Text>
          </TouchableOpacity>
        </View>
        <FlatList
          horizontal
          showsHorizontalScrollIndicator={false}
          data={items}
          keyExtractor={(item) => item.id}
          contentContainerStyle={{ paddingHorizontal: 16 }}
          renderItem={({ item }) => (
            <ProductCard
              product={item}
              compact
              onPress={() => navigation.navigate("ProductDetail", { slug: item.slug })}
            />
          )}
        />
      </View>
    );
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={{ paddingBottom: 28 }}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => {
            setRefreshing(true);
            loadCatalog();
          }}
          tintColor={COLORS.primaryGreen}
        />
      }
    >
      {/* Top Brand Header */}
      <View style={[styles.header, { paddingTop: Math.max(insets.top + 8, 14) }]}>
        <View style={styles.brandRow}>
          <View style={styles.logoWrap}>
            <Image
              source={require("../../assets/logo.png")}
              style={styles.logo}
              resizeMode="contain"
            />
          </View>
          <TouchableOpacity activeOpacity={0.8} onPress={refreshLocation} style={{ flex: 1 }}>
            <Text style={styles.brandTitle}>THE VEGGIES</Text>
            <Text style={styles.locationText} numberOfLines={1}>
              {selectedAddress
                ? `${selectedAddress.label} • ${selectedAddress.area}`
                : addressText}
            </Text>
          </TouchableOpacity>
        </View>

        <View style={styles.headerActions}>
          <TouchableOpacity
            onPress={() => navigation.navigate("Search")}
            style={styles.iconCircle}
          >
            <Ionicons name="search" size={19} color={COLORS.darkGreen} />
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => navigation.navigate("Notifications")}
            style={styles.iconCircle}
          >
            <Ionicons name="notifications-outline" size={20} color={COLORS.darkGreen} />
            {unreadCount > 0 && (
              <View style={styles.badgeDot}>
                <Text style={styles.badgeDotText}>
                  {unreadCount > 9 ? "9+" : unreadCount}
                </Text>
              </View>
            )}
          </TouchableOpacity>
          {user && (
            <TouchableOpacity
              onPress={logout}
              accessibilityLabel="Logout"
              style={[styles.iconCircle, { backgroundColor: "#FEF2F2" }]}
            >
              <Ionicons name="log-out-outline" size={19} color={COLORS.danger} />
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* Search Bar */}
      <TouchableOpacity
        activeOpacity={0.9}
        onPress={() => navigation.navigate("Search")}
        style={styles.searchStrip}
      >
        <Ionicons name="search" size={17} color={COLORS.muted} />
        <Text style={styles.searchPlaceholder}>
          {t("searchPlaceholder")}
        </Text>
      </TouchableOpacity>

      {/* Language Selector Bar (English -> Telugu -> Hindi -> Urdu) */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.langBar}
      >
        {LANGUAGE_OPTIONS.map((opt) => {
          const active = language === opt.code;
          return (
            <TouchableOpacity
              key={opt.code}
              onPress={() => setLanguage(opt.code)}
              style={[styles.langChip, active && styles.langChipActive]}
            >
              <Text style={[styles.langText, active && styles.langTextActive]}>
                {opt.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {/* Account Mode Banner */}
      <View style={styles.modeBanner}>
        <Ionicons
          name={user?.accountType === "B2B" ? "business" : "leaf"}
          size={15}
          color={user?.accountType === "B2B" ? COLORS.brandPurple : COLORS.darkGreen}
        />
        <Text style={styles.modeText}>
          {user
            ? user.accountType === "B2B"
              ? `B2B Wholesale (${user.businessStatus})`
              : `Hi ${user.name.split(" ")[0]} • ${t("b2cFreshRetail")}`
            : t("b2bBanner")}
        </Text>
        {!user && (
          <TouchableOpacity onPress={() => navigation.navigate("Login")}>
            <Text style={styles.modeLink}>{t("signIn")}</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Hero Carousel Card */}
      <View style={[styles.heroCard, SHADOW]}>
        <Image
          source={{ uri: resolveImageUrl(activeHero.image) }}
          style={styles.heroImage}
          resizeMode="cover"
        />
        <View style={styles.heroOverlay}>
          <View style={styles.heroBadge}>
            <Text style={styles.heroBadgeText}>
              {language === "en" ? activeHero.badge : t("farmFreshness")}
            </Text>
          </View>
          <Text style={styles.heroTitle}>
            {language === "en" ? activeHero.titleTop : t("heroTitle")}
          </Text>
          {language === "en" && (
            <Text style={styles.heroTitleAccent}>{activeHero.titleBottom}</Text>
          )}
          <Text style={styles.heroSub} numberOfLines={2}>
            {language === "en" ? activeHero.subtitle : t("heroSub")}
          </Text>
          <View style={styles.heroBtns}>
            <TouchableOpacity
              onPress={() => navigation.navigate("Categories")}
              style={styles.heroPrimaryBtn}
            >
              <Text style={styles.heroPrimaryText}>{t("orderNow")}</Text>
              <Ionicons name="arrow-forward" size={15} color={COLORS.white} />
            </TouchableOpacity>
            {!user && (
              <TouchableOpacity
                onPress={() => navigation.navigate("Register", { initialType: "B2B" })}
                style={styles.heroSecondaryBtn}
              >
                <Text style={styles.heroSecondaryText}>{t("b2bBulk")}</Text>
              </TouchableOpacity>
            )}
          </View>
          <View style={styles.dotsRow}>
            {HERO_SLIDES.map((s, idx) => (
              <TouchableOpacity
                key={s.id}
                onPress={() => setHeroIdx(idx)}
                style={[styles.dot, idx === heroIdx && styles.dotActive]}
              />
            ))}
          </View>
        </View>
      </View>

      {/* Categories Grid */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <View>
            <Text style={styles.sectionTitle}>{t("shopByCategory")}</Text>
            <Text style={styles.sectionSub}>{t("freshProduce")}</Text>
          </View>
          <TouchableOpacity onPress={() => navigation.navigate("Categories")}>
            <Text style={styles.seeAll}>{t("viewAll")}</Text>
          </TouchableOpacity>
        </View>

        {loading ? (
          <ActivityIndicator color={COLORS.primaryGreen} style={{ marginVertical: 20 }} />
        ) : (
          <View style={styles.catGrid}>
            {categories.slice(0, 6).map((cat, index) => (
              <TouchableOpacity
                key={cat.id}
                activeOpacity={0.85}
                onPress={() =>
                  navigation.navigate("CategoryProducts", {
                    slug: cat.slug,
                    name: cat.name,
                  })
                }
                style={[
                  styles.catCard,
                  { backgroundColor: PASTEL_BG[index % PASTEL_BG.length] },
                ]}
              >
                <Image
                  source={{ uri: resolveImageUrl(cat.imageUrl) }}
                  style={styles.catImg}
                  resizeMode="cover"
                />
                <Text style={styles.catName} numberOfLines={1}>
                  {translateCatalogName(language, cat.name)}
                </Text>
                <Text style={styles.catCount}>
                  {cat._count?.products ?? 0} {t("items")}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        )}
      </View>

      {renderSection(t("featuredProduce"), t("topPicks"), featured)}
      {renderSection(t("bestSellers"), t("mostOrdered"), bestSellers)}
      {renderSection(t("todaysSpecials"), t("seasonalHarvests"), specials)}
      {renderSection(t("freshArrivals"), t("justArrived"), freshArrivals)}

      {/* Trust Promises */}
      <View style={styles.trustGrid}>
        <View style={styles.trustItem}>
          <Ionicons name="checkmark-circle" size={22} color={COLORS.primaryGreen} />
          <Text style={styles.trustTitle}>{t("tripleSorted")}</Text>
          <Text style={styles.trustSub}>{t("hygienicallyPacked")}</Text>
        </View>
        <View style={styles.trustItem}>
          <Ionicons name="time" size={22} color={COLORS.brandOrange} />
          <Text style={styles.trustTitle}>
            {user?.accountType === "B2B" ? "Admin Dispatch" : t("nextDay6am")}
          </Text>
          <Text style={styles.trustSub}>
            {user?.accountType === "B2B" ? "Flexible hotel delivery" : t("morningSlotDelivery")}
          </Text>
        </View>
        <View style={styles.trustItem}>
          <Ionicons name="shield-checkmark" size={22} color={COLORS.brandPurple} />
          <Text style={styles.trustTitle}>{t("b2bAndB2c")}</Text>
          <Text style={styles.trustSub}>Wholesale bulk tiers</Text>
        </View>
      </View>

      {/* Responsive Brand Footer */}
      <View style={styles.footerCard}>
        <View style={styles.footerBrandRow}>
          <Image
            source={require("../../assets/logo.png")}
            style={styles.footerLogo}
            resizeMode="contain"
          />
          <View style={{ flex: 1 }}>
            <Text style={styles.footerTitle}>THE VEGGIES</Text>
            <Text style={styles.footerSub}>
              {user?.accountType === "B2B"
                ? "Hyderabad • Direct B2B Hotel Supply • support@theveggies.in"
                : "Hyderabad • Next-Day Morning Delivery • support@theveggies.in"}
            </Text>
          </View>
        </View>
        <View style={styles.footerLinks}>
          <TouchableOpacity onPress={() => navigation.navigate("Info", { topic: "contact" })}>
            <Text style={styles.footerLinkText}>Contact Us</Text>
          </TouchableOpacity>
          <Text style={styles.footerDot}>•</Text>
          <TouchableOpacity onPress={() => navigation.navigate("Info", { topic: "privacy" })}>
            <Text style={styles.footerLinkText}>Privacy Policy</Text>
          </TouchableOpacity>
          <Text style={styles.footerDot}>•</Text>
          <TouchableOpacity onPress={() => navigation.navigate("Info", { topic: "terms" })}>
            <Text style={styles.footerLinkText}>Terms</Text>
          </TouchableOpacity>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "transparent",
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 10,
    backgroundColor: COLORS.white,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  brandRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    flex: 1,
  },
  logoWrap: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: COLORS.lightGreen,
    padding: 2,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: "center",
    justifyContent: "center",
  },
  logo: {
    width: "100%",
    height: "100%",
    borderRadius: 20,
  },
  searchStrip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginHorizontal: 16,
    marginTop: 10,
    marginBottom: 2,
    paddingHorizontal: 14,
    height: 42,
    borderRadius: 12,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  searchPlaceholder: {
    fontSize: 13,
    color: COLORS.muted,
  },
  langBar: {
    paddingHorizontal: 14,
    paddingTop: 10,
    gap: 8,
  },
  langChip: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  langChipActive: {
    backgroundColor: COLORS.primaryGreen,
    borderColor: COLORS.primaryGreen,
  },
  langText: { fontSize: 12, fontWeight: "700", color: COLORS.darkGreen },
  langTextActive: { color: COLORS.white },
  brandTitle: {
    fontSize: 16,
    fontWeight: "900",
    color: COLORS.darkGreen,
    letterSpacing: 0.4,
  },
  locationText: {
    fontSize: 11,
    color: COLORS.muted,
    marginTop: 1,
  },
  headerActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  iconCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: COLORS.lightGreen,
    alignItems: "center",
    justifyContent: "center",
    position: "relative",
  },
  badgeDot: {
    position: "absolute",
    top: -2,
    right: -2,
    minWidth: 17,
    height: 17,
    borderRadius: 9,
    backgroundColor: COLORS.brandOrange,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 3,
  },
  badgeDotText: {
    color: COLORS.white,
    fontSize: 10,
    fontWeight: "800",
  },
  modeBanner: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.lightGreen,
    paddingHorizontal: 16,
    paddingVertical: 8,
    gap: 6,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  modeText: {
    flex: 1,
    fontSize: 12,
    fontWeight: "600",
    color: COLORS.foreground,
  },
  modeLink: {
    fontSize: 12,
    fontWeight: "800",
    color: COLORS.primaryGreen,
  },
  heroCard: {
    margin: 16,
    borderRadius: 22,
    overflow: "hidden",
    height: 235,
    backgroundColor: "#28630e",
  },
  heroImage: {
    ...StyleSheet.absoluteFill,
    opacity: 0.92,
  },
  heroOverlay: {
    flex: 1,
    padding: 18,
    justifyContent: "space-between",
    backgroundColor: "rgba(20, 48, 12, 0.28)",
  },
  heroBadge: {
    alignSelf: "flex-start",
    backgroundColor: "rgba(255,255,255,0.2)",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 20,
  },
  heroBadgeText: {
    color: COLORS.white,
    fontSize: 11,
    fontWeight: "700",
  },
  heroTitle: {
    fontSize: 22,
    fontWeight: "900",
    color: COLORS.white,
    marginTop: 6,
  },
  heroTitleAccent: {
    fontSize: 22,
    fontWeight: "900",
    color: "#c8f29b",
  },
  heroSub: {
    fontSize: 12,
    color: "rgba(255,255,255,0.9)",
    marginTop: 4,
  },
  heroBtns: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginTop: 10,
  },
  heroPrimaryBtn: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.primaryGreen,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 12,
    gap: 6,
  },
  heroPrimaryText: {
    color: COLORS.white,
    fontSize: 13,
    fontWeight: "800",
  },
  heroSecondaryBtn: {
    backgroundColor: "rgba(255,255,255,0.92)",
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 12,
  },
  heroSecondaryText: {
    color: COLORS.brandPurple,
    fontSize: 12,
    fontWeight: "800",
  },
  dotsRow: {
    flexDirection: "row",
    gap: 6,
    marginTop: 8,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: "rgba(255,255,255,0.4)",
  },
  dotActive: {
    width: 18,
    backgroundColor: COLORS.white,
  },
  section: {
    marginTop: 16,
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    marginBottom: 10,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: "800",
    color: COLORS.foreground,
  },
  sectionSub: {
    fontSize: 12,
    color: COLORS.muted,
  },
  seeAll: {
    fontSize: 13,
    fontWeight: "700",
    color: COLORS.primaryGreen,
  },
  catGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    paddingHorizontal: 16,
    gap: 10,
  },
  catCard: {
    width: "31%",
    borderRadius: 16,
    padding: 10,
    alignItems: "center",
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  catImg: {
    width: 62,
    height: 62,
    borderRadius: 31,
    marginBottom: 8,
  },
  catName: {
    fontSize: 12,
    fontWeight: "700",
    color: COLORS.foreground,
    textAlign: "center",
  },
  catCount: {
    fontSize: 10,
    color: COLORS.muted,
    marginTop: 2,
  },
  trustGrid: {
    flexDirection: "row",
    marginHorizontal: 16,
    marginTop: 24,
    gap: 10,
  },
  trustItem: {
    flex: 1,
    backgroundColor: COLORS.white,
    borderRadius: 14,
    padding: 12,
    alignItems: "center",
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  trustTitle: {
    fontSize: 12,
    fontWeight: "800",
    color: COLORS.foreground,
    marginTop: 6,
    textAlign: "center",
  },
  trustSub: {
    fontSize: 10,
    color: COLORS.muted,
    marginTop: 2,
    textAlign: "center",
  },
  footerCard: {
    marginHorizontal: 16,
    marginTop: 20,
    backgroundColor: COLORS.white,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 10,
  },
  footerBrandRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  footerLogo: {
    width: 34,
    height: 34,
    borderRadius: 17,
  },
  footerTitle: {
    fontSize: 14,
    fontWeight: "900",
    color: COLORS.darkGreen,
  },
  footerSub: {
    fontSize: 11,
    color: COLORS.muted,
    marginTop: 1,
  },
  footerLinks: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: COLORS.lightGreen,
  },
  footerLinkText: {
    fontSize: 12,
    fontWeight: "700",
    color: COLORS.primaryGreen,
  },
  footerDot: {
    fontSize: 12,
    color: COLORS.muted,
  },
});
