import React, { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Image,
  RefreshControl,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect, useNavigation } from "@react-navigation/native";
import { apiFetch, resolveImageUrl } from "../api/client";
import { CategoryItem } from "../types";
import { useApp } from "../context/AppContext";
import { translateCatalogName } from "../i18n";
import { COLORS, PASTEL_BG, SHADOW } from "../theme";

export function CategoriesScreen() {
  const navigation = useNavigation<any>();
  const { language, t } = useApp();
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadCategories = useCallback(async () => {
    setError(null);
    try {
      const res = await apiFetch<{ categories?: CategoryItem[] }>("/api/categories", {
        cache: "no-store",
      });
      setCategories(res.categories || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load categories.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadCategories();
  }, [loadCategories]);

  useFocusEffect(
    useCallback(() => {
      loadCategories();
    }, [loadCategories])
  );

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={COLORS.primaryGreen} />
      </View>
    );
  }

  return (
    <FlatList
      style={styles.container}
      contentContainerStyle={styles.list}
      data={categories}
      keyExtractor={(item) => item.id}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => {
            setRefreshing(true);
            loadCategories();
          }}
          tintColor={COLORS.primaryGreen}
        />
      }
      ListEmptyComponent={
        <View style={styles.center}>
          <Ionicons name="leaf-outline" size={42} color={COLORS.primaryGreen} />
          <Text style={styles.emptyTitle}>
            {error ? "Could not load categories" : "No categories available"}
          </Text>
          {error ? <Text style={styles.emptySub}>{error}</Text> : null}
          <TouchableOpacity onPress={loadCategories} style={styles.retryBtn}>
            <Text style={styles.retryText}>Retry</Text>
          </TouchableOpacity>
        </View>
      }
      renderItem={({ item, index }) => (
        <TouchableOpacity
          activeOpacity={0.88}
          onPress={() =>
            navigation.navigate("CategoryProducts", {
              slug: item.slug,
              name: translateCatalogName(language, item.name),
            })
          }
          style={[
            styles.rowCard,
            SHADOW,
            { backgroundColor: PASTEL_BG[index % PASTEL_BG.length] },
          ]}
        >
          <Image
            source={{ uri: resolveImageUrl(item.imageUrl) }}
            style={styles.image}
            resizeMode="cover"
          />
          <View style={styles.info}>
            <Text style={styles.name}>{translateCatalogName(language, item.name)}</Text>
            <Text style={styles.count}>
              ({item._count?.products ?? 0} {t("items")})
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color={COLORS.muted} />
        </TouchableOpacity>
      )}
    />
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "transparent",
  },
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 32,
    backgroundColor: "transparent",
  },
  list: {
    padding: 16,
    gap: 10,
  },
  rowCard: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 16,
    padding: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 14,
  },
  image: {
    width: 62,
    height: 62,
    borderRadius: 14,
    backgroundColor: COLORS.white,
  },
  info: {
    flex: 1,
  },
  name: {
    fontSize: 16,
    fontWeight: "800",
    color: COLORS.foreground,
  },
  count: {
    fontSize: 12,
    color: COLORS.muted,
    marginTop: 2,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: "800",
    color: COLORS.foreground,
    marginTop: 10,
  },
  emptySub: {
    fontSize: 12,
    color: COLORS.muted,
    textAlign: "center",
    marginTop: 4,
  },
  retryBtn: {
    marginTop: 14,
    backgroundColor: COLORS.primaryGreen,
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 12,
  },
  retryText: {
    color: COLORS.white,
    fontSize: 13,
    fontWeight: "800",
  },
});
