"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { useApp } from "./AppProvider";

export default function GoogleLoginButton({
  onSuccess,
}: {
  onSuccess?: (data: unknown) => void;
}) {
  const router = useRouter();
  const { refreshSession, refreshCart, showToast } = useApp();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleGoogleAuth = async () => {
    setError("");
    setLoading(true);

    try {
      const clientId =
        process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID ||
        "147530967987-6unspp4td8nd6hadq33p3tshd0ji1l2v.apps.googleusercontent.com";

      const redirectUri = `${window.location.origin}/api/auth/google/callback`;
      const scope = encodeURIComponent("openid email profile");
      const authUrl =
        `https://accounts.google.com/o/oauth2/v2/auth` +
        `?client_id=${encodeURIComponent(clientId)}` +
        `&redirect_uri=${encodeURIComponent(redirectUri)}` +
        `&response_type=token` +
        `&scope=${scope}` +
        `&prompt=select_account`;

      const popup = window.open(authUrl, "google_login_popup", "width=500,height=620");
      if (!popup) {
        window.location.href = authUrl;
        return;
      }

      const messageHandler = async (event: MessageEvent) => {
        if (event.origin !== window.location.origin) return;
        if (event.data?.type === "GOOGLE_OAUTH_TOKEN" && event.data?.accessToken) {
          window.removeEventListener("message", messageHandler);
          popup.close();

          try {
            const res = await fetch("/api/auth/google", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ accessToken: event.data.accessToken }),
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error || "Google login failed");

            await refreshSession();
            await refreshCart();
            showToast("Signed in with Google!");
            onSuccess?.(data);
            router.push(
              data.user?.role === "ADMIN"
                ? "/admin"
                : data.user?.role === "RIDER"
                ? "/partner/dashboard"
                : "/home"
            );
            router.refresh();
          } catch (err) {
            setError(err instanceof Error ? err.message : "Google login failed");
          } finally {
            setLoading(false);
          }
        }
      };

      window.addEventListener("message", messageHandler);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Google login failed");
      setLoading(false);
    }
  };

  return (
    <div className="w-full">
      <button
        type="button"
        disabled={loading}
        onClick={handleGoogleAuth}
        className="w-full py-2.5 px-4 border border-[#DCE8CF] bg-white rounded-xl font-bold text-sm text-[#1B2418] hover:bg-[#F3FAEB] flex items-center justify-center gap-2.5 transition cursor-pointer disabled:opacity-60"
      >
        <svg className="w-5 h-5" viewBox="0 0 24 24">
          <path
            fill="#4285F4"
            d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.54-1.14 2.85-2.4 3.72v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.21z"
          />
          <path
            fill="#34A853"
            d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24z"
          />
          <path
            fill="#FBBC05"
            d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14z"
          />
          <path
            fill="#EA4335"
            d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96z"
          />
        </svg>
        <span>{loading ? "Connecting Google..." : "Continue with Google"}</span>
      </button>
      {error && <p className="text-red-600 text-xs mt-1.5 text-center">{error}</p>}
    </div>
  );
}
