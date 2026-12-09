"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, Lock, Mail, Smartphone, X } from "lucide-react";
import { useApp } from "@/components/AppProvider";

export default function LoginPage() {
  const router = useRouter();
  const { refreshSession, refreshCart, showToast } = useApp();

  const [mode, setMode] = useState<"MOBILE" | "EMAIL">("MOBILE");
  const [mobile, setMobile] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Forgot Password Modal
  const [showForgot, setShowForgot] = useState(false);
  const [forgotIdentifier, setForgotIdentifier] = useState("");
  const [forgotSent, setForgotSent] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    const identifier = mode === "MOBILE" ? mobile.trim() : email.trim().toLowerCase();
    if (mode === "MOBILE" && !/^[6-9]\d{9}$/.test(identifier)) {
      setError("Please enter a valid 10-digit mobile number.");
      return;
    }
    if (mode === "EMAIL" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(identifier)) {
      setError("Please enter a valid email address.");
      return;
    }
    if (!password) {
      setError("Please enter your password.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifier, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Invalid credentials. Please check and try again.");
      } else {
        await refreshSession();
        await refreshCart();
        showToast("Signed in successfully!");
        router.push(
          data.user?.role === "ADMIN"
            ? "/admin"
            : data.user?.role === "RIDER"
            ? "/partner/dashboard"
            : "/home"
        );
      }
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleForgotSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!forgotIdentifier.trim()) return;
    await fetch("/api/auth/forgot-password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ identifier: forgotIdentifier.trim() }),
    }).catch(() => {});
    setForgotSent(true);
  };

  return (
    <div className="min-h-screen flex flex-col justify-between items-center px-5 pt-8 pb-0">
      <div className="w-full max-w-md mx-auto flex flex-col items-center animate-fade-up bg-white/90 backdrop-blur-sm rounded-3xl p-6 shadow-sm border border-[#E5EEDB]">
        <Link href="/home" className="flex flex-col items-center">
          <img
            src="/images/logo.png"
            alt="THE VEGGIES"
            className="w-32 h-32 sm:w-36 sm:h-36 object-contain drop-shadow-sm"
          />
          <span className="mt-1 font-black text-2xl sm:text-3xl tracking-tight">
            <span className="text-[#3D8B16]">THE </span>
            <span className="text-[#E78A2D]">VE</span>
            <span className="text-[#3D8B16]">G</span>
            <span className="text-[#793D82]">G</span>
            <span className="text-[#E78A2D]">I</span>
            <span className="text-[#793D82]">E</span>
            <span className="text-[#E78A2D]">S</span>
          </span>
        </Link>

        <h1 className="mt-5 text-2xl font-extrabold text-[#1B2418]">Login to Your Account</h1>

        {/* Clear Tabs: Mobile Login | Email Login */}
        <div className="mt-5 w-full bg-[#F2F4F0] p-1 rounded-full grid grid-cols-2">
          <button
            type="button"
            onClick={() => {
              setMode("MOBILE");
              setError("");
            }}
            className={`py-2.5 rounded-full text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 transition cursor-pointer ${
              mode === "MOBILE" ? "bg-[#3D8B16] text-white shadow-sm" : "text-[#222222]"
            }`}
          >
            <Smartphone className="w-4 h-4" />
            <span>Mobile Login</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("EMAIL");
              setError("");
            }}
            className={`py-2.5 rounded-full text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 transition cursor-pointer ${
              mode === "EMAIL" ? "bg-[#3D8B16] text-white shadow-sm" : "text-[#222222]"
            }`}
          >
            <Mail className="w-4 h-4" />
            <span>Email Login</span>
          </button>
        </div>

        {error && (
          <div className="mt-4 w-full px-4 py-2.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-medium">
            {error}
          </div>
        )}

        <form onSubmit={handleLogin} className="mt-5 w-full space-y-4">
          {mode === "MOBILE" ? (
            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1.5 ml-1">
                Mobile Number
              </label>
              <div className="flex items-center border border-[#DCE8CF] rounded-full bg-white px-4 py-3.5 focus-within:ring-2 focus-within:ring-[#478D19]">
                <span className="text-sm font-bold text-[#222222] pr-3 border-r border-gray-300 flex items-center gap-1.5">
                  <span aria-hidden="true">🇮🇳</span> +91
                </span>
                <input
                  type="tel"
                  maxLength={10}
                  required
                  value={mobile}
                  onChange={(e) => setMobile(e.target.value.replace(/\D/g, ""))}
                  placeholder="Enter 10-digit mobile number"
                  className="flex-1 pl-3 bg-transparent text-sm focus:outline-none"
                />
              </div>
            </div>
          ) : (
            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1.5 ml-1">
                Email Address
              </label>
              <div className="flex items-center border border-[#DCE8CF] rounded-full bg-white px-4 py-3.5 focus-within:ring-2 focus-within:ring-[#478D19]">
                <Mail className="w-4 h-4 text-[#478D19] mr-2.5 shrink-0" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter your email address"
                  className="flex-1 bg-transparent text-sm focus:outline-none"
                />
              </div>
            </div>
          )}

          <div>
            <div className="flex items-center justify-between mb-1.5 px-1">
              <label className="text-xs font-bold text-gray-700">Password</label>
              <button
                type="button"
                onClick={() => {
                  setForgotIdentifier(mode === "MOBILE" ? mobile : email);
                  setForgotSent(false);
                  setShowForgot(true);
                }}
                className="text-xs font-bold text-[#3D8B16] hover:underline cursor-pointer"
              >
                Forgot Password?
              </button>
            </div>
            <div className="flex items-center border border-[#DCE8CF] rounded-full bg-white px-4 py-3.5 focus-within:ring-2 focus-within:ring-[#478D19]">
              <Lock className="w-4 h-4 text-[#478D19] mr-2.5 shrink-0" />
              <input
                type={showPassword ? "text" : "password"}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className="flex-1 bg-transparent text-sm focus:outline-none"
              />
              <button
                type="button"
                aria-label={showPassword ? "Hide password" : "Show password"}
                onClick={() => setShowPassword((s) => !s)}
                className="text-gray-500 hover:text-[#1B2418] p-1 cursor-pointer"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3.5 rounded-full bg-gradient-to-r from-[#4B9B18] to-[#2E730D] hover:brightness-105 text-white font-bold text-base shadow-md transition disabled:opacity-60 cursor-pointer"
          >
            {loading ? "Please wait..." : "Login"}
          </button>
        </form>

        <p className="mt-5 text-sm text-gray-600">
          New to THE VEGGIES?{" "}
          <Link href="/register" className="font-bold text-[#3D8B16] underline">
            Create Account
          </Link>
        </p>

        <div className="mt-4 pt-4 border-t border-[#E5EEDB] w-full text-center">
          <Link
            href="/partner/login"
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-full bg-[#EFF8E5] text-[#28630E] text-xs font-bold hover:bg-[#E0F2CE] transition"
          >
            Partner Login →
          </Link>
        </div>
      </div>

      <div className="w-full max-w-md mx-auto mt-6 pointer-events-none select-none overflow-hidden rounded-t-3xl">
        <img
          src="/images/checkout-banner.png"
          alt="Fresh Vegetables"
          className="w-full h-32 object-cover object-bottom"
        />
      </div>

      {/* Forgot Password Modal */}
      {showForgot && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-sm w-full p-6 space-y-4 shadow-2xl animate-modal-up relative">
            <button
              type="button"
              onClick={() => setShowForgot(false)}
              className="absolute top-4 right-4 p-1 rounded-full hover:bg-gray-100 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
            <h2 className="font-extrabold text-lg text-[#1B2418]">Reset Password</h2>
            {forgotSent ? (
              <div className="space-y-3 text-sm text-gray-600">
                <p>
                  If an account matches <strong>{forgotIdentifier}</strong>, password reset
                  instructions have been sent. You can also contact{" "}
                  <span className="font-semibold text-[#3D8B16]">support@theveggies.in</span>.
                </p>
                <button
                  type="button"
                  onClick={() => setShowForgot(false)}
                  className="w-full py-2.5 rounded-full bg-[#478D19] text-white font-bold text-xs cursor-pointer"
                >
                  Back to Login
                </button>
              </div>
            ) : (
              <form onSubmit={handleForgotSubmit} className="space-y-3">
                <p className="text-xs text-gray-600">
                  Enter your registered mobile number or email address.
                </p>
                <input
                  required
                  value={forgotIdentifier}
                  onChange={(e) => setForgotIdentifier(e.target.value)}
                  placeholder="Mobile number or email"
                  className="w-full px-4 py-2.5 rounded-full border border-[#DCE8CF] text-sm"
                />
                <button
                  type="submit"
                  className="w-full py-2.5 rounded-full bg-[#478D19] text-white font-bold text-sm cursor-pointer"
                >
                  Send Reset Link
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
