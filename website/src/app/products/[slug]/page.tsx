"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Heart,
  Leaf,
  Minus,
  Plus,
  Share2,
  ShieldCheck,
  ShoppingCart,
  X,
  ZoomIn,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { useApp } from "@/components/AppProvider";
import { translateCatalogName } from "@/lib/i18n";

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
  const { addToCart, wishlistIds, toggleWishlist, showToast, language } = useApp();

  const [product, setProduct] = useState<ProductDetail | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [touchStartX, setTouchStartX] = useState<number | null>(null);
  const [zoomOpen, setZoomOpen] = useState(false);
  const [addedModal, setAddedModal] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`/api/products/${params.slug}`, { cache: "no-store" })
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
            className="mt-4 px-5 py-2.5 rounded-full bg-[#478D19] text-white text-sm font-semibold"
          >
            Back to Home
          </button>
        </div>
      </AppShell>
    );
  }

  const isWishlisted = wishlistIds.includes(product.id);
  const images =
    product.images && product.images.length > 0
      ? product.images
      : [{ id: "0", url: product.primaryImage }];
  const currentImgUrl = images[activeImageIdx]?.url || product.primaryImage;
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

  const handleAdd = async () => {
    const ok = await addToCart(product.id, quantity, false, {
      slug: product.slug,
      name: product.name,
      unit: product.unit,
      effectivePrice: product.effectivePrice,
      b2cPrice: product.b2cPrice,
      primaryImage: product.primaryImage,
      stock: product.stock,
    });
    if (ok) setAddedModal(true);
  };

  return (
    <AppShell hideMobileSearch>
      <div className="max-w-5xl mx-auto animate-fade-up">
        <div className="flex items-center justify-between mb-4">
          <button
            type="button"
            onClick={() => router.back()}
            className="w-9 h-9 rounded-xl bg-white border border-[#E5EEDB] flex items-center justify-center hover:bg-[#EFF8E5] cursor-pointer"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => toggleWishlist(product.id)}
              className="w-9 h-9 rounded-xl bg-white border border-[#E5EEDB] flex items-center justify-center hover:bg-[#EFF8E5] cursor-pointer"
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
              className="w-9 h-9 rounded-xl bg-white border border-[#E5EEDB] flex items-center justify-center hover:bg-[#EFF8E5] cursor-pointer"
            >
              <Share2 className="w-4 h-4 text-gray-600" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 bg-white rounded-3xl border border-[#E5EEDB] p-4 md:p-8 shadow-xs">
          {/* Interactive Multi-Image Gallery with Swipe & Zoom */}
          <div className="flex flex-col items-center">
            <div
              onTouchStart={(e) => setTouchStartX(e.touches[0].clientX)}
              onTouchEnd={(e) => {
                if (touchStartX === null || images.length <= 1) return;
                const diff = touchStartX - e.changedTouches[0].clientX;
                if (diff > 40) setActiveImageIdx((i) => (i + 1) % images.length);
                if (diff < -40) setActiveImageIdx((i) => (i - 1 + images.length) % images.length);
                setTouchStartX(null);
              }}
              className="relative w-full aspect-square max-h-80 rounded-2xl bg-[#FAFCF7] border border-[#E5EEDB]/60 flex items-center justify-center p-4 overflow-hidden group"
            >
              <img
                key={currentImgUrl}
                src={currentImgUrl}
                alt={product.name}
                onError={(e) => {
                  e.currentTarget.src = "/images/products/tomato.jpg";
                }}
                onClick={() => setZoomOpen(true)}
                className="w-full h-full object-contain mix-blend-multiply cursor-zoom-in transition-transform duration-300 group-hover:scale-105"
              />
              <button
                type="button"
                aria-label="Zoom image"
                onClick={() => setZoomOpen(true)}
                className="absolute bottom-3 right-3 w-8 h-8 rounded-full bg-white/90 border border-[#DCE8CF] flex items-center justify-center text-[#28630E] shadow-xs cursor-pointer"
              >
                <ZoomIn className="w-4 h-4" />
              </button>

              {images.length > 1 && (
                <>
                  <button
                    type="button"
                    aria-label="Previous image"
                    onClick={() =>
                      setActiveImageIdx((i) => (i - 1 + images.length) % images.length)
                    }
                    className="absolute left-2.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-white/90 border border-[#DCE8CF] flex items-center justify-center text-[#28630E] shadow-xs cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    aria-label="Next image"
                    onClick={() => setActiveImageIdx((i) => (i + 1) % images.length)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-white/90 border border-[#DCE8CF] flex items-center justify-center text-[#28630E] shadow-xs cursor-pointer"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </>
              )}
            </div>

            {/* Thumbnail Strip (activates automatically when multiple images exist) */}
            {images.length > 1 && (
              <div className="flex items-center justify-center gap-2.5 mt-3.5 flex-wrap">
                {images.map((img, i) => (
                  <button
                    key={img.id || i}
                    type="button"
                    onClick={() => setActiveImageIdx(i)}
                    className={`w-16 h-16 rounded-xl p-1.5 border-2 bg-[#FAFCF7] transition cursor-pointer overflow-hidden ${
                      i === activeImageIdx
                        ? "border-[#478D19] ring-2 ring-[#EFF8E5]"
                        : "border-gray-200 hover:border-[#478D19]/40"
                    }`}
                  >
                    <img
                      src={img.url}
                      alt={`${product.name} view ${i + 1}`}
                      className="w-full h-full object-contain mix-blend-multiply"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Product Info */}
          <div className="flex flex-col justify-between space-y-5">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-[#478D19]">
                {translateCatalogName(language, product.category?.name || "Fresh Produce")}
              </span>
              <h1 className="mt-1 text-2xl md:text-3xl font-black text-[#1B2418]">
                {translateCatalogName(language, product.name)}
              </h1>

              {/* Side-by-side Individual & Business Price */}
              <div className="mt-4 grid grid-cols-2 gap-3">
                <div className="p-3 rounded-2xl border border-[#E5EEDB] bg-white">
                  <p className="text-lg font-extrabold text-[#1B2418]">
                    ₹{product.b2cPrice} <span className="text-xs font-normal">/ {product.unit}</span>
                  </p>
                  <p className="text-[11px] font-medium text-gray-600">(Individual Price)</p>
                </div>

                <div className="p-3 rounded-2xl border border-[#F7DEC8] bg-[#FFF5EB]">
                  <p className="text-lg font-extrabold text-[#B84A14]">
                    ₹{product.b2bPrice} <span className="text-xs font-normal">/ {product.unit}</span>
                  </p>
                  <p className="text-[11px] font-medium text-[#8A4119]">(Business Price)</p>
                </div>
              </div>

              {Array.isArray(product.bulkTiers) && product.bulkTiers.length > 0 && (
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

              <p className="mt-4 text-sm text-gray-700 leading-relaxed">{product.description}</p>

              {/* 3 Pill Badges */}
              <div className="mt-4 flex flex-wrap items-center gap-2 text-xs font-semibold text-[#28630E]">
                <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full border border-[#DCE8CF] bg-[#FAFCF7]">
                  <Leaf className="w-3.5 h-3.5 text-[#478D19]" /> Farm Fresh
                </span>
                <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full border border-[#DCE8CF] bg-[#FAFCF7]">
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#478D19]" /> No Chemicals
                </span>
                <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full border border-[#DCE8CF] bg-[#FAFCF7]">
                  <ShieldCheck className="w-3.5 h-3.5 text-[#478D19]" /> Quality Assured
                </span>
              </div>
            </div>

            {/* Quantity & Add to Cart */}
            <div className="pt-4 border-t border-[#E5EEDB] space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-sm font-bold text-[#1B2418]">Select Quantity</span>
                <span className="text-xs font-medium text-[#478D19]">
                  {outOfStock ? "Out of stock" : `${product.stock} ${product.unit} available`}
                </span>
              </div>

              <div className="flex items-center justify-between bg-white border border-[#DCE8CF] rounded-full px-4 py-2">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  className="w-9 h-9 rounded-full hover:bg-[#EFF8E5] flex items-center justify-center cursor-pointer"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <span className="text-base font-extrabold text-[#1B2418]">
                  {quantity} {product.unit}
                </span>
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.min(product.stock || 99, q + 1))}
                  className="w-9 h-9 rounded-full hover:bg-[#EFF8E5] flex items-center justify-center cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>

              <button
                type="button"
                disabled={outOfStock}
                onClick={handleAdd}
                className="w-full py-3.5 rounded-full bg-gradient-to-r from-[#4B9B18] to-[#2E730D] hover:brightness-105 text-white font-bold text-base flex items-center justify-center gap-2 shadow-md transition disabled:bg-gray-300 cursor-pointer"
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

      {/* Image Zoom Lightbox */}
      {zoomOpen && (
        <div
          onClick={() => setZoomOpen(false)}
          className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4 cursor-zoom-out"
        >
          <div className="relative bg-white rounded-3xl max-w-xl w-full p-4 animate-modal-up">
            <button
              type="button"
              aria-label="Close zoom"
              onClick={() => setZoomOpen(false)}
              className="absolute top-3 right-3 p-2 rounded-full bg-gray-100 hover:bg-gray-200 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
            <img
              src={currentImgUrl}
              alt={product.name}
              className="w-full max-h-[70vh] object-contain"
            />
          </div>
        </div>
      )}

      {/* Added to Cart Popup */}
      {addedModal && (
        <div className="fixed inset-0 z-50 bg-black/45 flex items-end sm:items-center justify-center p-4">
          <div className="bg-white w-full max-w-sm rounded-3xl p-6 text-center space-y-4 shadow-2xl animate-modal-up relative">
            <button
              type="button"
              onClick={() => setAddedModal(false)}
              className="absolute top-4 right-4 p-1 rounded-full hover:bg-gray-100 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
            <div className="w-14 h-14 rounded-full bg-[#EFF8E5] text-[#478D19] flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <h3 className="font-extrabold text-lg text-[#1B2418]">Added to Cart!</h3>
            <p className="text-xs text-gray-600">
              {quantity} {product.unit} of <strong>{product.name}</strong> added at ₹
              {product.effectivePrice}/{product.unit}.
            </p>
            <div className="flex gap-3 pt-1">
              <button
                type="button"
                onClick={() => setAddedModal(false)}
                className="flex-1 py-2.5 rounded-full border border-[#DCE8CF] text-xs font-bold cursor-pointer"
              >
                Continue Shopping
              </button>
              <Link
                href="/cart"
                className="flex-1 py-2.5 rounded-full bg-gradient-to-r from-[#4B9B18] to-[#2E730D] text-white text-xs font-bold"
              >
                View Cart
              </Link>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}
