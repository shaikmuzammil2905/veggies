"use client";

import React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BadgeCheck, Bike, CreditCard, LogOut, Phone, Shield, User } from "lucide-react";
import RiderShell from "@/components/RiderShell";
import { useApp } from "@/components/AppProvider";

export default function RiderProfilePage() {
  const { user, logout } = useApp();
  const router = useRouter();
  const rp = user?.riderProfile;

  return (
    <RiderShell title="Rider Profile">
      <div className="max-w-3xl mx-auto px-3.5 sm:px-6 py-4 space-y-4">
        <div className="bg-white rounded-3xl p-5 border border-[#DCEFD9] shadow-sm flex items-center gap-4">
          <div className="w-16 h-16 rounded-2xl bg-[#EAF7E9] text-[#087C2C] flex items-center justify-center font-extrabold text-2xl shrink-0">
            {user?.name?.charAt(0) || "R"}
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-xl font-extrabold text-[#0F2418] truncate">{user?.name}</h1>
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#E6F6E8] text-[#087C2C] text-xs font-bold">
                <BadgeCheck className="w-3.5 h-3.5" />
                {rp?.approvalStatus || "APPROVED"}
              </span>
            </div>
            <div className="text-xs text-gray-600 mt-1 flex items-center gap-3 flex-wrap">
              <span className="flex items-center gap-1">
                <User className="w-3.5 h-3.5 text-[#087C2C]" />
                {rp?.riderCode}
              </span>
              <span className="flex items-center gap-1">
                <Phone className="w-3.5 h-3.5 text-[#087C2C]" />
                {user?.mobile}
              </span>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-3xl p-5 border border-[#DCEFD9] shadow-sm space-y-3">
          <h2 className="font-extrabold text-sm text-[#075B20] uppercase tracking-wider flex items-center gap-1.5">
            <Bike className="w-4 h-4" />
            Vehicle & KYC Details
          </h2>
          <div className="grid grid-cols-2 gap-3 text-xs">
            <div className="p-3 rounded-xl bg-[#F6FBF5]">
              <div className="text-gray-500">Vehicle Type</div>
              <div className="font-bold text-[#0F2418] mt-0.5">{rp?.vehicleType || "–"}</div>
            </div>
            <div className="p-3 rounded-xl bg-[#F6FBF5]">
              <div className="text-gray-500">Registration No.</div>
              <div className="font-bold text-[#0F2418] mt-0.5">{rp?.vehicleNumber || "–"}</div>
            </div>
            <div className="p-3 rounded-xl bg-[#F6FBF5]">
              <div className="text-gray-500">Vehicle Model</div>
              <div className="font-bold text-[#0F2418] mt-0.5">{rp?.vehicleModel || "–"}</div>
            </div>
            <div className="p-3 rounded-xl bg-[#F6FBF5]">
              <div className="text-gray-500">License Number</div>
              <div className="font-bold text-[#0F2418] mt-0.5">{rp?.licenseNumber || "Verified"}</div>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-3xl p-5 border border-[#DCEFD9] shadow-sm space-y-3">
          <h2 className="font-extrabold text-sm text-[#075B20] uppercase tracking-wider flex items-center gap-1.5">
            <CreditCard className="w-4 h-4" />
            Payout Account
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div className="p-3 rounded-xl bg-[#F6FBF5]">
              <div className="text-gray-500">UPI ID</div>
              <div className="font-bold text-[#0F2418] mt-0.5">{rp?.upiId || "Not set"}</div>
            </div>
            <div className="p-3 rounded-xl bg-[#F6FBF5]">
              <div className="text-gray-500">Bank Account</div>
              <div className="font-bold text-[#0F2418] mt-0.5">
                {rp?.bankAccountNo || "Not set"} {rp?.ifscCode ? `(${rp.ifscCode})` : ""}
              </div>
            </div>
          </div>
          <Link
            href="/rider/earnings"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[#087C2C] hover:underline"
          >
            <Shield className="w-3.5 h-3.5" />
            View Earnings & Settlement History →
          </Link>
        </div>

        <button
          onClick={async () => {
            await logout();
            router.push("/rider/login");
          }}
          className="w-full py-3.5 rounded-2xl bg-red-50 border border-red-200 text-red-700 font-bold text-sm flex items-center justify-center gap-2 hover:bg-red-100 transition"
        >
          <LogOut className="w-4 h-4" />
          Sign Out from Rider Panel
        </button>
      </div>
    </RiderShell>
  );
}
