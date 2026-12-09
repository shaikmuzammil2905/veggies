"use client";

import React, { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Search } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { ProductCard, ProductCardItem } from "@/components/ProductCard";

interface CategoryItem {
  id: string;
  name: string;
  slug: string;
}

function SearchContent() {
  const params = useSearchParams();
  const [q, setQ] = useState(params.get("q") || "");
  const [category, setCategory] = useState("all");
  const [sort, setSort] = useState("popular");
  const [availableOnly, setAvailableOnly] = useState(false);
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [products, setProducts] = useState<ProductCardItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/categories", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => setCategories(d.categories || []));
  }, []);

  useEffect(() => {
    const qs = new URLSearchParams({
      category,
      sort,
      ...(q.trim() ? { q: q.trim() } : {}),
      ...(availableOnly ? { available: "true" } : {}),
    });
    const timer = setTimeout(() => {
      setLoading(true);
      fetch(`/api/products?${qs.toString()}`, { cache: "no-store" })
        .then((r) => r.json())
        .then((d) => setProducts(d.products || []))
        .finally(() => setLoading(false));
    }, 180);
    return () => clearTimeout(timer);
  }, [q, category, sort, availableOnly]);

  return (
    <AppShell hideMobileSearch>
      <div className="space-y-4">
        <h1 className="text-xl md:text-2xl font-extrabold text-[#222222]">
          Search Fresh Vegetables
        </h1>

        <div className="relative">
          <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search tomato, spinach, broccoli, ginger..."
            className="w-full pl-10 pr-4 py-3 rounded-2xl border border-[#DCE8CF] bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#478D19]"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="px-3.5 py-2 rounded-xl border border-[#E5EEDB] bg-white text-xs md:text-sm font-medium"
          >
            <option value="all">All Categories</option>
            {categories.map((c) => (
              <option key={c.id} value={c.slug}>
                {c.name}
              </option>
            ))}
          </select>

          <select
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            className="px-3.5 py-2 rounded-xl border border-[#E5EEDB] bg-white text-xs md:text-sm font-medium"
          >
            <option value="popular">Sort: Popular</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
            <option value="newest">New Arrivals</option>
          </select>

          <label className="flex items-center gap-2 px-3 py-2 rounded-xl bg-white border border-[#E5EEDB] text-xs md:text-sm font-medium cursor-pointer">
            <input
              type="checkbox"
              checked={availableOnly}
              onChange={(e) => setAvailableOnly(e.target.checked)}
              className="accent-[#478D19]"
            />
            In Stock Only
          </label>
        </div>

        {loading ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
            {[1, 2, 3, 4, 5].map((n) => (
              <div key={n} className="h-60 rounded-2xl bg-gray-100 animate-pulse" />
            ))}
          </div>
        ) : products.length === 0 ? (
          <div className="text-center py-14 bg-white rounded-3xl border border-[#E5EEDB]">
            <p className="font-semibold text-gray-600">No vegetables matched your search.</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3.5">
            {products.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        )}
      </div>
    </AppShell>
  );
}

export default function SearchPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#FAFCF7]" />}>
      <SearchContent />
    </Suspense>
  );
}
