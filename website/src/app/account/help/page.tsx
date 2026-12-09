"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { ChevronLeft, CreditCard, Info, PhoneCall } from "lucide-react";
import { AppShell } from "@/components/AppShell";

export default function HelpAndAboutPage() {
  const router = useRouter();

  return (
    <AppShell hideMobileSearch>
      <div className="max-w-2xl mx-auto space-y-5">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => router.back()}
            className="w-9 h-9 rounded-xl bg-white border border-[#E5EEDB] flex items-center justify-center"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <h1 className="text-xl font-extrabold text-[#222222]">Help, Payments &amp; About</h1>
        </div>

        <div className="bg-white rounded-2xl border border-[#E5EEDB] p-5 space-y-2">
          <div className="flex items-center gap-2 font-bold text-[#28630E]">
            <CreditCard className="w-5 h-5 text-[#478D19]" />
            <h2>Supported Payment Methods</h2>
          </div>
          <p className="text-xs text-gray-600 leading-relaxed">
            We support UPI (Google Pay, PhonePe, Paytm), Credit &amp; Debit Cards, and Net Banking
            via Razorpay. Approved B2B Restaurants, Hotels &amp; Caterers also get Pay Later / Cash
            on Delivery privileges when enabled by Admin.
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-[#E5EEDB] p-5 space-y-2">
          <div className="flex items-center gap-2 font-bold text-[#28630E]">
            <PhoneCall className="w-5 h-5 text-[#478D19]" />
            <h2>Help &amp; Support</h2>
          </div>
          <p className="text-xs text-gray-600">
            Order Cut-off for Next-Day Delivery: 9:00 PM daily.
          </p>
          <p className="text-xs text-gray-600">
            Customer &amp; B2B Support: support@theveggies.in · +91 99999 99999
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-[#E5EEDB] p-5 space-y-2">
          <div className="flex items-center gap-2 font-bold text-[#28630E]">
            <Info className="w-5 h-5 text-[#478D19]" />
            <h2>About THE VEGGIES</h2>
          </div>
          <p className="text-xs text-gray-600 leading-relaxed">
            THE VEGGIES delivers farm-fresh, hygienic, quality-assured vegetables directly from
            local farms to homes (B2C) and restaurants, hotels, and caterers (B2B).
          </p>
        </div>
      </div>
    </AppShell>
  );
}
