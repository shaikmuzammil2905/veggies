"use client";

import React, { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { ChevronLeft, SlidersHorizontal } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { ProductCard, ProductCardItem } from "@/components/ProductCard";

export default function CategoryProductsPage() {
  const params = useParams<{ slug: string }>();
  const router = useRouter();
  const slug = params.slug;

  const [products, setProducts] = useState<ProductCardItem[]>([]);
  const [categoryName, setCategoryName] = useState("Vegetables");
  const [sort, setSort] = useState("popular");
  const [availableOnly, setAvailableOnly] = useState(false);
  const [maxPrice, setMaxPrice] = useState("");
  const [showFilters, setShowFilters] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/categories")
      .then((r) => r.json())
      .then((d) => {
        const found = (d.categories || []).find(
          (c: { slug: string; name: string }) => c.slug === slug
        );
        if (found) setCategoryName(found.name);
      });
  }, [slug]);

  useEffect(() => {
    setLoading(true);
    const qs = new URLSearchParams({
      category: slug,
      sort,
      ...(availableOnly ? { available: "true" } : {}),
      ...(maxPrice ? { maxPrice } : {}),
    });
    fetch(`/api/products?${qs.toString()}`)
      .then((r) => r.json())
      .then((d) => setProducts(d.products || []))
      .finally(() => setLoading(false));
  }, [slug, sort, availableOnly, maxPrice]);

  return (
    <AppShell hideMobileSearch>
      <div className="flex items-center justify-between gap-3 mb-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => router.back()}
            className="w-9 h-9 rounded-xl bg-white border border-[#E5EEDB] flex items-center justify-center hover:bg-[#EFF8E5]"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <h1 className="text-xl md:text-2xl font-extrabold text-[#222222]">{categoryName}</h1>
        </div>
      </div>

      {/* Sort & Filter Bar matching reference */}
      <div className="flex items-center gap-3 mb-4">
        <div className="flex-1 sm:flex-none">
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            className="w-full sm:w-52 px-3.5 py-2.5 rounded-xl bg-white border border-[#E5EEDB] text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#478D19]"
          >
            <option value="popular">Sort: Popular</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
            <option value="newest">New Arrivals</option>
          </select>
        </div>
        <button
          type="button"
          onClick={() => setShowFilters((s) => !s)}
          className={`px-4 py-2.5 rounded-xl border text-sm font-semibold flex items-center gap-2 transition ${
            showFilters
              ? "bg-[#EFF8E5] border-[#478D19] text-[#28630E]"
              : "bg-white border-[#E5EEDB] text-[#222222]"
          }`}
        >
          <SlidersHorizontal className="w-4 h-4" />
          <span>Filter</span>
        </button>
      </div>

      {showFilters && (
        <div className="mb-5 p-4 rounded-2xl bg-white border border-[#E5EEDB] flex flex-wrap items-center gap-4 text-sm">
          <label className="flex items-center gap-2 font-medium cursor-pointer">
            <input
              type="checkbox"
              checked={availableOnly}
              onChange={(e) => setAvailableOnly(e.target.checked)}
              className="accent-[#478D19] w-4 h-4"
            />
            In Stock Only
          </label>
          <div className="flex items-center gap-2">
            <span className="text-gray-600">Max Price (₹):</span>
            <input
              type="number"
              value={maxPrice}
              onChange={(e) => setMaxPrice(e.target.value)}
              placeholder="e.g. 100"
              className="w-24 px-2.5 py-1.5 rounded-lg border border-[#DCE8CF] text-sm"
            />
          </div>
          <button
            type="button"
            onClick={() => {
              setAvailableOnly(false);
              setMaxPrice("");
            }}
            className="text-xs font-semibold text-[#478D19] hover:underline ml-auto"
          >
            Reset Filters
          </button>
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3.5">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="h-64 rounded-2xl bg-gray-100 animate-pulse" />
          ))}
        </div>
      ) : products.length === 0 ? (
        <div className="text-center py-14 bg-white rounded-3xl border border-[#E5EEDB]">
          <p className="font-semibold text-gray-600">No products found in this category.</p>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3.5">
          {products.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      )}
    </AppShell>
  );
}
