"use client";

import React from "react";
import Link from "next/link";
import { Heart, Minus, Plus } from "lucide-react";
import { useApp } from "./AppProvider";

export interface ProductCardItem {
  id: string;
  name: string;
  slug: string;
  unit: string;
  b2cPrice: number;
  b2bPrice: number;
  effectivePrice: number;
  isB2BApplied?: boolean;
  stock: number;
  isAvailable: boolean;
  primaryImage: string;
}

export function ProductCard({ product }: { product: ProductCardItem }) {
  const { cartItems, addToCart, updateCartQty, wishlistIds, toggleWishlist } = useApp();

  const inCart = cartItems.find((i) => i.productId === product.id);
  const isWishlisted = wishlistIds.includes(product.id);
  const outOfStock = !product.isAvailable || product.stock <= 0;

  return (
    <div className="bg-white rounded-2xl border border-[#E5EEDB] shadow-sm hover:shadow-md transition-all duration-200 flex flex-col overflow-hidden relative group">
      {/* Wishlist Icon */}
      <button
        type="button"
        aria-label="Toggle Wishlist"
        onClick={(e) => {
          e.preventDefault();
          toggleWishlist(product.id);
        }}
        className="absolute top-2.5 right-2.5 z-10 w-8 h-8 rounded-full bg-white/90 shadow-sm flex items-center justify-center hover:scale-105 transition"
      >
        <Heart
          className={`w-4 h-4 ${
            isWishlisted ? "fill-red-500 text-red-500" : "text-gray-400"
          }`}
        />
      </button>

      {/* B2B Badge */}
      {product.isB2BApplied && (
        <span className="absolute top-2.5 left-2.5 z-10 text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#E78A2D] text-white">
          B2B Rate
        </span>
      )}

      {/* Image */}
      <Link
        href={`/products/${product.slug}`}
        className="block p-3 pb-1 bg-[#FAFCF7] group-hover:bg-[#EFF8E5]/60 transition"
      >
        <div className="aspect-square w-full relative overflow-hidden rounded-xl flex items-center justify-center">
          <img
            src={product.primaryImage}
            alt={product.name}
            loading="lazy"
            className="w-full h-full object-contain group-hover:scale-105 transition-transform duration-300"
          />
        </div>
      </Link>

      {/* Info */}
      <div className="p-3 pt-2 flex flex-col flex-1 justify-between gap-2">
        <div>
          <Link href={`/products/${product.slug}`} className="block">
            <h3 className="font-semibold text-sm md:text-base text-[#222222] line-clamp-1 hover:text-[#478D19]">
              {product.name}
            </h3>
          </Link>
          <div className="flex items-baseline gap-1.5 mt-0.5">
            <span className="text-sm md:text-base font-bold text-[#222222]">
              ₹{product.effectivePrice}
            </span>
            <span className="text-xs text-gray-500">/ {product.unit}</span>
            {product.isB2BApplied && product.b2cPrice > product.effectivePrice && (
              <span className="text-[11px] text-gray-400 line-through">
                ₹{product.b2cPrice}
              </span>
            )}
          </div>
          <p
            className={`text-[11px] mt-0.5 ${
              outOfStock ? "text-red-500 font-medium" : "text-[#478D19]"
            }`}
          >
            {outOfStock ? "Out of stock" : `In stock (${product.stock} ${product.unit})`}
          </p>
        </div>

        {/* Add / Quantity Controls */}
        {outOfStock ? (
          <button
            disabled
            className="w-full py-2 rounded-xl bg-gray-100 text-gray-400 text-xs font-semibold cursor-not-allowed"
          >
            Unavailable
          </button>
        ) : inCart ? (
          <div className="flex items-center justify-between bg-[#478D19] text-white rounded-xl px-2 py-1.5">
            <button
              type="button"
              aria-label="Decrease quantity"
              onClick={() => updateCartQty(product.id, inCart.quantity - 1)}
              className="w-7 h-7 flex items-center justify-center rounded-lg hover:bg-[#28630E] transition"
            >
              <Minus className="w-3.5 h-3.5" />
            </button>
            <span className="text-xs font-bold">
              {inCart.quantity} {product.unit}
            </span>
            <button
              type="button"
              aria-label="Increase quantity"
              onClick={() => updateCartQty(product.id, inCart.quantity + 1)}
              className="w-7 h-7 flex items-center justify-center rounded-lg hover:bg-[#28630E] transition"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => addToCart(product.id, 1, true)}
            className="w-full py-2 rounded-xl bg-[#478D19] hover:bg-[#28630E] active:scale-[0.98] text-white text-xs md:text-sm font-semibold transition"
          >
            Add
          </button>
        )}
      </div>
    </div>
  );
}
