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
    <div className="min-h-screen bg-white flex flex-col justify-between items-center px-6 py-8 max-w-md mx-auto">
      <div className="w-full flex items-center justify-between">
        <div className="flex items-center gap-2">
          <img src="/images/logo.png" alt="THE VEGGIES" className="w-8 h-8 rounded-full" />
          <span className="font-extrabold text-sm text-[#478D19]">THE VEGGIES</span>
        </div>
        <button
          type="button"
          onClick={finish}
          className="text-sm font-semibold text-gray-500 hover:text-[#478D19]"
        >
          Skip
        </button>
      </div>

      {/* Slide Content */}
      <div className="flex-1 flex flex-col items-center justify-center text-center my-6">
        <span className="px-3 py-1 rounded-full bg-[#EFF8E5] text-[#28630E] text-xs font-bold mb-5">
          {slide.badge}
        </span>
        <div className="w-64 h-64 rounded-3xl bg-[#FAFCF7] border border-[#E5EEDB] flex items-center justify-center p-4 shadow-sm">
          <img
            src={slide.image}
            alt={slide.title}
            className="w-full h-full object-contain"
          />
        </div>
        <h1 className="mt-7 text-2xl md:text-3xl font-extrabold text-[#222222] leading-tight">
          {slide.title}
        </h1>
        <p className="mt-3 text-sm text-gray-600 leading-relaxed max-w-xs">
          {slide.subtitle}
        </p>

        {/* Dots */}
        <div className="flex items-center gap-2 mt-6">
          {SLIDES.map((_, i) => (
            <button
              key={i}
              type="button"
              aria-label={`Slide ${i + 1}`}
              onClick={() => setIndex(i)}
              className={`h-2 rounded-full transition-all ${
                i === index ? "w-6 bg-[#478D19]" : "w-2 bg-gray-300"
              }`}
            />
          ))}
        </div>
      </div>

      {/* Bottom Actions */}
      <div className="w-full space-y-3">
        <button
          type="button"
          onClick={handleNext}
          className="w-full py-3.5 rounded-2xl bg-[#478D19] hover:bg-[#28630E] text-white font-bold text-base flex items-center justify-center gap-2 shadow-md transition"
        >
          <span>{index === SLIDES.length - 1 ? "Get Started" : "Next"}</span>
          <ArrowRight className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={finish}
          className="w-full py-2.5 text-sm font-medium text-gray-500 hover:text-[#222222]"
        >
          Skip
        </button>
      </div>
    </div>
  );
}
