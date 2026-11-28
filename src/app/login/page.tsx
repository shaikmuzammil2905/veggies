"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Lock, Mail, Smartphone } from "lucide-react";
import { useApp } from "@/components/AppProvider";

export default function LoginPage() {
  const router = useRouter();
  const { refreshSession, refreshCart, showToast } = useApp();

  const [mode, setMode] = useState<"OTP" | "EMAIL">("OTP");
  const [mobile, setMobile] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [otp, setOtp] = useState("");
  const [otpToken, setOtpToken] = useState("");
  const [devOtpHint, setDevOtpHint] = useState("");

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/otp/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mobile }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to send OTP");
      } else {
        setOtpSent(true);
        if (data.otpToken) setOtpToken(data.otpToken);
        if (data.devOtp) setDevOtpHint(data.devOtp);
        showToast("OTP sent to +91 " + mobile);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/otp/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mobile, otp, otpToken }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Invalid OTP");
      } else if (data.needsRegistration) {
        router.push(`/register?mobile=${encodeURIComponent(data.mobile)}`);
      } else {
        await refreshSession();
        await refreshCart();
        showToast("Welcome back!");
        router.push(data.user?.role === "ADMIN" ? "/admin" : "/home");
      }
    } finally {
      setLoading(false);
    }
  };

  const handleEmailLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifier: email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Invalid credentials");
      } else {
        await refreshSession();
        await refreshCart();
        showToast("Signed in successfully!");
        router.push(data.user?.role === "ADMIN" ? "/admin" : "/home");
      }
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = () => {
    showToast(
      "Google OAuth requires NEXT_PUBLIC_GOOGLE_CLIENT_ID in .env. Please use Mobile OTP or Email login.",
      "error"
    );
  };

  return (
    <div className="min-h-screen flex flex-col justify-between items-center px-5 pt-8 pb-0">
      <div className="w-full max-w-md mx-auto flex flex-col items-center animate-fade-up bg-white/85 backdrop-blur-sm rounded-3xl p-6 shadow-sm border border-[#E5EEDB]">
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

        {/* Segmented Toggle matching image copy 24.png */}
        <div className="mt-5 w-full bg-[#F2F4F0] p-1 rounded-full grid grid-cols-2">
          <button
            type="button"
            onClick={() => {
              setMode("OTP");
              setError("");
            }}
            className={`py-2.5 rounded-full text-sm font-bold flex items-center justify-center gap-2 transition cursor-pointer ${
              mode === "OTP" ? "bg-[#3D8B16] text-white shadow-sm" : "text-[#222222]"
            }`}
          >
            <Smartphone className="w-4 h-4" />
            <span>Mobile (OTP)</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("EMAIL");
              setError("");
            }}
            className={`py-2.5 rounded-full text-sm font-bold flex items-center justify-center gap-2 transition cursor-pointer ${
              mode === "EMAIL" ? "bg-[#3D8B16] text-white shadow-sm" : "text-[#222222]"
            }`}
          >
            <Mail className="w-4 h-4" />
            <span>Email</span>
          </button>
        </div>

        {error && (
          <div className="mt-4 w-full px-4 py-2.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-medium">
            {error}
          </div>
        )}

        {mode === "OTP" ? (
          <form
            onSubmit={otpSent ? handleVerifyOtp : handleSendOtp}
            className="mt-5 w-full space-y-4"
          >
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
                placeholder="Enter mobile number"
                className="flex-1 pl-3 bg-transparent text-sm focus:outline-none"
              />
            </div>

            {otpSent && (
              <div>
                <input
                  type="text"
                  maxLength={6}
                  required
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
                  placeholder="Enter 6-digit OTP"
                  className="w-full px-4 py-3 rounded-full border border-[#DCE8CF] bg-white text-sm tracking-widest font-bold text-center focus:outline-none focus:ring-2 focus:ring-[#478D19]"
                />
                {devOtpHint && (
                  <p className="mt-1.5 text-xs text-center text-[#478D19] font-medium">
                    Verification OTP: <span className="font-mono font-bold">{devOtpHint}</span>
                  </p>
                )}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 rounded-full bg-gradient-to-r from-[#4B9B18] to-[#2E730D] hover:brightness-105 text-white font-bold text-base shadow-md transition disabled:opacity-60 cursor-pointer"
            >
              {loading ? "Please wait..." : otpSent ? "Verify OTP & Login" : "Send OTP"}
            </button>

            {otpSent && (
              <button
                type="button"
                onClick={() => {
                  setOtpSent(false);
                  setOtp("");
                }}
                className="w-full text-xs font-semibold text-[#478D19] hover:underline"
              >
                Change mobile number
              </button>
            )}
          </form>
        ) : (
          <form onSubmit={handleEmailLogin} className="mt-5 w-full space-y-4">
            <div className="flex items-center border border-[#DCE8CF] rounded-full bg-white px-4 py-3.5 focus-within:ring-2 focus-within:ring-[#478D19]">
              <Mail className="w-4 h-4 text-[#478D19] mr-2.5" />
              <input
                type="text"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Email or mobile number"
                className="flex-1 bg-transparent text-sm focus:outline-none"
              />
            </div>
            <div className="flex items-center border border-[#DCE8CF] rounded-full bg-white px-4 py-3.5 focus-within:ring-2 focus-within:ring-[#478D19]">
              <Lock className="w-4 h-4 text-[#478D19] mr-2.5" />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password"
                className="flex-1 bg-transparent text-sm focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 rounded-full bg-gradient-to-r from-[#4B9B18] to-[#2E730D] hover:brightness-105 text-white font-bold text-base shadow-md transition disabled:opacity-60 cursor-pointer"
            >
              {loading ? "Signing in..." : "Sign In"}
            </button>
          </form>
        )}

        <div className="w-full flex items-center gap-3 my-5">
          <div className="flex-1 h-px bg-gray-200" />
          <span className="text-xs text-gray-500 font-medium">or</span>
          <div className="flex-1 h-px bg-gray-200" />
        </div>

        <button
          type="button"
          onClick={handleGoogleLogin}
          className="w-full py-3.5 rounded-full border border-gray-200 bg-white hover:bg-gray-50 flex items-center justify-center gap-2.5 text-sm font-semibold text-[#222222] shadow-xs transition cursor-pointer"
        >
          <span className="font-extrabold text-[#4285F4] text-base">G</span>
          <span>Continue with Google</span>
        </button>

        <p className="mt-5 text-sm text-gray-600">
          New to THE VEGGIES?{" "}
          <Link href="/register" className="font-bold text-[#3D8B16] underline">
            Create Account
          </Link>
        </p>
      </div>

      <div className="w-full max-w-md mx-auto mt-6 pointer-events-none select-none overflow-hidden rounded-t-3xl">
        <img
          src="/images/checkout-banner.png"
          alt="Fresh Vegetables"
          className="w-full h-32 object-cover object-bottom"
        />
      </div>
    </div>
  );
}
