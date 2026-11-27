"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Building2, CheckCircle2, User } from "lucide-react";
import { useApp } from "@/components/AppProvider";

function RegisterFormContent() {
  const router = useRouter();
  const params = useSearchParams();
  const { refreshSession, refreshCart, showToast } = useApp();

  const initialType = params.get("type") === "B2B" ? "B2B" : "B2C";
  const [step, setStep] = useState<1 | 2>(params.get("type") ? 2 : 1);
  const [accountType, setAccountType] = useState<"B2C" | "B2B">(initialType);

  const [form, setForm] = useState({
    fullName: "",
    mobile: params.get("mobile") || "",
    email: "",
    password: "",
    businessName: "",
    businessType: "Restaurant",
    contactPerson: "",
    gstNumber: "",
    businessAddress: "",
    houseNo: "",
    street: "",
    area: "",
    city: "Hyderabad",
    state: "Telangana",
    pincode: "500049",
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          accountType,
          fullName: form.fullName || form.contactPerson || form.businessName,
          mobile: form.mobile,
          email: form.email || undefined,
          password: form.password || undefined,
          businessName: form.businessName,
          businessType: form.businessType,
          contactPerson: form.contactPerson,
          gstNumber: form.gstNumber,
          businessAddress: form.businessAddress,
          address: {
            houseNo: form.houseNo,
            street: form.street,
            area: form.area,
            city: form.city,
            state: form.state,
            pincode: form.pincode,
          },
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Registration failed");
      } else {
        await refreshSession();
        await refreshCart();
        showToast(
          accountType === "B2B"
            ? "Business account created! Pending admin approval for B2B rates."
            : "Account created! Welcome to THE VEGGIES."
        );
        router.push("/home");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-white flex flex-col justify-between items-center px-5 py-8">
      <div className="w-full max-w-lg mx-auto flex flex-col items-center">
        <Link href="/home" className="flex flex-col items-center">
          <img src="/images/logo.png" alt="THE VEGGIES" className="w-20 h-20 object-contain" />
          <span className="mt-1 font-black text-lg text-[#478D19]">
            THE <span className="text-[#E78A2D]">VEGGIES</span>
          </span>
        </Link>

        <h1 className="mt-4 text-2xl font-extrabold text-[#222222]">Create Account</h1>
        <p className="text-sm text-gray-500 mt-1">
          {step === 1
            ? "Choose your account type"
            : accountType === "B2B"
            ? "Business (B2B) Registration"
            : "Individual (B2C) Registration"}
        </p>

        {step === 1 ? (
          <div className="mt-6 w-full space-y-4">
            {/* Individual (B2C) */}
            <button
              type="button"
              onClick={() => setAccountType("B2C")}
              className={`w-full text-left p-4 rounded-2xl border-2 flex items-center justify-between gap-4 transition ${
                accountType === "B2C"
                  ? "border-[#478D19] bg-[#EFF8E5]/70 shadow-sm"
                  : "border-gray-200 bg-white hover:border-[#478D19]/50"
              }`}
            >
              <div className="flex items-center gap-3.5">
                <div className="w-12 h-12 rounded-xl bg-white border border-[#DCE8CF] flex items-center justify-center shrink-0">
                  <User className="w-6 h-6 text-[#478D19]" />
                </div>
                <div>
                  <h3 className="font-bold text-base text-[#222222]">Individual (B2C)</h3>
                  <p className="text-xs text-gray-600 mt-0.5">
                    For households &amp; personal orders
                  </p>
                </div>
              </div>
              {accountType === "B2C" && (
                <CheckCircle2 className="w-6 h-6 text-[#478D19] shrink-0" />
              )}
            </button>

            {/* Business (B2B) */}
            <button
              type="button"
              onClick={() => setAccountType("B2B")}
              className={`w-full text-left p-4 rounded-2xl border-2 flex items-center justify-between gap-4 transition ${
                accountType === "B2B"
                  ? "border-[#478D19] bg-[#EFF8E5]/70 shadow-sm"
                  : "border-gray-200 bg-white hover:border-[#478D19]/50"
              }`}
            >
              <div className="flex items-center gap-3.5">
                <div className="w-12 h-12 rounded-xl bg-white border border-[#DCE8CF] flex items-center justify-center shrink-0">
                  <Building2 className="w-6 h-6 text-[#28630E]" />
                </div>
                <div>
                  <h3 className="font-bold text-base text-[#222222]">Business (B2B)</h3>
                  <p className="text-xs text-gray-600 mt-0.5">
                    For Restaurants, Hotels &amp; Caterers (Bulk ordering with special prices)
                  </p>
                </div>
              </div>
              {accountType === "B2B" && (
                <CheckCircle2 className="w-6 h-6 text-[#478D19] shrink-0" />
              )}
            </button>

            <button
              type="button"
              onClick={() => setStep(2)}
              className="mt-4 w-full py-3.5 rounded-2xl bg-[#478D19] hover:bg-[#28630E] text-white font-bold text-sm shadow-md transition"
            >
              Continue
            </button>

            <p className="text-center text-sm text-gray-600 pt-2">
              Already have an account?{" "}
              <Link href="/login" className="font-bold text-[#478D19] hover:underline">
                Login
              </Link>
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-5 w-full space-y-3.5">
            {error && (
              <div className="px-4 py-2.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-medium">
                {error}
              </div>
            )}

            {accountType === "B2B" ? (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-semibold text-gray-600">Business Name *</label>
                    <input
                      required
                      value={form.businessName}
                      onChange={(e) => setForm({ ...form, businessName: e.target.value })}
                      placeholder="Spice Garden Restaurant"
                      className="mt-1 w-full px-3.5 py-2.5 rounded-xl border border-[#DCE8CF] bg-[#FAFCF7] text-sm"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-gray-600">Business Type *</label>
                    <select
                      value={form.businessType}
                      onChange={(e) => setForm({ ...form, businessType: e.target.value })}
                      className="mt-1 w-full px-3.5 py-2.5 rounded-xl border border-[#DCE8CF] bg-[#FAFCF7] text-sm"
                    >
                      <option value="Restaurant">Restaurant</option>
                      <option value="Hotel">Hotel</option>
                      <option value="Caterer">Caterer</option>
                      <option value="Supermarket">Supermarket / Retail</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-semibold text-gray-600">Contact Person *</label>
                    <input
                      required
                      value={form.contactPerson}
                      onChange={(e) => setForm({ ...form, contactPerson: e.target.value })}
                      placeholder="Full name"
                      className="mt-1 w-full px-3.5 py-2.5 rounded-xl border border-[#DCE8CF] bg-[#FAFCF7] text-sm"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-gray-600">GST Number (Optional)</label>
                    <input
                      value={form.gstNumber}
                      onChange={(e) => setForm({ ...form, gstNumber: e.target.value })}
                      placeholder="36AABCS1429B1Z5"
                      className="mt-1 w-full px-3.5 py-2.5 rounded-xl border border-[#DCE8CF] bg-[#FAFCF7] text-sm uppercase"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-xs font-semibold text-gray-600">Business Address *</label>
                  <input
                    required
                    value={form.businessAddress}
                    onChange={(e) => setForm({ ...form, businessAddress: e.target.value })}
                    placeholder="Plot / Building, Road, City"
                    className="mt-1 w-full px-3.5 py-2.5 rounded-xl border border-[#DCE8CF] bg-[#FAFCF7] text-sm"
                  />
                </div>
              </>
            ) : (
              <div>
                <label className="text-xs font-semibold text-gray-600">Full Name *</label>
                <input
                  required
                  value={form.fullName}
                  onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                  placeholder="Ravi Kumar"
                  className="mt-1 w-full px-3.5 py-2.5 rounded-xl border border-[#DCE8CF] bg-[#FAFCF7] text-sm"
                />
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-semibold text-gray-600">Mobile Number *</label>
                <input
                  required
                  type="tel"
                  maxLength={10}
                  value={form.mobile}
                  onChange={(e) => setForm({ ...form, mobile: e.target.value.replace(/\D/g, "") })}
                  placeholder="10-digit mobile"
                  className="mt-1 w-full px-3.5 py-2.5 rounded-xl border border-[#DCE8CF] bg-[#FAFCF7] text-sm"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-gray-600">Email</label>
                <input
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  placeholder="you@example.com"
                  className="mt-1 w-full px-3.5 py-2.5 rounded-xl border border-[#DCE8CF] bg-[#FAFCF7] text-sm"
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold text-gray-600">Password *</label>
              <input
                required
                type="password"
                minLength={6}
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                placeholder="Minimum 6 characters"
                className="mt-1 w-full px-3.5 py-2.5 rounded-xl border border-[#DCE8CF] bg-[#FAFCF7] text-sm"
              />
            </div>

            <div className="pt-2 border-t border-[#E5EEDB]">
              <p className="text-xs font-bold text-[#28630E] mb-2">Delivery Address</p>
              <div className="grid grid-cols-2 gap-2.5">
                <input
                  required
                  value={form.houseNo}
                  onChange={(e) => setForm({ ...form, houseNo: e.target.value })}
                  placeholder="House / Flat No *"
                  className="px-3 py-2 rounded-xl border border-[#DCE8CF] bg-[#FAFCF7] text-sm"
                />
                <input
                  required
                  value={form.street}
                  onChange={(e) => setForm({ ...form, street: e.target.value })}
                  placeholder="Street / Building *"
                  className="px-3 py-2 rounded-xl border border-[#DCE8CF] bg-[#FAFCF7] text-sm"
                />
                <input
                  required
                  value={form.area}
                  onChange={(e) => setForm({ ...form, area: e.target.value })}
                  placeholder="Area (e.g. Miyapur) *"
                  className="px-3 py-2 rounded-xl border border-[#DCE8CF] bg-[#FAFCF7] text-sm"
                />
                <input
                  required
                  value={form.pincode}
                  onChange={(e) => setForm({ ...form, pincode: e.target.value })}
                  placeholder="PIN Code *"
                  className="px-3 py-2 rounded-xl border border-[#DCE8CF] bg-[#FAFCF7] text-sm"
                />
              </div>
            </div>

            <div className="flex gap-3 pt-2">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="px-5 py-3 rounded-2xl border border-gray-300 text-sm font-semibold text-gray-700"
              >
                Back
              </button>
              <button
                type="submit"
                disabled={loading}
                className="flex-1 py-3 rounded-2xl bg-[#478D19] hover:bg-[#28630E] text-white font-bold text-sm shadow-md transition disabled:opacity-60"
              >
                {loading ? "Creating Account..." : "Create Account"}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

export default function RegisterPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-white" />}>
      <RegisterFormContent />
    </Suspense>
  );
}
