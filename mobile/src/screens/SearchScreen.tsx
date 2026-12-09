import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import { apiFetch } from "../api/client";
import { CategoryItem, ProductItem } from "../types";
import { ProductCard } from "../components/ProductCard";
import { COLORS } from "../theme";

export function SearchScreen() {
  const navigation = useNavigation<any>();
  const [query, setQuery] = useState("");
  const [selectedCat, setSelectedCat] = useState("ALL");
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [products, setProducts] = useState<ProductItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      apiFetch<{ categories?: CategoryItem[] }>("/api/categories"),
      apiFetch<{ products?: ProductItem[] }>("/api/products"),
    ])
      .then(([c, p]) => {
        setCategories(c.categories || []);
        setProducts(p.products || []);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const filtered = products.filter((p) => {
    const matchesCat = selectedCat === "ALL" || p.category?.slug === selectedCat;
    const q = query.trim().toLowerCase();
    const matchesQuery =
      !q ||
      p.name.toLowerCase().includes(q) ||
      p.description.toLowerCase().includes(q) ||
      (p.category?.name || "").toLowerCase().includes(q);
    return matchesCat && matchesQuery;
  });

  return (
    <View style={styles.container}>
      <View style={styles.searchWrap}>
        <View style={styles.searchBar}>
          <Ionicons name="search" size={18} color={COLORS.muted} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Search fresh tomatoes, spinach, onions..."
            placeholderTextColor={COLORS.muted}
            style={styles.input}
            autoCapitalize="none"
          />
          {query.length > 0 && (
            <TouchableOpacity onPress={() => setQuery("")}>
              <Ionicons name="close-circle" size={18} color={COLORS.muted} />
            </TouchableOpacity>
          )}
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chipsRow}
        >
          <TouchableOpacity
            onPress={() => setSelectedCat("ALL")}
            style={[styles.chip, selectedCat === "ALL" && styles.chipActive]}
          >
            <Text style={[styles.chipText, selectedCat === "ALL" && styles.chipTextActive]}>
              All
            </Text>
          </TouchableOpacity>
          {categories.map((cat) => (
            <TouchableOpacity
              key={cat.id}
              onPress={() => setSelectedCat(cat.slug)}
              style={[styles.chip, selectedCat === cat.slug && styles.chipActive]}
            >
              <Text
                style={[styles.chipText, selectedCat === cat.slug && styles.chipTextActive]}
              >
                {cat.name}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {loading ? (
        <ActivityIndicator size="large" color={COLORS.primaryGreen} style={{ marginTop: 40 }} />
      ) : (
        <FlatList
          contentContainerStyle={styles.list}
          numColumns={2}
          columnWrapperStyle={{ gap: 12 }}
          data={filtered}
          keyExtractor={(item) => item.id}
          ListEmptyComponent={
            <Text style={styles.emptyText}>No matching vegetables found.</Text>
          }
          renderItem={({ item }) => (
            <ProductCard
              product={item}
              onPress={() => navigation.navigate("ProductDetail", { slug: item.slug })}
            />
          )}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  searchWrap: {
    backgroundColor: COLORS.white,
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  searchBar: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.lightGreen,
    borderRadius: 14,
    paddingHorizontal: 12,
    height: 44,
    gap: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  input: {
    flex: 1,
    fontSize: 14,
    color: COLORS.foreground,
  },
  chipsRow: {
    gap: 8,
    paddingTop: 10,
  },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 20,
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  chipActive: {
    backgroundColor: COLORS.primaryGreen,
    borderColor: COLORS.primaryGreen,
  },
  chipText: {
    fontSize: 12,
    fontWeight: "700",
    color: COLORS.foreground,
  },
  chipTextActive: {
    color: COLORS.white,
  },
  list: {
    padding: 16,
    gap: 12,
  },
  emptyText: {
    textAlign: "center",
    color: COLORS.muted,
    marginTop: 40,
    fontSize: 14,
  },
});
