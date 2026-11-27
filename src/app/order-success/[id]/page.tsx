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
      .then((r) => r.json())
      .then((d) => setOrder(d.order || null))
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
        {/* Celebratory Checkmark */}
        <div className="relative animate-pop-in">
          <span className="absolute -top-3 -left-5 w-3 h-3 rounded-full bg-[#E78A2D]" />
          <span className="absolute -top-4 right-0 w-2.5 h-2.5 rounded-full bg-[#478D19]" />
          <span className="absolute bottom-1 -right-6 w-3 h-3 rounded-full bg-[#793D82]" />
          <div className="w-28 h-28 rounded-full bg-[#EFF8E5] flex items-center justify-center">
            <div className="w-20 h-20 rounded-full bg-[#478D19] flex items-center justify-center shadow-lg">
              <Check className="w-11 h-11 text-white stroke-[3]" />
            </div>
          </div>
        </div>

        <h1 className="mt-6 text-2xl md:text-3xl font-black text-[#222222] leading-tight">
          Order Placed Successfully!
        </h1>

        {order ? (
          <>
            <p className="mt-2.5 text-sm font-bold text-[#28630E]">
              Order ID: {order.orderNumber}
            </p>
            <p className="mt-2 text-sm text-gray-600 leading-relaxed">
              Your order has been placed and will be delivered on{" "}
              <strong className="text-[#222222]">{order.deliveryDate}</strong>.
            </p>
            <div className="mt-4 w-full rounded-2xl bg-[#FAFCF7] border border-[#E5EEDB] p-3.5 text-xs text-gray-600 space-y-1">
              <div className="flex justify-between">
                <span>Total Amount</span>
                <strong className="text-[#222222]">₹{order.totalAmount}</strong>
              </div>
              <div className="flex justify-between">
                <span>Payment</span>
                <strong className="text-[#478D19]">
                  {order.paymentMethod} · {order.paymentStatus}
                </strong>
              </div>
              <div className="flex justify-between">
                <span>Slot</span>
                <strong>{order.deliverySlotLabel}</strong>
              </div>
            </div>
          </>
        ) : (
          <p className="mt-2 text-sm text-gray-600">
            Order ID: {params.id} has been confirmed.
          </p>
        )}

        <div className="mt-6 w-full space-y-3">
          <Link
            href={`/track/${params.id}`}
            className="w-full py-3.5 rounded-2xl bg-[#478D19] hover:bg-[#28630E] text-white font-bold text-sm flex items-center justify-center gap-2 shadow-md transition"
          >
            <span>Track Order</span>
            <ArrowRight className="w-4 h-4" />
          </Link>

          {order && (
            <button
              type="button"
              onClick={() => downloadOrderInvoicePdf(order)}
              className="w-full py-3 rounded-2xl border border-[#478D19]/30 bg-[#EFF8E5]/60 text-[#28630E] font-bold text-sm flex items-center justify-center gap-2"
            >
              <FileText className="w-4 h-4" />
              <span>View / Download Invoice</span>
            </button>
          )}

          <Link
            href="/home"
            className="block w-full py-3 rounded-2xl border border-gray-200 text-[#222222] font-bold text-sm hover:bg-gray-50"
          >
            Continue Shopping
          </Link>
        </div>
      </div>

      {/* Bottom Vegetable Illustration */}
      <div className="w-full max-w-xl mx-auto pointer-events-none select-none">
        <img
          src="/images/veg-basket.svg"
          alt="Fresh Vegetables"
          className="w-full h-32 object-cover"
        />
      </div>
    </div>
  );
}
