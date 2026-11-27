"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useApp } from "@/components/AppProvider";

export default function SplashPage() {
  const router = useRouter();
  const { user, loadingUser } = useApp();
  const [progress, setProgress] = useState(18);

  useEffect(() => {
    const interval = setInterval(() => {
      setProgress((p) => (p < 95 ? p + 18 : 100));
    }, 300);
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
    }, 1600);
    return () => clearTimeout(timer);
  }, [loadingUser, user, router]);

  return (
    <div className="min-h-screen w-full bg-gradient-to-b from-white via-[#FAFCF7] to-[#EFF8E5] flex flex-col justify-between items-center relative overflow-hidden">
      {/* Subtle Top Leaf Accents */}
      <div className="w-full flex justify-between pointer-events-none select-none opacity-80">
        <div className="w-28 h-28 md:w-36 md:h-36 -ml-10 -mt-10 rounded-full bg-[#EFF8E5] border-8 border-[#478D19]/15" />
        <div className="w-32 h-32 md:w-40 md:h-40 -mr-12 -mt-12 rounded-full bg-[#EFF8E5] border-8 border-[#478D19]/15" />
      </div>

      {/* Center Logo & Brand */}
      <div className="flex flex-col items-center text-center px-6 py-4 z-10 animate-pop-in max-w-md mx-auto">
        <div className="w-40 h-40 md:w-48 md:h-48 rounded-full bg-white shadow-xl border-4 border-[#EFF8E5] flex items-center justify-center p-2.5 animate-float-slow">
          <img
            src="/images/logo.png"
            alt="THE VEGGIES Logo"
            className="w-full h-full object-contain rounded-full"
          />
        </div>

        <h1 className="mt-5 text-3xl md:text-4xl font-black tracking-tight text-[#478D19]">
          THE <span className="text-[#E78A2D]">VEGGIES</span>
        </h1>
        <p className="mt-2 text-sm md:text-base font-medium text-[#28630E] max-w-xs md:max-w-sm leading-relaxed">
          Fresh Vegetables for Homes, Restaurants &amp; Hotels
        </p>

        {/* Smooth Loading Bar */}
        <div className="mt-6 w-48 h-1.5 bg-[#DCE8CF] rounded-full overflow-hidden">
          <div
            className="h-full bg-[#478D19] rounded-full transition-all duration-300"
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>

      {/* Bottom Vegetable Basket */}
      <div className="w-full max-w-xl mx-auto px-4 pointer-events-none select-none">
        <img
          src="/images/veg-basket.svg"
          alt="Fresh Vegetable Basket"
          className="w-full h-36 md:h-44 object-contain object-bottom"
        />
      </div>
    </div>
  );
}
