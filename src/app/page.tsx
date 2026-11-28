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
    <div className="min-h-screen w-full flex flex-col justify-between items-center relative overflow-hidden">
      {/* Top Spacer */}
      <div className="h-6 md:h-10" />

      {/* Center Logo & Brand matching image copy 16.png */}
      <div className="flex flex-col items-center text-center px-6 py-2 z-10 animate-pop-in max-w-md mx-auto">
        <div className="w-44 h-44 md:w-52 md:h-52 rounded-full bg-white shadow-2xl border-4 border-[#478D19]/20 flex items-center justify-center p-2 animate-float-slow">
          <img
            src="/images/logo.png"
            alt="THE VEGGIES Logo"
            className="w-full h-full object-contain rounded-full"
          />
        </div>

        <h1 className="mt-5 text-4xl md:text-5xl font-black tracking-tight drop-shadow-xs">
          <span className="text-[#3D8B16]">THE </span>
          <span className="text-[#E78A2D]">VE</span>
          <span className="text-[#3D8B16]">G</span>
          <span className="text-[#793D82]">G</span>
          <span className="text-[#E78A2D]">I</span>
          <span className="text-[#793D82]">E</span>
          <span className="text-[#E78A2D]">S</span>
        </h1>

        <div className="mt-3 flex items-center justify-center gap-3 w-full max-w-xs">
          <span className="h-[1.5px] flex-1 bg-[#478D19]/60 rounded-full" />
          <p className="text-sm md:text-base italic font-bold text-[#183D0A] leading-snug">
            Fresh Vegetables
            <br />
            for Homes, Restaurants
            <br />
            &amp; Hotels
          </p>
          <span className="h-[1.5px] flex-1 bg-[#478D19]/60 rounded-full" />
        </div>

        <div className="mt-5 w-48 h-1.5 bg-white/80 border border-[#DCE8CF] rounded-full overflow-hidden shadow-xs">
          <div
            className="h-full bg-gradient-to-r from-[#478D19] to-[#E78A2D] rounded-full transition-all duration-300"
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>

      {/* Bottom Vegetable Basket matching image copy 16.png */}
      <div className="w-full max-w-2xl mx-auto relative pt-2 pointer-events-none select-none">
        <img
          src="/images/hero-basket.jpg"
          alt="Fresh Vegetable Basket"
          className="w-full h-44 md:h-56 object-contain object-bottom relative z-10 mix-blend-multiply"
        />
        <div className="h-5 w-full bg-gradient-to-r from-[#478D19] via-[#84CC16] to-[#28630E]" />
      </div>
    </div>
  );
}
