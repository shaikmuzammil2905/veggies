"use client";

import React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, ChevronLeft, Minus, Plus, ShoppingBag, Trash2 } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { useApp } from "@/components/AppProvider";

export default function CartPage() {
  const router = useRouter();
  const { user, cartItems, cartSummary, updateCartQty, removeFromCart, clearCart } = useApp();

  return (
    <AppShell hideMobileSearch>
      <div className="max-w-4xl mx-auto">
        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => router.back()}
              className="w-9 h-9 rounded-xl bg-white border border-[#E5EEDB] flex items-center justify-center hover:bg-[#EFF8E5]"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <h1 className="text-xl md:text-2xl font-extrabold text-[#222222]">
              Your Cart ({cartSummary.itemCount} {cartSummary.itemCount === 1 ? "item" : "items"})
            </h1>
          </div>
          {cartItems.length > 0 && (
            <button
              type="button"
              onClick={() => {
                if (confirm("Clear all items from your cart?")) clearCart();
              }}
              className="text-xs font-semibold text-red-600 hover:underline"
            >
              Clear Cart
            </button>
          )}
        </div>

        {!user ? (
          <div className="bg-white rounded-3xl border border-[#E5EEDB] p-8 text-center">
            <ShoppingBag className="w-12 h-12 text-[#478D19] mx-auto mb-3" />
            <h2 className="text-lg font-bold text-[#222222]">Sign in to view your cart</h2>
            <p className="text-sm text-gray-500 mt-1">
              Login with Mobile OTP or Email to save items and unlock B2C/B2B pricing.
            </p>
            <Link
              href="/login"
              className="inline-block mt-5 px-6 py-3 rounded-2xl bg-[#478D19] text-white font-bold text-sm"
            >
              Login Now
            </Link>
          </div>
        ) : cartItems.length === 0 ? (
          <div className="bg-white rounded-3xl border border-[#E5EEDB] p-10 text-center">
            <ShoppingBag className="w-14 h-14 text-gray-300 mx-auto mb-3" />
            <h2 className="text-lg font-bold text-[#222222]">Your cart is empty</h2>
            <p className="text-sm text-gray-500 mt-1">
              Add farm-fresh vegetables to get started with next-day delivery.
            </p>
            <Link
              href="/home"
              className="inline-block mt-5 px-6 py-3 rounded-2xl bg-[#478D19] text-white font-bold text-sm"
            >
              Browse Vegetables
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Cart Items List */}
            <div className="lg:col-span-2 space-y-3">
              {cartItems.map((item) => (
                <div
                  key={item.id}
                  className="bg-white rounded-2xl border border-[#E5EEDB] p-3.5 flex items-center justify-between gap-3 shadow-xs"
                >
                  <div className="flex items-center gap-3.5">
                    <Link
                      href={`/products/${item.slug}`}
                      className="w-16 h-16 rounded-xl bg-[#FAFCF7] flex items-center justify-center shrink-0 overflow-hidden"
                    >
                      <img
                        src={item.image}
                        alt={item.name}
                        className="w-full h-full object-contain"
                      />
                    </Link>
                    <div>
                      <Link
                        href={`/products/${item.slug}`}
                        className="font-bold text-sm md:text-base text-[#222222] hover:text-[#478D19]"
                      >
                        {item.name}
                      </Link>
                      <p className="text-xs text-gray-500 mt-0.5">
                        ₹{item.unitPrice} / {item.unit}
                        {item.isB2BApplied && (
                          <span className="ml-1.5 text-[10px] font-bold text-[#E78A2D]">
                            B2B
                          </span>
                        )}
                      </p>

                      <div className="mt-2 inline-flex items-center gap-2 border border-[#DCE8CF] rounded-xl px-2 py-1 bg-[#FAFCF7]">
                        <button
                          type="button"
                          onClick={() => updateCartQty(item.productId, item.quantity - 1)}
                          className="w-6 h-6 flex items-center justify-center rounded-lg hover:bg-white"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="text-xs font-bold min-w-[44px] text-center">
                          {item.quantity} {item.unit}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateCartQty(item.productId, item.quantity + 1)}
                          className="w-6 h-6 flex items-center justify-center rounded-lg hover:bg-white"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-col items-end justify-between gap-4">
                    <button
                      type="button"
                      aria-label="Remove item"
                      onClick={() => removeFromCart(item.productId)}
                      className="text-gray-400 hover:text-red-500 p-1"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                    <span className="font-extrabold text-base text-[#222222]">
                      ₹{item.lineTotal}
                    </span>
                  </div>
                </div>
              ))}
            </div>

            {/* Summary Card */}
            <div className="bg-white rounded-3xl border border-[#E5EEDB] p-5 h-fit shadow-xs space-y-4">
              <h2 className="font-extrabold text-base text-[#222222]">Bill Summary</h2>
              <div className="space-y-2.5 text-sm">
                <div className="flex justify-between text-gray-600">
                  <span>Item Total</span>
                  <span className="font-semibold text-[#222222]">₹{cartSummary.itemTotal}</span>
                </div>
                {cartSummary.discount > 0 && (
                  <div className="flex justify-between text-[#478D19]">
                    <span>B2B Wholesale Savings</span>
                    <span className="font-semibold">-₹{cartSummary.discount}</span>
                  </div>
                )}
                <div className="flex justify-between text-gray-600">
                  <span>Delivery Charges</span>
                  <span className="font-semibold text-[#222222]">
                    {cartSummary.deliveryCharge === 0 ? (
                      <span className="text-[#478D19]">FREE</span>
                    ) : (
                      `₹${cartSummary.deliveryCharge}`
                    )}
                  </span>
                </div>
                {cartSummary.taxAmount > 0 && (
                  <div className="flex justify-between text-gray-600">
                    <span>Taxes</span>
                    <span className="font-semibold">₹{cartSummary.taxAmount}</span>
                  </div>
                )}
                <div className="pt-3 border-t border-[#E5EEDB] flex justify-between text-base font-extrabold text-[#222222]">
                  <span>Total Payable</span>
                  <span>₹{cartSummary.totalPayable}</span>
                </div>
              </div>

              {cartSummary.deliveryCharge > 0 && (
                <p className="text-[11px] text-[#478D19] bg-[#EFF8E5] px-3 py-2 rounded-xl font-medium">
                  Add ₹{cartSummary.freeDeliveryAbove - cartSummary.itemTotal} more for FREE
                  delivery!
                </p>
              )}

              <Link
                href="/checkout"
                className="w-full py-3.5 rounded-2xl bg-[#478D19] hover:bg-[#28630E] text-white font-bold text-sm flex items-center justify-center gap-2 shadow-md transition"
              >
                <span>Proceed to Checkout</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        )}
      </div>
    </AppShell>
  );
}
