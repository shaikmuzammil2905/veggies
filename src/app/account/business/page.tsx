"use client";

import React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Building2, ChevronLeft } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { useApp } from "@/components/AppProvider";

export default function BusinessDetailsPage() {
  const router = useRouter();
  const { user } = useApp();

  return (
    <AppShell hideMobileSearch>
      <div className="max-w-xl mx-auto space-y-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => router.back()}
            className="w-9 h-9 rounded-xl bg-white border border-[#E5EEDB] flex items-center justify-center"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <h1 className="text-xl font-extrabold text-[#222222]">Business Details (B2B)</h1>
        </div>

        {user?.accountType !== "B2B" ? (
          <div className="bg-white rounded-3xl border border-[#E5EEDB] p-6 text-center space-y-3">
            <Building2 className="w-12 h-12 text-[#E78A2D] mx-auto" />
            <h2 className="font-bold text-base text-[#222222]">
              You are currently on an Individual (B2C) account
            </h2>
            <p className="text-xs text-gray-600">
              Restaurants, hotels, and caterers can register a B2B account for wholesale pricing
              and bulk tiers.
            </p>
            <Link
              href="/register?type=B2B"
              className="inline-block px-5 py-2.5 rounded-xl bg-[#478D19] text-white text-xs font-bold"
            >
              Register B2B Account
            </Link>
          </div>
        ) : (
          <div className="bg-white rounded-3xl border border-[#E5EEDB] p-6 space-y-3 text-sm">
            <div className="flex items-center justify-between pb-3 border-b border-[#E5EEDB]">
              <span className="font-bold text-[#222222]">Approval Status</span>
              <span
                className={`px-3 py-1 rounded-full text-xs font-bold ${
                  user.businessStatus === "APPROVED"
                    ? "bg-green-100 text-green-800"
                    : user.businessStatus === "REJECTED"
                    ? "bg-red-100 text-red-700"
                    : "bg-amber-100 text-amber-800"
                }`}
              >
                {user.businessStatus}
              </span>
            </div>
            <p>
              <strong>Business Name:</strong> {user.businessProfile?.businessName}
            </p>
            <p>
              <strong>Business Type:</strong> {user.businessProfile?.businessType}
            </p>
            <p>
              <strong>Contact Person:</strong> {user.businessProfile?.contactPerson}
            </p>
            <p>
              <strong>GST Number:</strong> {user.businessProfile?.gstNumber || "Not Provided"}
            </p>
            <p>
              <strong>Business Address:</strong> {user.businessProfile?.businessAddress}
            </p>
            <p>
              <strong>Pay Later / COD Privilege:</strong>{" "}
              {user.businessProfile?.allowPayLater ? "Enabled" : "Not Enabled"}
            </p>
          </div>
        )}
      </div>
    </AppShell>
  );
}
