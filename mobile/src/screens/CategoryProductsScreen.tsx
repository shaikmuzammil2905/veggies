import React, { useEffect, useState } from "react";
import { ActivityIndicator, FlatList, StyleSheet, Text, View } from "react-native";
import { useNavigation, useRoute } from "@react-navigation/native";
import { apiFetch } from "../api/client";
import { ProductItem } from "../types";
import { ProductCard } from "../components/ProductCard";
import { COLORS } from "../theme";

export function CategoryProductsScreen() {
  const route = useRoute<any>();
  const navigation = useNavigation<any>();
  const { slug } = route.params as { slug: string; name: string };

  const [products, setProducts] = useState<ProductItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiFetch<{ products?: ProductItem[] }>(
      `/api/products?category=${encodeURIComponent(slug)}`,
      { cache: "no-store" }
    )
      .then((res) => setProducts(res.products || []))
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

  return (
    <FlatList
      style={styles.container}
      contentContainerStyle={styles.list}
      numColumns={2}
      columnWrapperStyle={{ gap: 12 }}
      data={products}
      keyExtractor={(item) => item.id}
      ListEmptyComponent={
        <View style={styles.center}>
          <Text style={styles.emptyText}>No products found in this category.</Text>
        </View>
      }
      renderItem={({ item }) => (
        <ProductCard
          product={item}
          onPress={() => navigation.navigate("ProductDetail", { slug: item.slug })}
        />
      )}
    />
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 32,
    backgroundColor: COLORS.background,
  },
  list: {
    padding: 16,
    gap: 12,
  },
  emptyText: {
    fontSize: 14,
    color: COLORS.muted,
  },
});
