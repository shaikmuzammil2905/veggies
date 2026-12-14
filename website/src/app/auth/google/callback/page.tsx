"use client";

import { useEffect } from "react";

export default function GoogleCallbackPage() {
  useEffect(() => {
    const hash = window.location.hash.substring(1);
    const params = new URLSearchParams(hash);
    const accessToken = params.get("access_token");

    if (accessToken && window.opener) {
      window.opener.postMessage(
        { type: "GOOGLE_OAUTH_TOKEN", accessToken },
        window.location.origin
      );
    }
  }, []);

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#F6FBEF] text-sm font-semibold text-[#28630E]">
      Completing Google sign-in...
    </div>
  );
}
