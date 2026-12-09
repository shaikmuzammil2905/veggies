"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight } from "lucide-react";

const SLIDES = [
  {
    line1: "Farm Fresh",
    line2: "Vegetables",
    subtitle: "Fresh, hygienic and quality vegetables delivered to your doorstep, next day.",
    image: "/images/onboarding-crate.jpg",
  },
  {
    line1: "Quality Produce",
    line2: "Delivered Fresh",
    subtitle:
      "Separate retail (B2C) and wholesale bulk rates (B2B) for restaurants, hotels & caterers.",
    image: "/images/categories/leafy.jpg",
  },
  {
    line1: "Freshness at",
    line2: "Your Doorstep",
    subtitle:
      "Choose your next-day delivery slot, pay securely online, and track your order live.",
    image: "/images/hero-basket.jpg",
  },
];

export default function OnboardingPage() {
  const router = useRouter();
  const [index, setIndex] = useState(0);
  const slide = SLIDES[index];

  const finish = () => {
    if (typeof window !== "undefined") {
      localStorage.setItem("veggies_onboarded", "1");
    }
    router.push("/home");
  };

  const handleNext = () => {
    if (index < SLIDES.length - 1) {
      setIndex((i) => i + 1);
    } else {
      finish();
    }
  };

  return (
    <div className="min-h-screen w-full bg-[radial-gradient(circle_at_center,#FFFFFF_45%,#EAF7D6_100%)] flex flex-col justify-between items-center relative overflow-hidden">
      {/* Subtle Top Corner Leaves */}
      <div className="w-full max-w-md mx-auto flex items-center justify-between px-5 pt-5 z-10">
        <div className="flex items-center gap-2">
          <img
            src="/images/logo.png"
            alt="THE VEGGIES"
            className="w-9 h-9 rounded-full object-contain bg-white border border-[#478D19]/30"
          />
          <span className="font-black text-sm tracking-tight text-[#3D8B16]">
            THE <span className="text-[#E78A2D]">VEGGIES</span>
          </span>
        </div>
        <button
          type="button"
          onClick={finish}
          className="px-3.5 py-1.5 rounded-full bg-white/90 border border-[#DCE8CF] text-xs font-bold text-[#28630E] hover:bg-[#EFF8E5] transition cursor-pointer"
        >
          Skip
        </button>
      </div>

      {/* Main Slide Card matching image copy 2.png */}
      <div
        key={index}
        className="w-full max-w-md mx-auto flex-1 flex flex-col items-center justify-center text-center px-6 py-4 animate-fade-up z-10"
      >
        <div className="relative w-64 h-52 sm:w-72 sm:h-60 flex items-center justify-center">
          <div className="absolute -top-2 left-6 flex gap-1.5">
            <span className="w-1.5 h-5 rounded-full bg-[#F5A623] -rotate-12" />
            <span className="w-1.5 h-6 rounded-full bg-[#F5A623]" />
            <span className="w-1.5 h-5 rounded-full bg-[#F5A623] rotate-12" />
          </div>
          <img
            src={slide.image}
            alt={`${slide.line1} ${slide.line2}`}
            className="w-full h-full object-contain mix-blend-multiply"
          />
        </div>

        <h1 className="mt-4 text-3xl sm:text-4xl font-black leading-tight tracking-tight">
          <span className="block text-[#1E5C0A]">{slide.line1}</span>
          <span className="block text-[#F27A0A]">{slide.line2}</span>
        </h1>

        <p className="mt-3 text-sm sm:text-base text-[#2D3B2D] leading-relaxed max-w-xs">
          {slide.subtitle}
        </p>

        {/* Dots */}
        <div className="flex items-center justify-center gap-2.5 mt-6">
          {SLIDES.map((_, i) => (
            <button
              key={i}
              type="button"
              aria-label={`Slide ${i + 1}`}
              onClick={() => setIndex(i)}
              className={`h-2.5 rounded-full transition-all cursor-pointer ${
                i === index ? "w-7 bg-[#478D19]" : "w-2.5 bg-gray-300 hover:bg-gray-400"
              }`}
            />
          ))}
        </div>

        {/* Get Started / Next Pill Button */}
        <div className="mt-6 w-full space-y-3">
          <button
            type="button"
            onClick={handleNext}
            className="w-full py-3.5 px-6 rounded-full bg-gradient-to-r from-[#4B9B18] to-[#2E730D] hover:brightness-105 active:scale-[0.99] text-white font-bold text-base flex items-center justify-center gap-2 shadow-lg transition cursor-pointer"
          >
            <span>{index === 0 ? "Get Started" : index === SLIDES.length - 1 ? "Get Started" : "Next"}</span>
            <ArrowRight className="w-5 h-5" />
          </button>

          <button
            type="button"
            onClick={finish}
            className="w-full py-2 text-sm font-bold text-[#1B2418] hover:text-[#478D19] transition cursor-pointer"
          >
            Skip
          </button>
        </div>
      </div>

      {/* Bottom Green Wave */}
      <div className="w-full h-6 bg-gradient-to-r from-[#478D19] via-[#7BC12B] to-[#28630E] rounded-t-[100%]" />
    </div>
  );
}
