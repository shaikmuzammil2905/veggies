"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Bike, Eye, EyeOff, Lock, Phone } from "lucide-react";
import { useApp } from "@/components/AppProvider";

export default function RiderLoginPage() {
  const { user, refreshSession, showToast } = useApp();
  const router = useRouter();

  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (user?.role === "RIDER") {
      router.replace("/rider/dashboard");
    }
  }, [user, router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifier: identifier.trim(), password }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Invalid credentials");
      }
      if (data.user?.role !== "RIDER") {
        throw new Error("This account is not registered as a Rider.");
      }
      await refreshSession();
      showToast("Welcome back, Rider!");
      router.push("/rider/dashboard");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Login failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#EAF7E9] via-[#F5FBF4] to-white flex flex-col justify-center p-4 sm:p-6">
      <div className="max-w-md w-full mx-auto bg-white rounded-3xl shadow-xl border border-[#D4EED3] overflow-hidden">
        <div className="bg-gradient-to-r from-[#075B20] to-[#129E42] p-6 text-white text-center relative">
          <div className="w-16 h-16 mx-auto rounded-full bg-white p-1.5 shadow-lg mb-3 flex items-center justify-center">
            <img
              src="/images/logo.png"
              alt="The Veggies"
              className="w-full h-full object-contain rounded-full"
            />
          </div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 text-xs font-semibold mb-2">
            <Bike className="w-3.5 h-3.5" />
            Delivery Partner Portal
          </div>
          <h1 className="text-2xl font-extrabold tracking-tight">Rider Login</h1>
          <p className="text-emerald-100 text-xs mt-1">
            Sign in to view assigned deliveries & earnings
          </p>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-medium">
              {error}
            </div>
          )}

          <div>
            <label className="block text-xs font-bold text-gray-700 mb-1.5">
              Mobile Number or Email
            </label>
            <div className="relative">
              <Phone className="w-4 h-4 text-[#087C2C] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                required
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="e.g. 9876511111"
                className="w-full pl-10 pr-4 py-3 rounded-xl border border-gray-200 focus:border-[#087C2C] focus:ring-2 focus:ring-[#087C2C]/15 outline-none text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-700 mb-1.5">
              Password
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-[#087C2C] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type={showPassword ? "text" : "password"}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password"
                className="w-full pl-10 pr-11 py-3 rounded-xl border border-gray-200 focus:border-[#087C2C] focus:ring-2 focus:ring-[#087C2C]/15 outline-none text-sm"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3.5 rounded-xl bg-[#087C2C] hover:bg-[#075B20] text-white font-bold text-sm flex items-center justify-center gap-2 shadow-md transition disabled:opacity-60"
          >
            {loading ? "Signing in..." : "Sign In to Rider Panel"}
            <ArrowRight className="w-4 h-4" />
          </button>

          <div className="bg-[#F2FAF1] border border-[#D4EED3] rounded-2xl p-3.5 text-xs space-y-2">
            <div className="font-bold text-[#075B20]">Demo Approved Rider Account</div>
            <div className="text-gray-700 flex items-center justify-between gap-2">
              <span>Mobile: <b>9876511111</b> • Pass: <b>Veggies@123</b></span>
              <button
                type="button"
                onClick={() => {
                  setIdentifier("9876511111");
                  setPassword("Veggies@123");
                }}
                className="px-2.5 py-1 rounded-lg bg-[#087C2C] text-white font-semibold shrink-0 hover:bg-[#075B20]"
              >
                Fill Demo
              </button>
            </div>
          </div>

          <div className="pt-2 text-center text-xs text-gray-600 space-y-2">
            <div>
              Want to deliver for The Veggies?{" "}
              <Link href="/rider/register" className="font-bold text-[#087C2C] hover:underline">
                Register as Rider
              </Link>
            </div>
            <div>
              <Link href="/login" className="text-gray-500 hover:text-[#087C2C]">
                ← Back to Customer / Admin Login
              </Link>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
