"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useApp } from "@/components/AppProvider";

export default function SplashPage() {
  const router = useRouter();
  const { user, loadingUser } = useApp();
  const [progress, setProgress] = useState(25);

  useEffect(() => {
    const interval = setInterval(() => {
      setProgress((p) => (p < 95 ? p + 25 : 100));
    }, 280);
    return () => clearInterval(interval);
  }, []);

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
    }, 1500);
    return () => clearTimeout(timer);
  }, [loadingUser, user, router]);

  return (
    <div className="h-[100dvh] w-full relative overflow-hidden flex flex-col justify-between items-center bg-white">
      {/* Full-bleed grand vegetable & leaf background (image copy 30.png) */}
      <img
        src="/images/splash-bottom.png"
        alt=""
        aria-hidden="true"
        className="absolute inset-0 w-full h-full object-cover object-bottom pointer-events-none select-none"
      />
      <div className="absolute inset-0 bg-gradient-to-b from-white/80 via-white/65 to-transparent pointer-events-none" />

      {/* Center Logo & Brand fitting cleanly in 1 mobile screen */}
      <div className="relative z-10 flex-1 flex flex-col items-center justify-center text-center px-6 pb-20 sm:pb-24 animate-pop-in max-w-md mx-auto">
        <div className="w-36 h-36 sm:w-44 sm:h-44 rounded-full bg-white shadow-2xl border-4 border-[#478D19]/25 flex items-center justify-center p-2 animate-float-slow">
          <img
            src="/images/logo.png"
            alt="THE VEGGIES Logo"
            className="w-full h-full object-contain rounded-full"
          />
        </div>

        <h1 className="mt-4 text-3xl sm:text-5xl font-black tracking-tight drop-shadow-xs">
          <span className="text-[#3D8B16]">THE </span>
          <span className="text-[#E78A2D]">VE</span>
          <span className="text-[#3D8B16]">G</span>
          <span className="text-[#793D82]">G</span>
          <span className="text-[#E78A2D]">I</span>
          <span className="text-[#793D82]">E</span>
          <span className="text-[#E78A2D]">S</span>
        </h1>

        <div className="mt-2.5 flex items-center justify-center gap-3 w-full max-w-xs">
          <span className="h-[1.5px] flex-1 bg-[#478D19]/60 rounded-full" />
          <p className="text-xs sm:text-base italic font-bold text-[#183D0A] leading-snug">
            Fresh Vegetables
            <br />
            for Homes, Restaurants
            <br />
            &amp; Hotels
          </p>
          <span className="h-[1.5px] flex-1 bg-[#478D19]/60 rounded-full" />
        </div>

        <div className="mt-4 w-44 h-1.5 bg-white/90 border border-[#DCE8CF] rounded-full overflow-hidden shadow-xs">
          <div
            className="h-full bg-gradient-to-r from-[#478D19] to-[#E78A2D] rounded-full transition-all duration-300"
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>
    </div>
  );
}
