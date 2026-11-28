"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowRight, Check } from "lucide-react";
import { InvoiceOrderData } from "@/lib/invoice-pdf";
import "./OrderSuccess.css";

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
    <div className="success-page">
      <div className="success-content">
        {/* Success Icon with celebratory rays matching image copy 36.png */}
        <div className="success-icon-wrap">
          <span className="absolute -top-1 left-5 w-1.5 h-5 rounded-full bg-[#7BC12B] -rotate-25" />
          <span className="absolute -top-2 right-5 w-1.5 h-5 rounded-full bg-[#F5A623] rotate-25" />
          <span className="absolute top-8 -left-2 w-5 h-1.5 rounded-full bg-[#478D19] -rotate-12" />
          <span className="absolute top-8 -right-2 w-5 h-1.5 rounded-full bg-[#F5A623] rotate-12" />
          <span className="absolute bottom-2 left-3 w-1.5 h-4 rounded-full bg-[#7BC12B] rotate-45" />
          <span className="absolute bottom-2 right-3 w-1.5 h-4 rounded-full bg-[#F5A623] -rotate-45" />
          <div className="success-icon">
            <Check className="w-12 h-12 text-white stroke-[3.5]" />
          </div>
        </div>

        {/* Heading */}
        <h1 className="success-heading">
          Order Placed
          <br />
          Successfully!
        </h1>

        {/* Order ID Pill */}
        <div className="order-id-pill">
          Order ID: #{order?.orderNumber || params.id}
        </div>

        {/* Description */}
        <p className="success-message">
          Your order has been placed and will be confirmed.
        </p>

        <h2 className="order-date">{order?.deliveryDate || "Next-Day Delivery"}.</h2>

        <div className="leaf-divider">
          <span /> 🌿 <span />
        </div>

        {/* Buttons */}
        <Link href={`/track/${params.id}`} className="track-btn">
          <span>Track Order</span>
          <ArrowRight className="w-5 h-5" />
        </Link>

        <Link href="/home" className="shopping-btn">
          Continue Shopping
        </Link>
      </div>

      {/* Bottom Vegetable Image (image copy 35.png) */}
      <div className="vegetable-section">
        <img
          src="/images/vegetable-basket.png"
          alt="Fresh mixed vegetables"
        />
      </div>
    </div>
  );
}
