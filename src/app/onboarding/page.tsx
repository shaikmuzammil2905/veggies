"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight } from "lucide-react";

const SLIDES = [
  {
    title: "Farm Fresh Vegetables",
    subtitle: "Fresh, hygienic and quality vegetables delivered to your doorstep, next day.",
    image: "/images/veg-basket.svg",
    badge: "Harvested Daily",
  },
  {
    title: "Quality Vegetables Delivered Fresh",
    subtitle:
      "Separate retail (B2C) and wholesale bulk rates (B2B) for restaurants, hotels & caterers.",
    image: "/images/categories/leafy.svg",
    badge: "B2C & B2B Pricing",
  },
  {
    title: "Freshness at Your Doorstep",
    subtitle:
      "Choose your morning delivery slot, pay securely online, and track your order live.",
    image: "/images/categories/exotic.svg",
    badge: "Next-Day Morning Delivery",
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
    <div className="min-h-screen w-full bg-[#FAFCF7] flex items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-md bg-white rounded-3xl border border-[#E5EEDB] shadow-lg px-6 py-7 flex flex-col justify-between min-h-[600px]">
        {/* Top Bar */}
        <div className="w-full flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <img
              src="/images/logo.png"
              alt="THE VEGGIES"
              className="w-9 h-9 rounded-full object-contain border border-[#478D19]/25 bg-white shrink-0"
            />
            <span className="font-extrabold text-sm tracking-tight text-[#478D19]">
              THE <span className="text-[#E78A2D]">VEGGIES</span>
            </span>
          </div>
          <button
            type="button"
            onClick={finish}
            className="px-3.5 py-1.5 rounded-full text-xs font-bold text-[#28630E] bg-[#EFF8E5] hover:bg-[#E1F3CE] transition cursor-pointer"
          >
            Skip
          </button>
        </div>

        {/* Slide Content */}
        <div className="flex-1 flex flex-col items-center justify-center text-center my-6">
          <span className="inline-block px-3.5 py-1 rounded-full bg-[#EFF8E5] text-[#28630E] text-xs font-bold mb-5">
            {slide.badge}
          </span>
          <div className="w-56 h-48 sm:w-64 sm:h-56 rounded-3xl bg-[#FAFCF7] border border-[#E5EEDB] flex items-center justify-center p-4 shadow-xs overflow-hidden">
            <img
              src={slide.image}
              alt={slide.title}
              className="w-full h-full object-contain"
            />
          </div>
          <h1 className="mt-6 text-2xl sm:text-3xl font-extrabold text-[#222222] leading-tight">
            {slide.title}
          </h1>
          <p className="mt-2.5 text-sm text-gray-600 leading-relaxed max-w-xs mx-auto">
            {slide.subtitle}
          </p>

          {/* Pagination Dots */}
          <div className="flex items-center justify-center gap-2 mt-6">
            {SLIDES.map((_, i) => (
              <button
                key={i}
                type="button"
                aria-label={`Slide ${i + 1}`}
                onClick={() => setIndex(i)}
                className={`h-2 rounded-full transition-all cursor-pointer ${
                  i === index ? "w-6 bg-[#478D19]" : "w-2 bg-gray-300 hover:bg-gray-400"
                }`}
              />
            ))}
          </div>
        </div>

        {/* Bottom Actions */}
        <div className="w-full flex flex-col gap-3 pt-2">
          <button
            type="button"
            onClick={handleNext}
            className="w-full py-3.5 px-5 rounded-2xl bg-[#478D19] hover:bg-[#28630E] active:scale-[0.99] text-white font-bold text-base flex items-center justify-center gap-2 shadow-md transition cursor-pointer"
          >
            <span>{index === SLIDES.length - 1 ? "Get Started" : "Next"}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={finish}
            className="w-full py-2.5 px-4 rounded-2xl border border-[#DCE8CF] bg-white hover:bg-[#FAFCF7] text-sm font-semibold text-gray-600 hover:text-[#222222] transition cursor-pointer"
          >
            Skip to Store
          </button>
        </div>
      </div>
    </div>
  );
}
