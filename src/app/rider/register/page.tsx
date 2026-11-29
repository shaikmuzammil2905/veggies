"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Bike, CheckCircle2 } from "lucide-react";
import { useApp } from "@/components/AppProvider";

export default function RiderRegisterPage() {
  const { refreshSession, showToast } = useApp();
  const router = useRouter();

  const [form, setForm] = useState({
    fullName: "",
    mobile: "",
    email: "",
    password: "",
    vehicleType: "BIKE",
    vehicleNumber: "",
    vehicleModel: "",
    aadhaarNumber: "",
    licenseNumber: "",
    bankAccountName: "",
    bankAccountNo: "",
    ifscCode: "",
    upiId: "",
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const handleChange = (key: string, value: string) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const res = await fetch("/api/rider/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to submit rider application");
      }
      await refreshSession();
      showToast("Application submitted! Awaiting Admin approval.");
      router.push("/rider/dashboard");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Registration failed");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F2FAF1] py-8 px-4">
      <div className="max-w-2xl mx-auto bg-white rounded-3xl shadow-lg border border-[#D4EED3] overflow-hidden">
        <div className="bg-gradient-to-r from-[#075B20] to-[#129E42] p-6 text-white flex items-center justify-between">
          <div>
            <Link
              href="/rider/login"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-100 hover:text-white mb-2"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Back to Rider Login
            </Link>
            <h1 className="text-2xl font-extrabold flex items-center gap-2">
              <Bike className="w-6 h-6" />
              Rider Onboarding
            </h1>
            <p className="text-xs text-emerald-100 mt-1">
              Join The Veggies delivery fleet for morning & express vegetable deliveries
            </p>
          </div>
          <img
            src="/images/logo.png"
            alt="The Veggies"
            className="w-12 h-12 rounded-full bg-white p-1 object-contain shrink-0"
          />
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {error && (
            <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm font-medium">
              {error}
            </div>
          )}

          <div className="space-y-3">
            <h2 className="text-sm font-extrabold text-[#075B20] uppercase tracking-wider">
              1. Personal Details
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Full Name *</label>
                <input
                  required
                  value={form.fullName}
                  onChange={(e) => handleChange("fullName", e.target.value)}
                  placeholder="Vikram Singh"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-sm focus:border-[#087C2C] outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Mobile Number *</label>
                <input
                  required
                  value={form.mobile}
                  onChange={(e) => handleChange("mobile", e.target.value)}
                  placeholder="9876543210"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-sm focus:border-[#087C2C] outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Email (Optional)</label>
                <input
                  type="email"
                  value={form.email}
                  onChange={(e) => handleChange("email", e.target.value)}
                  placeholder="rider@example.com"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-sm focus:border-[#087C2C] outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Password *</label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={form.password}
                  onChange={(e) => handleChange("password", e.target.value)}
                  placeholder="Min 6 characters"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-sm focus:border-[#087C2C] outline-none"
                />
              </div>
            </div>
          </div>

          <div className="space-y-3">
            <h2 className="text-sm font-extrabold text-[#075B20] uppercase tracking-wider">
              2. Vehicle & KYC Documents
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Vehicle Type *</label>
                <select
                  value={form.vehicleType}
                  onChange={(e) => handleChange("vehicleType", e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-sm focus:border-[#087C2C] outline-none bg-white"
                >
                  <option value="BIKE">Motorbike</option>
                  <option value="SCOOTER">Scooter / EV</option>
                  <option value="MINI_TRUCK">Mini Truck / Van (B2B)</option>
                  <option value="CYCLE">Electric Cycle</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Vehicle Number *</label>
                <input
                  required
                  value={form.vehicleNumber}
                  onChange={(e) => handleChange("vehicleNumber", e.target.value.toUpperCase())}
                  placeholder="TS09AB1234"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-sm focus:border-[#087C2C] outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Vehicle Model</label>
                <input
                  value={form.vehicleModel}
                  onChange={(e) => handleChange("vehicleModel", e.target.value)}
                  placeholder="Honda Activa / Tata Ace"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-sm focus:border-[#087C2C] outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Driving License No.</label>
                <input
                  value={form.licenseNumber}
                  onChange={(e) => handleChange("licenseNumber", e.target.value)}
                  placeholder="TS092020123456"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-sm focus:border-[#087C2C] outline-none"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-gray-700 mb-1">Aadhaar / ID Number</label>
                <input
                  value={form.aadhaarNumber}
                  onChange={(e) => handleChange("aadhaarNumber", e.target.value)}
                  placeholder="XXXX-XXXX-XXXX"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-sm focus:border-[#087C2C] outline-none"
                />
              </div>
            </div>
          </div>

          <div className="space-y-3">
            <h2 className="text-sm font-extrabold text-[#075B20] uppercase tracking-wider">
              3. Payout & Bank Details
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Account Holder Name</label>
                <input
                  value={form.bankAccountName}
                  onChange={(e) => handleChange("bankAccountName", e.target.value)}
                  placeholder="Name on Bank Account"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-sm focus:border-[#087C2C] outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Bank Account No.</label>
                <input
                  value={form.bankAccountNo}
                  onChange={(e) => handleChange("bankAccountNo", e.target.value)}
                  placeholder="123456789012"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-sm focus:border-[#087C2C] outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">IFSC Code</label>
                <input
                  value={form.ifscCode}
                  onChange={(e) => handleChange("ifscCode", e.target.value.toUpperCase())}
                  placeholder="SBIN0001234"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-sm focus:border-[#087C2C] outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">UPI ID</label>
                <input
                  value={form.upiId}
                  onChange={(e) => handleChange("upiId", e.target.value)}
                  placeholder="rider@upi"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-sm focus:border-[#087C2C] outline-none"
                />
              </div>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3.5 rounded-xl bg-[#087C2C] hover:bg-[#075B20] text-white font-bold text-sm flex items-center justify-center gap-2 shadow-md transition disabled:opacity-60"
          >
            <CheckCircle2 className="w-4 h-4" />
            {submitting ? "Submitting Application..." : "Submit Rider Onboarding"}
          </button>
        </form>
      </div>
    </div>
  );
}
