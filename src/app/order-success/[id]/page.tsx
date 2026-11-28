"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowRight, Check, FileText } from "lucide-react";
import { downloadOrderInvoicePdf, InvoiceOrderData } from "@/lib/invoice-pdf";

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
    <div className="min-h-screen bg-white flex flex-col justify-between items-center relative overflow-hidden">
      <div className="flex-1 flex flex-col items-center justify-center text-center px-6 py-10 max-w-md mx-auto">
        {/* Celebratory Checkmark matching image copy 12.png */}
        <div className="relative animate-pop-in">
          <span className="absolute -top-3 -left-6 w-3 h-3 rounded-sm bg-[#E78A2D] rotate-45" />
          <span className="absolute -top-5 right-2 w-2.5 h-2.5 rounded-full bg-[#793D82]" />
          <span className="absolute top-6 -right-8 w-3 h-3 rounded-sm bg-[#F5A623] rotate-12" />
          <span className="absolute bottom-1 -left-7 w-2.5 h-2.5 rounded-full bg-[#793D82]" />
          <div className="w-28 h-28 rounded-full bg-[#EFF8E5] flex items-center justify-center shadow-inner">
            <div className="w-22 h-22 rounded-full bg-gradient-to-br from-[#7BC12B] to-[#3D8B16] flex items-center justify-center shadow-lg">
              <Check className="w-12 h-12 text-white stroke-[3.5]" />
            </div>
          </div>
        </div>

        <h1 className="mt-6 text-3xl font-black text-[#1E5C0A] leading-tight">
          Order Placed
          <br />
          Successfully!
        </h1>

        {order ? (
          <>
            <p className="mt-3 text-base font-extrabold text-[#1B2418]">
              Order ID: #{order.orderNumber}
            </p>
            <p className="mt-2 text-sm text-gray-600 leading-relaxed">
              Your order has been placed and will be confirmed.
            </p>
            <p className="mt-1 text-base font-extrabold text-[#1B2418]">
              {order.deliveryDate}.
            </p>
          </>
        ) : (
          <p className="mt-2 text-sm text-gray-600">
            Order ID: #{params.id} has been confirmed.
          </p>
        )}

        <div className="mt-6 w-full space-y-3">
          <Link
            href={`/track/${params.id}`}
            className="w-full py-3.5 rounded-full bg-gradient-to-r from-[#4B9B18] to-[#2E730D] hover:brightness-105 text-white font-bold text-sm flex items-center justify-center gap-2 shadow-md transition"
          >
            <span>Track Order</span>
            <ArrowRight className="w-4 h-4" />
          </Link>

          <Link
            href="/home"
            className="block w-full py-3.5 rounded-full border-2 border-[#1E5C0A]/30 text-[#1B2418] font-bold text-sm hover:bg-[#FAFCF7] transition"
          >
            Continue Shopping
          </Link>

          {order && (
            <button
              type="button"
              onClick={() => downloadOrderInvoicePdf(order)}
              className="w-full py-2.5 text-xs font-bold text-[#478D19] flex items-center justify-center gap-1.5 hover:underline cursor-pointer"
            >
              <FileText className="w-3.5 h-3.5" />
              <span>View / Download Invoice</span>
            </button>
          )}
        </div>
      </div>

      {/* Bottom Vegetable Illustration */}
      <div className="w-full max-w-xl mx-auto pointer-events-none select-none">
        <img
          src="/images/hero-basket.jpg"
          alt="Fresh Vegetables"
          className="w-full h-40 object-contain object-bottom mix-blend-multiply"
        />
      </div>
    </div>
  );
}
