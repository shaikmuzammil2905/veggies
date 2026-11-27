"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useApp } from "@/components/AppProvider";

export default function SplashPage() {
  const router = useRouter();
  const { user, loadingUser } = useApp();
  const [progress, setProgress] = useState(20);

  useEffect(() => {
    const interval = setInterval(() => {
      setProgress((p) => (p < 95 ? p + 20 : 100));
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
    }, 1700);
    return () => clearTimeout(timer);
  }, [loadingUser, user, router]);

  return (
    <div className="min-h-screen w-full bg-[radial-gradient(circle_at_center,#FFFFFF_42%,#EAF7D6_100%)] flex flex-col justify-between items-center relative overflow-hidden">
      {/* Bright Top Corner Leaf Accents */}
      <div className="w-full flex justify-between pointer-events-none select-none px-2 pt-2 opacity-90">
        <div className="w-24 h-24 md:w-32 md:h-32 -ml-8 -mt-8 rounded-full bg-gradient-to-br from-[#7ED957]/40 to-[#478D19]/20 blur-[1px]" />
        <div className="w-28 h-28 md:w-36 md:h-36 -mr-10 -mt-10 rounded-full bg-gradient-to-bl from-[#7ED957]/40 to-[#478D19]/20 blur-[1px]" />
      </div>

      {/* Center Logo & Brand matching image copy 16.png */}
      <div className="flex flex-col items-center text-center px-6 py-2 z-10 animate-pop-in max-w-md mx-auto">
        <div className="w-40 h-40 md:w-48 md:h-48 rounded-full bg-white shadow-xl border-4 border-white flex items-center justify-center p-1.5 animate-float-slow">
          <img
            src="/images/logo.png"
            alt="THE VEGGIES Logo"
            className="w-full h-full object-contain rounded-full"
          />
        </div>

        <h1 className="mt-5 text-4xl md:text-5xl font-black tracking-tight">
          <span className="text-[#3D8B16]">THE </span>
          <span className="text-[#E78A2D]">V</span>
          <span className="text-[#E78A2D]">E</span>
          <span className="text-[#3D8B16]">G</span>
          <span className="text-[#793D82]">G</span>
          <span className="text-[#E78A2D]">I</span>
          <span className="text-[#793D82]">E</span>
          <span className="text-[#E78A2D]">S</span>
        </h1>

        <div className="mt-3 flex items-center justify-center gap-3 w-full max-w-xs">
          <span className="h-[1.5px] flex-1 bg-[#478D19]/50 rounded-full" />
          <p className="text-sm md:text-base italic font-semibold text-[#183D0A] leading-snug">
            Fresh Vegetables
            <br />
            for Homes, Restaurants
            <br />
            &amp; Hotels
          </p>
          <span className="h-[1.5px] flex-1 bg-[#478D19]/50 rounded-full" />
        </div>

        <div className="mt-5 w-44 h-1.5 bg-[#DCE8CF] rounded-full overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-[#478D19] to-[#E78A2D] rounded-full transition-all duration-300"
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>

      {/* Bottom Vegetable Basket + Curved Green Wave */}
      <div className="w-full max-w-xl mx-auto relative pt-2 pointer-events-none select-none">
        <img
          src="/images/hero-basket.jpg"
          alt="Fresh Vegetable Basket"
          className="w-full h-44 md:h-56 object-contain object-bottom relative z-10 mix-blend-multiply"
        />
        <div className="h-4 w-full bg-gradient-to-r from-[#478D19] via-[#6AB823] to-[#28630E]" />
      </div>
    </div>
  );
}
