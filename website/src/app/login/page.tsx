"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, KeyRound, Lock, Mail, X } from "lucide-react";
import { useApp } from "@/components/AppProvider";
import GoogleLoginButton from "@/components/GoogleLoginButton";

export default function LoginPage() {
  const router = useRouter();
  const { refreshSession, refreshCart, showToast } = useApp();

  const [mode, setMode] = useState<"OTP" | "PASSWORD">("OTP");
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [otpToken, setOtpToken] = useState("");
  const [otpSent, setOtpSent] = useState(false);

  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");

  // Forgot Password Modal
  const [showForgot, setShowForgot] = useState(false);
  const [forgotEmail, setForgotEmail] = useState("");
  const [forgotLoading, setForgotLoading] = useState(false);
  const [forgotError, setForgotError] = useState("");
  const [forgotSent, setForgotSent] = useState(false);

  // Handle full-page Google OAuth redirect fallback (mobile Chrome)
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const accessToken = params.get("google_access_token");
    const googleError = params.get("google_error");
    if (googleError) {
      setError(`Google sign-in failed: ${googleError}`);
      return;
    }
    if (!accessToken) return;

    setLoading(true);
    fetch("/api/auth/google", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ accessToken }),
    })
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Google login failed");
        await refreshSession();
        await refreshCart();
        showToast("Signed in with Google!");
        router.replace(
          data.user?.role === "ADMIN"
            ? "/admin"
            : data.user?.role === "RIDER"
            ? "/partner/dashboard"
            : "/home"
        );
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : "Google login failed");
      })
      .finally(() => setLoading(false));
  }, [refreshCart, refreshSession, router, showToast]);

  const handleSendEmailOtp = async () => {
    setError("");
    setInfo("");
    const cleanEmail = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError("Please enter a valid email address.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/send-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: cleanEmail }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to send OTP.");
      if (data.otpToken) setOtpToken(data.otpToken);
      setOtpSent(true);
      setInfo("6-digit OTP sent to your email inbox.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to send OTP.");
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyEmailOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/verify-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: email.trim().toLowerCase(),
          otp: otp.trim(),
          otpToken,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Invalid OTP.");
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
    } catch (err) {
      setError(err instanceof Error ? err.message : "OTP verification failed.");
    } finally {
      setLoading(false);
    }
  };

  const handlePasswordLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    const cleanId = identifier.trim();
    if (!cleanId || !password) {
      setError("Please enter your email/mobile and password.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifier: cleanId, password }),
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
    setForgotError("");
    const clean = forgotEmail.trim().toLowerCase();
    if (!clean) return;

    setForgotLoading(true);
    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: clean }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to send reset link.");
      setForgotSent(true);
    } catch (err) {
      setForgotError(err instanceof Error ? err.message : "Failed to send reset link.");
    } finally {
      setForgotLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col justify-between items-center px-5 pt-8 pb-0">
      <div className="w-full max-w-md mx-auto flex flex-col items-center animate-fade-up bg-white/95 backdrop-blur-sm rounded-3xl p-6 shadow-sm border border-[#E5EEDB]">
        <Link href="/home" className="flex flex-col items-center">
          <img
            src="/images/logo.png"
            alt="THE VEGGIES"
            className="w-28 h-28 sm:w-32 sm:h-32 object-contain drop-shadow-sm rounded-full"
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

        <h1 className="mt-4 text-xl font-extrabold text-[#1B2418]">Login to Your Account</h1>

        {/* Continue with Google */}
        <div className="mt-4 w-full">
          <GoogleLoginButton />
        </div>

        <div className="my-4 w-full flex items-center gap-3 text-xs text-gray-400 font-semibold">
          <div className="h-px flex-1 bg-[#E5EEDB]" />
          <span>or</span>
          <div className="h-px flex-1 bg-[#E5EEDB]" />
        </div>

        {/* Email OTP | Password */}
        <div className="w-full bg-[#F2F4F0] p-1 rounded-full grid grid-cols-2">
          <button
            type="button"
            onClick={() => {
              setMode("OTP");
              setError("");
              setInfo("");
            }}
            className={`py-2.5 rounded-full text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 transition cursor-pointer ${
              mode === "OTP" ? "bg-[#3D8B16] text-white shadow-sm" : "text-[#222222]"
            }`}
          >
            <Mail className="w-4 h-4" />
            <span>Email OTP</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("PASSWORD");
              setError("");
              setInfo("");
            }}
            className={`py-2.5 rounded-full text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 transition cursor-pointer ${
              mode === "PASSWORD" ? "bg-[#3D8B16] text-white shadow-sm" : "text-[#222222]"
            }`}
          >
            <KeyRound className="w-4 h-4" />
            <span>Password</span>
          </button>
        </div>

        {error && (
          <div className="mt-4 w-full px-4 py-2.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-medium">
            {error}
          </div>
        )}
        {info && (
          <div className="mt-4 w-full px-4 py-2.5 rounded-xl bg-[#EFF8E5] border border-[#DCE8CF] text-[#28630E] text-xs font-semibold">
            {info}
          </div>
        )}

        {mode === "OTP" ? (
          <form onSubmit={handleVerifyEmailOtp} className="mt-4 w-full space-y-4">
            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1.5 ml-1">
                Email Address
              </label>
              <div className="flex items-center border border-[#DCE8CF] rounded-full bg-white px-4 py-3 focus-within:ring-2 focus-within:ring-[#478D19]">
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

            {!otpSent ? (
              <button
                type="button"
                disabled={loading}
                onClick={handleSendEmailOtp}
                className="w-full py-3.5 rounded-full bg-gradient-to-r from-[#4B9B18] to-[#2E730D] hover:brightness-105 text-white font-bold text-sm shadow-md transition disabled:opacity-60 cursor-pointer"
              >
                {loading ? "Sending OTP..." : "Send OTP to Email"}
              </button>
            ) : (
              <>
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1.5 ml-1">
                    6-Digit Email OTP
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={6}
                    value={otp}
                    onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
                    placeholder="Enter 6-digit OTP from inbox"
                    className="w-full border border-[#DCE8CF] rounded-full bg-white px-4 py-3 text-sm tracking-widest text-center font-bold focus:outline-none focus:ring-2 focus:ring-[#478D19]"
                  />
                </div>
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3.5 rounded-full bg-gradient-to-r from-[#4B9B18] to-[#2E730D] hover:brightness-105 text-white font-bold text-sm shadow-md transition disabled:opacity-60 cursor-pointer"
                >
                  {loading ? "Verifying..." : "Verify OTP & Login"}
                </button>
                <button
                  type="button"
                  onClick={handleSendEmailOtp}
                  className="w-full text-xs font-bold text-[#3D8B16] hover:underline cursor-pointer"
                >
                  Resend OTP
                </button>
              </>
            )}
          </form>
        ) : (
          <form onSubmit={handlePasswordLogin} className="mt-4 w-full space-y-4">
            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1.5 ml-1">
                Email or Mobile
              </label>
              <div className="flex items-center border border-[#DCE8CF] rounded-full bg-white px-4 py-3 focus-within:ring-2 focus-within:ring-[#478D19]">
                <Mail className="w-4 h-4 text-[#478D19] mr-2.5 shrink-0" />
                <input
                  type="text"
                  required
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="Enter email or mobile"
                  className="flex-1 bg-transparent text-sm focus:outline-none"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5 px-1">
                <label className="text-xs font-bold text-gray-700">Password</label>
                <button
                  type="button"
                  onClick={() => {
                    setForgotEmail(identifier.includes("@") ? identifier : "");
                    setForgotError("");
                    setForgotSent(false);
                    setShowForgot(true);
                  }}
                  className="text-xs font-bold text-[#3D8B16] hover:underline cursor-pointer"
                >
                  Forgot Password?
                </button>
              </div>
              <div className="flex items-center border border-[#DCE8CF] rounded-full bg-white px-4 py-3 focus-within:ring-2 focus-within:ring-[#478D19]">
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
        )}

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
          alt="Fresh Products"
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
                  Password reset link sent to <strong>{forgotEmail}</strong>. Open the link in
                  your inbox to set a new password.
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
                  Enter your registered email address to receive a password reset link.
                </p>
                {forgotError && (
                  <p className="text-xs font-semibold text-red-600">{forgotError}</p>
                )}
                <input
                  type="email"
                  required
                  value={forgotEmail}
                  onChange={(e) => setForgotEmail(e.target.value)}
                  placeholder="Enter registered email"
                  className="w-full px-4 py-2.5 rounded-full border border-[#DCE8CF] text-sm"
                />
                <button
                  type="submit"
                  disabled={forgotLoading}
                  className="w-full py-2.5 rounded-full bg-[#478D19] text-white font-bold text-sm cursor-pointer disabled:opacity-60"
                >
                  {forgotLoading ? "Sending..." : "Send Reset Link to Inbox"}
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
