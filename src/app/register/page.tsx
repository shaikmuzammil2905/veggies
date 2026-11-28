"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { CheckCircle2, Eye, EyeOff, Store, User } from "lucide-react";
import { useApp } from "@/components/AppProvider";

function RegisterFormContent() {
  const router = useRouter();
  const params = useSearchParams();
  const { refreshSession, refreshCart, showToast } = useApp();

  const initialType = params.get("type") === "B2B" ? "B2B" : "B2C";
  const [step, setStep] = useState<1 | 2>(params.get("type") ? 2 : 1);
  const [accountType, setAccountType] = useState<"B2C" | "B2B">(initialType);
  const [regMethod, setRegMethod] = useState<"MOBILE" | "EMAIL">("MOBILE");
  const [showPassword, setShowPassword] = useState(false);
  const [acceptedTerms, setAcceptedTerms] = useState(true);

  const [form, setForm] = useState({
    fullName: "",
    mobile: params.get("mobile") || "",
    email: "",
    password: "",
    confirmPassword: "",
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
  const [successMsg, setSuccessMsg] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!/^[6-9]\d{9}$/.test(form.mobile.trim())) {
      setError("Please enter a valid 10-digit Indian mobile number.");
      return;
    }
    if (regMethod === "EMAIL" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      setError("Please enter a valid email address.");
      return;
    }
    if (form.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      setError("Please enter a valid email address.");
      return;
    }
    if (form.password.length < 6) {
      setError("Password must be at least 6 characters long.");
      return;
    }
    if (form.password !== form.confirmPassword) {
      setError("Passwords do not match. Please re-enter carefully.");
      return;
    }
    if (!acceptedTerms) {
      setError("Please accept the Terms & Privacy Policy to continue.");
      return;
    }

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
          password: form.password,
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
        setError(data.error || "Registration failed. Please check your details.");
      } else {
        await refreshSession();
        await refreshCart();
        const msg =
          accountType === "B2B"
            ? "Business account created! Welcome to THE VEGGIES."
            : "Account created successfully! Welcome to THE VEGGIES.";
        setSuccessMsg(msg);
        showToast(msg);
        setTimeout(() => router.push("/home"), 700);
      }
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col justify-between items-center px-5 py-8">
      <div className="w-full max-w-md mx-auto flex flex-col items-center animate-fade-up bg-white/90 backdrop-blur-sm rounded-3xl p-6 shadow-sm border border-[#E5EEDB]">
        <Link href="/home" className="flex flex-col items-center">
          <img src="/images/logo.png" alt="THE VEGGIES" className="w-28 h-28 object-contain" />
          <span className="mt-1 font-black text-2xl tracking-tight">
            <span className="text-[#3D8B16]">THE </span>
            <span className="text-[#E78A2D]">VE</span>
            <span className="text-[#3D8B16]">G</span>
            <span className="text-[#793D82]">G</span>
            <span className="text-[#E78A2D]">I</span>
            <span className="text-[#793D82]">E</span>
            <span className="text-[#E78A2D]">S</span>
          </span>
        </Link>

        <h1 className="mt-4 text-2xl sm:text-3xl font-extrabold text-[#1B2418]">Create Account</h1>
        <p className="text-sm sm:text-base text-gray-600 mt-1">
          {step === 1
            ? "Choose your account type"
            : accountType === "B2B"
            ? "Business (B2B) Registration"
            : "Individual (B2C) Registration"}
        </p>

        {step === 1 ? (
          <div className="mt-6 w-full space-y-4">
            {/* Individual (B2C) matching image copy 3.png */}
            <button
              type="button"
              onClick={() => setAccountType("B2C")}
              className={`w-full text-left p-5 rounded-3xl border-2 flex items-center justify-between gap-4 transition relative cursor-pointer ${
                accountType === "B2C"
                  ? "border-[#478D19] bg-[#EDF9D8] shadow-sm"
                  : "border-gray-200 bg-white hover:border-[#478D19]/50"
              }`}
            >
              <div className="flex items-center gap-4">
                <User className="w-9 h-9 text-[#28630E] shrink-0 stroke-[1.8]" />
                <div>
                  <h3 className="font-bold text-lg text-[#1B2418]">Individual (B2C)</h3>
                  <p className="text-sm text-gray-700 mt-0.5 leading-snug">
                    For households &amp; personal orders
                  </p>
                </div>
              </div>
              {accountType === "B2C" && (
                <span className="w-7 h-7 rounded-full bg-[#3D8B16] text-white flex items-center justify-center shrink-0">
                  <CheckCircle2 className="w-5 h-5" />
                </span>
              )}
            </button>

            {/* Business (B2B) matching image copy 3.png */}
            <button
              type="button"
              onClick={() => setAccountType("B2B")}
              className={`w-full text-left p-5 rounded-3xl border-2 flex items-center justify-between gap-4 transition relative cursor-pointer ${
                accountType === "B2B"
                  ? "border-[#478D19] bg-[#EDF9D8] shadow-sm"
                  : "border-gray-200 bg-white hover:border-[#478D19]/50"
              }`}
            >
              <div className="flex items-center gap-4">
                <Store className="w-9 h-9 text-[#1B2418] shrink-0 stroke-[1.8]" />
                <div>
                  <h3 className="font-bold text-lg text-[#1B2418]">Business (B2B)</h3>
                  <p className="text-sm text-gray-700 mt-0.5 leading-snug">
                    For Restaurants, Hotels &amp; Caterers (Bulk ordering with special prices)
                  </p>
                </div>
              </div>
              {accountType === "B2B" && (
                <span className="w-7 h-7 rounded-full bg-[#3D8B16] text-white flex items-center justify-center shrink-0">
                  <CheckCircle2 className="w-5 h-5" />
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setStep(2)}
              className="mt-5 w-full py-4 rounded-full bg-gradient-to-r from-[#4B9B18] to-[#2E730D] hover:brightness-105 text-white font-bold text-base shadow-md transition cursor-pointer"
            >
              Continue
            </button>

            <p className="text-center text-sm text-gray-600 pt-2">
              Already have an account?{" "}
              <Link href="/login" className="font-bold text-[#3D8B16] underline">
                Login
              </Link>
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-4 w-full space-y-3.5">
            {/* Mobile | Email Registration Toggle */}
            <div className="w-full bg-[#F2F4F0] p-1 rounded-full grid grid-cols-2">
              <button
                type="button"
                onClick={() => setRegMethod("MOBILE")}
                className={`py-2 rounded-full text-xs font-bold transition cursor-pointer ${
                  regMethod === "MOBILE" ? "bg-[#3D8B16] text-white shadow-xs" : "text-[#222222]"
                }`}
              >
                Mobile Signup
              </button>
              <button
                type="button"
                onClick={() => setRegMethod("EMAIL")}
                className={`py-2 rounded-full text-xs font-bold transition cursor-pointer ${
                  regMethod === "EMAIL" ? "bg-[#3D8B16] text-white shadow-xs" : "text-[#222222]"
                }`}
              >
                Email Signup
              </button>
            </div>

            {error && (
              <div className="px-4 py-2.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-medium">
                {error}
              </div>
            )}
            {successMsg && (
              <div className="px-4 py-2.5 rounded-xl bg-green-50 border border-green-200 text-green-800 text-xs font-medium">
                {successMsg}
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
                      className="mt-1 w-full px-3.5 py-2.5 rounded-xl border border-[#DCE8CF] bg-white text-sm"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-gray-600">Business Type *</label>
                    <select
                      value={form.businessType}
                      onChange={(e) => setForm({ ...form, businessType: e.target.value })}
                      className="mt-1 w-full px-3.5 py-2.5 rounded-xl border border-[#DCE8CF] bg-white text-sm"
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
                      className="mt-1 w-full px-3.5 py-2.5 rounded-xl border border-[#DCE8CF] bg-white text-sm"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-gray-600">
                      GST Number (Optional)
                    </label>
                    <input
                      value={form.gstNumber}
                      onChange={(e) => setForm({ ...form, gstNumber: e.target.value })}
                      placeholder="36AABCS1429B1Z5"
                      className="mt-1 w-full px-3.5 py-2.5 rounded-xl border border-[#DCE8CF] bg-white text-sm uppercase"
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
                    className="mt-1 w-full px-3.5 py-2.5 rounded-xl border border-[#DCE8CF] bg-white text-sm"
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
                  className="mt-1 w-full px-3.5 py-2.5 rounded-xl border border-[#DCE8CF] bg-white text-sm"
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
                  className="mt-1 w-full px-3.5 py-2.5 rounded-xl border border-[#DCE8CF] bg-white text-sm"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-gray-600">
                  Email {regMethod === "EMAIL" ? "*" : "(Optional)"}
                </label>
                <input
                  type="email"
                  required={regMethod === "EMAIL"}
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  placeholder="you@example.com"
                  className="mt-1 w-full px-3.5 py-2.5 rounded-xl border border-[#DCE8CF] bg-white text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-semibold text-gray-600">Password *</label>
                <div className="mt-1 flex items-center border border-[#DCE8CF] rounded-xl bg-white px-3">
                  <input
                    required
                    type={showPassword ? "text" : "password"}
                    minLength={6}
                    value={form.password}
                    onChange={(e) => setForm({ ...form, password: e.target.value })}
                    placeholder="Min 6 chars"
                    className="w-full py-2.5 bg-transparent text-sm focus:outline-none"
                  />
                  <button
                    type="button"
                    aria-label="Toggle password visibility"
                    onClick={() => setShowPassword((s) => !s)}
                    className="text-gray-500 p-1 cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
              <div>
                <label className="text-xs font-semibold text-gray-600">Confirm Password *</label>
                <input
                  required
                  type={showPassword ? "text" : "password"}
                  minLength={6}
                  value={form.confirmPassword}
                  onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
                  placeholder="Re-enter password"
                  className="mt-1 w-full px-3.5 py-2.5 rounded-xl border border-[#DCE8CF] bg-white text-sm"
                />
              </div>
            </div>

            <div className="pt-2 border-t border-[#E5EEDB]">
              <p className="text-xs font-bold text-[#28630E] mb-2">Delivery Address</p>
              <div className="grid grid-cols-2 gap-2.5">
                <input
                  required
                  value={form.houseNo}
                  onChange={(e) => setForm({ ...form, houseNo: e.target.value })}
                  placeholder="House / Flat No *"
                  className="px-3 py-2 rounded-xl border border-[#DCE8CF] bg-white text-sm"
                />
                <input
                  required
                  value={form.street}
                  onChange={(e) => setForm({ ...form, street: e.target.value })}
                  placeholder="Street / Building *"
                  className="px-3 py-2 rounded-xl border border-[#DCE8CF] bg-white text-sm"
                />
                <input
                  required
                  value={form.area}
                  onChange={(e) => setForm({ ...form, area: e.target.value })}
                  placeholder="Area (e.g. Miyapur) *"
                  className="px-3 py-2 rounded-xl border border-[#DCE8CF] bg-white text-sm"
                />
                <input
                  required
                  value={form.pincode}
                  onChange={(e) => setForm({ ...form, pincode: e.target.value })}
                  placeholder="PIN Code *"
                  className="px-3 py-2 rounded-xl border border-[#DCE8CF] bg-white text-sm"
                />
              </div>
            </div>

            <label className="flex items-center gap-2 text-xs text-gray-600 cursor-pointer pt-1">
              <input
                type="checkbox"
                checked={acceptedTerms}
                onChange={(e) => setAcceptedTerms(e.target.checked)}
                className="accent-[#478D19] w-4 h-4"
              />
              <span>I agree to THE VEGGIES Terms of Service &amp; Privacy Policy.</span>
            </label>

            <div className="flex gap-3 pt-2">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="px-5 py-3 rounded-full border border-gray-300 text-sm font-semibold text-gray-700 cursor-pointer"
              >
                Back
              </button>
              <button
                type="submit"
                disabled={loading}
                className="flex-1 py-3 rounded-full bg-gradient-to-r from-[#4B9B18] to-[#2E730D] text-white font-bold text-sm shadow-md transition disabled:opacity-60 cursor-pointer"
              >
                {loading ? "Please wait..." : "Create Account"}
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
