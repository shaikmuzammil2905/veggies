"use client";

import React, { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { ChevronLeft, SlidersHorizontal, X } from "lucide-react";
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
  const [showFilterModal, setShowFilterModal] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/categories", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => {
        const found = (d.categories || []).find(
          (c: { slug: string; name: string }) => c.slug === slug
        );
        if (found) setCategoryName(found.name);
      });
  }, [slug]);

  useEffect(() => {
    let active = true;
    const qs = new URLSearchParams({
      category: slug,
      sort,
      ...(availableOnly ? { available: "true" } : {}),
      ...(maxPrice ? { maxPrice } : {}),
    });
    fetch(`/api/products?${qs.toString()}`, { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => {
        if (active) setProducts(d.products || []);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [slug, sort, availableOnly, maxPrice]);

  return (
    <AppShell hideMobileSearch>
      <div className="flex items-center justify-between gap-3 mb-4">
        <button
          type="button"
          onClick={() => router.back()}
          className="w-9 h-9 rounded-xl bg-white border border-[#E5EEDB] flex items-center justify-center hover:bg-[#EFF8E5] cursor-pointer"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>
        <h1 className="text-xl md:text-2xl font-extrabold text-[#1B2418]">{categoryName}</h1>
        <div className="w-9" />
      </div>

      {/* Sort & Filter Bar matching image copy 8.png */}
      <div className="flex items-center gap-3 mb-5">
        <div className="flex-1 sm:flex-none">
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            className="w-full sm:w-52 px-4 py-2.5 rounded-full bg-white border border-[#DCE8CF] text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-[#478D19] shadow-xs"
          >
            <option value="popular">Sort: Popular</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
            <option value="newest">New Arrivals</option>
          </select>
        </div>
        <button
          type="button"
          onClick={() => setShowFilterModal(true)}
          className="px-5 py-2.5 rounded-full border border-[#DCE8CF] bg-white text-sm font-semibold flex items-center gap-2 shadow-xs hover:bg-[#EFF8E5] transition cursor-pointer"
        >
          <SlidersHorizontal className="w-4 h-4 text-[#478D19]" />
          <span>Filter</span>
        </button>
      </div>

      {/* Filter Popup Modal */}
      {showFilterModal && (
        <div className="fixed inset-0 z-50 bg-black/45 flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="bg-white w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl p-6 space-y-5 shadow-2xl animate-modal-up">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-extrabold text-[#1B2418]">Filter Products</h2>
              <button
                type="button"
                onClick={() => setShowFilterModal(false)}
                className="p-1.5 rounded-full hover:bg-gray-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4 text-sm">
              <label className="flex items-center justify-between p-3.5 rounded-2xl bg-[#FAFCF7] border border-[#E5EEDB] cursor-pointer">
                <span className="font-semibold">In Stock Only</span>
                <input
                  type="checkbox"
                  checked={availableOnly}
                  onChange={(e) => setAvailableOnly(e.target.checked)}
                  className="accent-[#478D19] w-4 h-4"
                />
              </label>

              <div>
                <label className="block font-semibold mb-1.5">Maximum Price (₹)</label>
                <input
                  type="number"
                  value={maxPrice}
                  onChange={(e) => setMaxPrice(e.target.value)}
                  placeholder="e.g. 100"
                  className="w-full px-4 py-2.5 rounded-2xl border border-[#DCE8CF] text-sm"
                />
              </div>
            </div>

            <div className="flex gap-3 pt-2">
              <button
                type="button"
                onClick={() => {
                  setAvailableOnly(false);
                  setMaxPrice("");
                  setShowFilterModal(false);
                }}
                className="flex-1 py-3 rounded-full border border-gray-200 font-bold text-sm cursor-pointer"
              >
                Reset
              </button>
              <button
                type="button"
                onClick={() => setShowFilterModal(false)}
                className="flex-1 py-3 rounded-full bg-gradient-to-r from-[#4B9B18] to-[#2E730D] text-white font-bold text-sm cursor-pointer"
              >
                Apply Filters
              </button>
            </div>
          </div>
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3.5">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="h-64 rounded-3xl bg-gray-100 animate-pulse" />
          ))}
        </div>
      ) : products.length === 0 ? (
        <div className="text-center py-14 bg-white rounded-3xl border border-[#E5EEDB]">
          <p className="font-semibold text-gray-600">No products found in this category.</p>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3.5 animate-fade-up">
          {products.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      )}
    </AppShell>
  );
}
