"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowRight, Check } from "lucide-react";
import { InvoiceOrderData } from "@/lib/invoice-pdf";

export default function OrderSuccessPage() {
  const params = useParams<{ id: string }>();
  const [order, setOrder] = useState<InvoiceOrderData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`/api/orders/${params.id}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.order) {
          setOrder(d.order);
        } else if (typeof window !== "undefined") {
          const saved = localStorage.getItem(`veggies_order_${params.id}`);
          if (saved) setOrder(JSON.parse(saved));
        }
      })
      .catch(() => {
        if (typeof window !== "undefined") {
          const saved = localStorage.getItem(`veggies_order_${params.id}`);
          if (saved) setOrder(JSON.parse(saved));
        }
      })
      .finally(() => setLoading(false));
  }, [params.id]);

  if (loading) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <div className="w-10 h-10 rounded-full border-4 border-[#478D19] border-t-transparent animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-[100dvh] bg-white flex flex-col justify-between items-center relative overflow-hidden">
      <div className="flex-1 flex flex-col items-center justify-center text-center px-6 py-8 max-w-md mx-auto z-10">
        {/* Celebratory Checkmark matching image copy 12.png */}
        <div className="relative animate-pop-in">
          <span className="absolute -top-3 -left-6 w-3.5 h-3.5 rounded-sm bg-[#E78A2D] rotate-45" />
          <span className="absolute -top-5 right-2 w-3 h-3 rounded-full bg-[#793D82]" />
          <span className="absolute top-6 -right-8 w-3.5 h-3.5 rounded-sm bg-[#F5A623] rotate-12" />
          <span className="absolute bottom-1 -left-7 w-3 h-3 rounded-full bg-[#793D82]" />
          <div className="w-28 h-28 rounded-full bg-[#EFF8E5] flex items-center justify-center shadow-inner">
            <div className="w-22 h-22 rounded-full bg-gradient-to-br from-[#7BC12B] to-[#3D8B16] flex items-center justify-center shadow-lg">
              <Check className="w-12 h-12 text-white stroke-[3.5]" />
            </div>
          </div>
        </div>

        <h1 className="mt-6 text-3xl sm:text-4xl font-black text-[#1E5C0A] leading-tight">
          Order Placed
          <br />
          Successfully!
        </h1>

        <p className="mt-3 text-base sm:text-lg font-extrabold text-[#1B2418]">
          Order ID: #{order?.orderNumber || params.id}
        </p>

        <p className="mt-2 text-sm sm:text-base text-gray-600 leading-relaxed">
          Your order has been placed and will be confirmed.
        </p>

        <p className="mt-1 text-base sm:text-lg font-extrabold text-[#1B2418]">
          {order?.deliveryDate || "Next-Day Delivery"}.
        </p>

        <div className="mt-6 w-full space-y-3">
          <Link
            href={`/track/${params.id}`}
            className="w-full py-3.5 rounded-full bg-gradient-to-r from-[#4B9B18] to-[#2E730D] hover:brightness-105 text-white font-bold text-base flex items-center justify-center gap-2 shadow-md transition"
          >
            <span>Track Order</span>
            <ArrowRight className="w-5 h-5" />
          </Link>

          <Link
            href="/home"
            className="block w-full py-3.5 rounded-full border-2 border-[#1E5C0A]/35 text-[#1B2418] font-bold text-base hover:bg-[#FAFCF7] transition"
          >
            Continue Shopping
          </Link>
        </div>
      </div>

      {/* Bottom Grand Vegetable Banner (image copy 32.png) */}
      <div className="w-full max-w-2xl mx-auto pointer-events-none select-none">
        <img
          src="/images/checkout-banner.png"
          alt="Fresh Vegetables"
          className="w-full h-36 sm:h-44 object-cover object-bottom"
        />
      </div>
    </div>
  );
}
