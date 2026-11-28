"use client";

import React, { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useApp } from "@/components/AppProvider";
import "./SplashScreen.css";

export default function SplashPage() {
  const router = useRouter();
  const { user, loadingUser } = useApp();

  useEffect(() => {
    if (loadingUser) return;
    const timer = setTimeout(() => {
      const seenOnboarding =
        typeof window !== "undefined" && localStorage.getItem("veggies_onboarded") === "1";
      if (user || seenOnboarding) {
        router.replace("/home");
      } else {
        router.replace("/onboarding");
      }
    }, 2400);

    return () => clearTimeout(timer);
  }, [loadingUser, user, router]);

  return (
    <div className="splash-screen animate-fade-up">
      <img
        src="/images/veggies-splash.png"
        alt="THE VEGGIES Splash Screen"
        className="splash-artwork"
      />
    </div>
  );
}
