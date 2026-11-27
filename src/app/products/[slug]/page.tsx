"use client";

import React, { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  CheckCircle2,
  ChevronLeft,
  Heart,
  Leaf,
  Minus,
  Plus,
  Share2,
  ShieldCheck,
  ShoppingCart,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { useApp } from "@/components/AppProvider";

interface ProductDetail {
  id: string;
  name: string;
  slug: string;
  description: string;
  unit: string;
  b2cPrice: number;
  b2bPrice: number;
  effectivePrice: number;
  isB2BApplied: boolean;
  stock: number;
  isAvailable: boolean;
  badges: string;
  primaryImage: string;
  images: { id: string; url: string }[];
  bulkTiers: { id: string; minQty: number; pricePerUnit: number }[];
  category: { name: string; slug: string };
}

export default function ProductDetailPage() {
  const params = useParams<{ slug: string }>();
  const router = useRouter();
  const { addToCart, wishlistIds, toggleWishlist, showToast } = useApp();

  const [product, setProduct] = useState<ProductDetail | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`/api/products/${params.slug}`)
      .then((r) => r.json())
      .then((d) => setProduct(d.product || null))
      .finally(() => setLoading(false));
  }, [params.slug]);

  if (loading) {
    return (
      <AppShell hideMobileSearch>
        <div className="h-96 rounded-3xl bg-gray-100 animate-pulse" />
      </AppShell>
    );
  }

  if (!product) {
    return (
      <AppShell hideMobileSearch>
        <div className="text-center py-16 bg-white rounded-3xl border border-[#E5EEDB]">
          <p className="font-bold text-gray-700">Product not found.</p>
          <button
            type="button"
            onClick={() => router.push("/home")}
            className="mt-4 px-5 py-2.5 rounded-xl bg-[#478D19] text-white text-sm font-semibold"
          >
            Back to Home
          </button>
        </div>
      </AppShell>
    );
  }

  const isWishlisted = wishlistIds.includes(product.id);
  const images =
    product.images.length > 0 ? product.images : [{ id: "0", url: product.primaryImage }];
  const outOfStock = !product.isAvailable || product.stock <= 0;

  const handleShare = async () => {
    try {
      if (navigator.share) {
        await navigator.share({ title: product.name, url: window.location.href });
      } else {
        await navigator.clipboard.writeText(window.location.href);
        showToast("Product link copied!");
      }
    } catch {
      // ignore
    }
  };

  return (
    <AppShell hideMobileSearch>
      <div className="max-w-5xl mx-auto">
        {/* Top Action Bar */}
        <div className="flex items-center justify-between mb-4">
          <button
            type="button"
            onClick={() => router.back()}
            className="w-9 h-9 rounded-xl bg-white border border-[#E5EEDB] flex items-center justify-center hover:bg-[#EFF8E5]"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => toggleWishlist(product.id)}
              className="w-9 h-9 rounded-xl bg-white border border-[#E5EEDB] flex items-center justify-center hover:bg-[#EFF8E5]"
            >
              <Heart
                className={`w-4 h-4 ${
                  isWishlisted ? "fill-red-500 text-red-500" : "text-gray-600"
                }`}
              />
            </button>
            <button
              type="button"
              onClick={handleShare}
              className="w-9 h-9 rounded-xl bg-white border border-[#E5EEDB] flex items-center justify-center hover:bg-[#EFF8E5]"
            >
              <Share2 className="w-4 h-4 text-gray-600" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 bg-white rounded-3xl border border-[#E5EEDB] p-4 md:p-8 shadow-xs">
          {/* Image Gallery */}
          <div className="flex flex-col items-center">
            <div className="w-full aspect-square max-h-80 rounded-2xl bg-[#FAFCF7] flex items-center justify-center p-4 overflow-hidden">
              <img
                src={images[activeImageIdx]?.url || product.primaryImage}
                alt={product.name}
                className="w-full h-full object-contain"
              />
            </div>
            {images.length > 1 && (
              <div className="flex items-center gap-2 mt-3">
                {images.map((img, i) => (
                  <button
                    key={img.id}
                    type="button"
                    onClick={() => setActiveImageIdx(i)}
                    className={`h-2 rounded-full transition-all ${
                      i === activeImageIdx ? "w-5 bg-[#478D19]" : "w-2 bg-gray-300"
                    }`}
                  />
                ))}
              </div>
            )}
          </div>

          {/* Product Info */}
          <div className="flex flex-col justify-between space-y-5">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-[#478D19]">
                {product.category.name}
              </span>
              <h1 className="mt-1 text-2xl md:text-3xl font-extrabold text-[#222222]">
                {product.name}
              </h1>

              {/* Dual B2C & B2B Price Boxes matching reference */}
              <div className="mt-4 grid grid-cols-2 gap-3">
                <div
                  className={`p-3 rounded-2xl border ${
                    !product.isB2BApplied
                      ? "border-[#478D19] bg-[#EFF8E5]/60"
                      : "border-gray-200 bg-[#FAFCF7]"
                  }`}
                >
                  <p className="text-lg font-extrabold text-[#222222]">
                    ₹{product.b2cPrice} <span className="text-xs font-normal">/ {product.unit}</span>
                  </p>
                  <p className="text-[11px] font-medium text-gray-600">(Individual Price)</p>
                </div>

                <div
                  className={`p-3 rounded-2xl border ${
                    product.isB2BApplied
                      ? "border-[#E78A2D] bg-amber-50"
                      : "border-amber-200/70 bg-amber-50/40"
                  }`}
                >
                  <p className="text-lg font-extrabold text-[#E78A2D]">
                    ₹{product.b2bPrice} <span className="text-xs font-normal">/ {product.unit}</span>
                  </p>
                  <p className="text-[11px] font-medium text-amber-800">(Business Price)</p>
                </div>
              </div>

              {product.bulkTiers.length > 0 && (
                <div className="mt-3 p-3 rounded-xl bg-[#FAFCF7] border border-[#E5EEDB] text-xs">
                  <p className="font-bold text-[#28630E] mb-1">B2B Bulk Quantity Tiers:</p>
                  <div className="flex flex-wrap gap-2">
                    {product.bulkTiers.map((t) => (
                      <span
                        key={t.id}
                        className="px-2.5 py-1 rounded-lg bg-white border border-[#DCE8CF] font-semibold"
                      >
                        {t.minQty}+ {product.unit}: ₹{t.pricePerUnit}/{product.unit}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              <p className="mt-4 text-sm text-gray-600 leading-relaxed">{product.description}</p>

              {/* Trust Badges */}
              <div className="mt-4 flex flex-wrap items-center gap-3 text-xs font-semibold text-[#28630E]">
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#EFF8E5]">
                  <Leaf className="w-3.5 h-3.5 text-[#478D19]" /> Farm Fresh
                </span>
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#EFF8E5]">
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#478D19]" /> No Chemicals
                </span>
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#EFF8E5]">
                  <ShieldCheck className="w-3.5 h-3.5 text-[#478D19]" /> Quality Assured
                </span>
              </div>
            </div>

            {/* Quantity & Add to Cart */}
            <div className="pt-4 border-t border-[#E5EEDB] space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-sm font-bold text-[#222222]">Select Quantity</span>
                <span className="text-xs font-medium text-[#478D19]">
                  {outOfStock ? "Out of stock" : `${product.stock} ${product.unit} available`}
                </span>
              </div>

              <div className="flex items-center justify-between bg-[#FAFCF7] border border-[#DCE8CF] rounded-2xl px-4 py-2">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  className="w-9 h-9 rounded-xl bg-white border border-gray-200 flex items-center justify-center hover:bg-[#EFF8E5]"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <span className="text-base font-extrabold text-[#222222]">
                  {quantity} {product.unit}
                </span>
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.min(product.stock || 99, q + 1))}
                  className="w-9 h-9 rounded-xl bg-white border border-gray-200 flex items-center justify-center hover:bg-[#EFF8E5]"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>

              <button
                type="button"
                disabled={outOfStock}
                onClick={() => addToCart(product.id, quantity, true)}
                className="w-full py-3.5 rounded-2xl bg-[#478D19] hover:bg-[#28630E] text-white font-bold text-base flex items-center justify-center gap-2 shadow-md transition disabled:bg-gray-300"
              >
                <ShoppingCart className="w-5 h-5" />
                <span>
                  {outOfStock
                    ? "Out of Stock"
                    : `Add to Cart · ₹${product.effectivePrice * quantity}`}
                </span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
