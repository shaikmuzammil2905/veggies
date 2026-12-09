"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Eye, EyeOff, Lock, Truck, User, X } from "lucide-react";
import { useApp } from "@/components/AppProvider";

export default function RiderLoginPage() {
  const { user, refreshSession, showToast } = useApp();
  const router = useRouter();

  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [showForgot, setShowForgot] = useState(false);

  useEffect(() => {
    if (user?.role === "RIDER") {
      router.replace("/partner/dashboard");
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
        throw new Error(data.error || "Invalid username or password.");
      }
      if (data.user?.role !== "RIDER") {
        throw new Error("This account does not have Partner access.");
      }
      await refreshSession();
      showToast("Signed in to Partner Panel!");
      router.push("/partner/dashboard");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Login failed. Please try again.");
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
            <Truck className="w-3.5 h-3.5" />
            THE VEGGIES Partner Portal
          </div>
          <h1 className="text-2xl font-extrabold tracking-tight">Partner Login</h1>
          <p className="text-emerald-100 text-xs mt-1">
            Sign in with credentials provided by THE VEGGIES Admin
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
              Username / Mobile / Email
            </label>
            <div className="relative">
              <User className="w-4 h-4 text-[#087C2C] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                required
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="Enter partner username or mobile"
                className="w-full pl-10 pr-4 py-3 rounded-xl border border-gray-200 focus:border-[#087C2C] focus:ring-2 focus:ring-[#087C2C]/15 outline-none text-sm"
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="block text-xs font-bold text-gray-700">Password</label>
              <button
                type="button"
                onClick={() => setShowForgot(true)}
                className="text-xs font-semibold text-[#087C2C] hover:underline"
              >
                Forgot Password?
              </button>
            </div>
            <div className="relative">
              <Lock className="w-4 h-4 text-[#087C2C] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type={showPassword ? "text" : "password"}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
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
            {loading ? "Signing in..." : "Login to Partner Panel"}
            <ArrowRight className="w-4 h-4" />
          </button>

          <div className="pt-2 text-center text-xs text-gray-500">
            <Link href="/login" className="hover:text-[#087C2C] font-semibold">
              ← Back to Login
            </Link>
          </div>
        </form>
      </div>

      {showForgot && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-sm w-full p-6 space-y-3 shadow-2xl relative">
            <button
              type="button"
              onClick={() => setShowForgot(false)}
              className="absolute top-4 right-4 p-1 rounded-full hover:bg-gray-100"
            >
              <X className="w-4 h-4" />
            </button>
            <h2 className="font-extrabold text-base text-[#0F2418]">Partner Password Reset</h2>
            <p className="text-xs text-gray-600 leading-relaxed">
              Partner accounts are managed by <b>THE VEGGIES Admin</b>. Please contact your
              operations manager or Admin to reset your Partner password.
            </p>
            <button
              type="button"
              onClick={() => setShowForgot(false)}
              className="w-full py-2.5 rounded-xl bg-[#087C2C] text-white text-xs font-bold"
            >
              Got It
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
