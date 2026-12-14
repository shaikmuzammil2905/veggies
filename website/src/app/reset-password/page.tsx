"use client";

import React, { useState, Suspense } from "react";
import Link from "next/link";
import { useSearchParams, useRouter } from "next/navigation";

function ResetPasswordForm() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const token = searchParams.get("token") || "";

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [status, setStatus] = useState<{ type: "error" | "success"; text: string } | null>(null);
  const [loading, setLoading] = useState(false);

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus(null);

    if (!token) {
      setStatus({ type: "error", text: "Invalid or missing reset token." });
      return;
    }
    if (newPassword.length < 6) {
      setStatus({ type: "error", text: "Password must be at least 6 characters." });
      return;
    }
    if (newPassword !== confirmPassword) {
      setStatus({ type: "error", text: "Passwords do not match." });
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, newPassword }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to reset password");

      setStatus({ type: "success", text: "Password updated! Redirecting to login..." });
      setTimeout(() => router.push("/login"), 1500);
    } catch (err) {
      setStatus({
        type: "error",
        text: err instanceof Error ? err.message : "Failed to reset password",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#F6FBEF] px-4">
      <div className="max-w-md w-full bg-white p-7 rounded-3xl shadow-md border border-[#DCE8CF]">
        <div className="flex flex-col items-center mb-5">
          <img
            src="/images/logo.png"
            alt="THE VEGGIES"
            className="w-16 h-16 rounded-full object-contain border border-[#DCE8CF] p-1 bg-white"
          />
          <h1 className="text-xl font-black text-[#1B2418] mt-3">Set New Password</h1>
          <p className="text-xs text-[#5C6B57]">THE VEGGIES Account Recovery</p>
        </div>

        {status && (
          <p
            className={`text-xs font-semibold mb-3 p-3 rounded-xl ${
              status.type === "error"
                ? "bg-red-50 text-red-600 border border-red-200"
                : "bg-[#EFF8E5] text-[#28630E] border border-[#DCE8CF]"
            }`}
          >
            {status.text}
          </p>
        )}

        <form onSubmit={handleReset} className="space-y-3">
          <input
            type="password"
            required
            placeholder="New password (min 6 characters)"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            className="w-full border border-[#DCE8CF] rounded-xl px-3.5 py-2.5 text-sm outline-none focus:border-[#478D19]"
          />
          <input
            type="password"
            required
            placeholder="Confirm new password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            className="w-full border border-[#DCE8CF] rounded-xl px-3.5 py-2.5 text-sm outline-none focus:border-[#478D19]"
          />
          <button
            type="submit"
            disabled={loading}
            className="w-full bg-[#478D19] text-white py-2.5 rounded-xl font-bold text-sm hover:bg-[#387212] disabled:opacity-60"
          >
            {loading ? "Updating Password..." : "Update Password"}
          </button>
        </form>

        <div className="text-center mt-4">
          <Link href="/login" className="text-xs font-bold text-[#478D19] hover:underline">
            Back to Login
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-sm">Loading...</div>}>
      <ResetPasswordForm />
    </Suspense>
  );
}
