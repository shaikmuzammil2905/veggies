"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle2, ChevronLeft, ChevronRight, ShieldCheck, Truck } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { ProductCard, ProductCardItem } from "@/components/ProductCard";
import { RevealOnScroll } from "@/components/RevealOnScroll";
import { useApp } from "@/components/AppProvider";

interface CategoryItem {
  id: string;
  name: string;
  slug: string;
  imageUrl: string;
  _count: { products: number };
}

const HERO_SLIDES = [
  {
    titleTop: "Fresh Today,",
    titleBottom: "Delivered Tomorrow.",
    subtitle: "Farm-fresh vegetables for your home, restaurant, hotel and catering needs.",
    image: "/images/hero-bg.png",
    isFullBg: true,
    bg: "bg-[#EFF8E5]",
  },
  {
    titleTop: "Wholesale B2B,",
    titleBottom: "Retail B2C Rates.",
    subtitle: "Dedicated bulk pricing for restaurants & hotels with next-day morning delivery.",
    image: "/images/onboarding-crate.jpg",
    isFullBg: false,
    bg: "bg-[radial-gradient(circle_at_top_right,#FFE8CC_0%,#FFF7ED_55%,#FFFFFF_100%)]",
  },
  {
    titleTop: "Hand-Sorted,",
    titleBottom: "Quality Assured.",
    subtitle: "Hygienic farm produce packed fresh every evening for early morning arrival.",
    image: "/images/hero-basket.jpg",
    isFullBg: false,
    bg: "bg-[radial-gradient(circle_at_top_right,#DDF4BD_0%,#F6FCEB_55%,#FFFFFF_100%)]",
  },
];

const PASTEL_BG = [
  "bg-[#FAFDF4]",
  "bg-[#FFF4EE]",
  "bg-[#F3FAEB]",
  "bg-[#F7F3FB]",
  "bg-[#FFFBEB]",
  "bg-[#FAF8F2]",
];

export default function HomePage() {
  const { user } = useApp();
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [featured, setFeatured] = useState<ProductCardItem[]>([]);
  const [bestSellers, setBestSellers] = useState<ProductCardItem[]>([]);
  const [specials, setSpecials] = useState<ProductCardItem[]>([]);
  const [freshArrivals, setFreshArrivals] = useState<ProductCardItem[]>([]);
  const [heroIdx, setHeroIdx] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const timer = setInterval(() => {
      setHeroIdx((i) => (i + 1) % HERO_SLIDES.length);
    }, 4500);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    Promise.all([
      fetch("/api/categories").then((r) => r.json()),
      fetch("/api/products").then((r) => r.json()),
    ])
      .then(([catRes, prodRes]) => {
        setCategories(catRes.categories || []);
        const all: (ProductCardItem & {
          isFeatured?: boolean;
          isBestSeller?: boolean;
          isTodaySpecial?: boolean;
          isFreshArrival?: boolean;
        })[] = prodRes.products || [];
        setFeatured(all.filter((p) => p.isFeatured).slice(0, 6));
        setBestSellers(all.filter((p) => p.isBestSeller).slice(0, 6));
        setSpecials(all.filter((p) => p.isTodaySpecial).slice(0, 4));
        setFreshArrivals(all.filter((p) => p.isFreshArrival).slice(0, 4));
      })
      .finally(() => setLoading(false));
  }, [user]);

  const activeHero = HERO_SLIDES[heroIdx];

  return (
    <AppShell>
      {/* Account Status Banner for B2B */}
      {user?.accountType === "B2B" && (
        <div
          className={`mb-4 rounded-2xl px-4 py-3 text-xs md:text-sm font-medium flex items-center justify-between animate-fade-up ${
            user.businessStatus === "APPROVED"
              ? "bg-[#EFF8E5] text-[#28630E] border border-[#478D19]/30"
              : "bg-amber-50 text-amber-800 border border-amber-200"
          }`}
        >
          <span>
            {user.businessStatus === "APPROVED"
              ? `B2B Wholesale Pricing Active (${user.businessProfile?.businessName || user.name})`
              : `Your B2B account (${user.businessProfile?.businessName || user.name}) is ${user.businessStatus}. Wholesale rates unlock once approved by Admin.`}
          </span>
          <Link href="/account/business" className="font-bold underline shrink-0 ml-3">
            View Details
          </Link>
        </div>
      )}

      {/* Bright Dynamic Multi-Image Hero Slider matching image copy 6.png & image copy 17.png */}
      <section
        className={`relative rounded-3xl ${activeHero.bg} border border-[#DCE8CF] p-5 md:p-10 shadow-sm overflow-hidden transition-all duration-500`}
      >
        {activeHero.isFullBg && (
          <>
            <img
              src={activeHero.image}
              alt="Fresh Vegetables Hero Banner"
              className="absolute inset-0 w-full h-full object-cover object-right pointer-events-none select-none"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-white/90 via-white/65 to-transparent md:from-white/85 md:via-white/45 md:to-transparent pointer-events-none" />
          </>
        )}

        <div
          key={heroIdx}
          className="relative z-10 flex flex-col md:flex-row items-center justify-between gap-6 animate-fade-up min-h-[210px] md:min-h-[250px]"
        >
          <div className="max-w-xl">
            <h1 className="text-3xl sm:text-4xl md:text-5xl font-black leading-[1.1] tracking-tight">
              <span className="block text-[#1E5C0A]">{activeHero.titleTop}</span>
              <span className="block text-[#F27A0A]">{activeHero.titleBottom}</span>
            </h1>
            <p className="mt-3 text-sm md:text-base text-[#1B2418] font-medium leading-relaxed max-w-md">
              {activeHero.subtitle}
            </p>
            <div className="mt-5 flex flex-wrap items-center gap-3">
              <Link
                href="/categories"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-gradient-to-r from-[#4B9B18] to-[#2E730D] hover:brightness-105 text-white font-bold text-sm shadow-md transition"
              >
                <span>Order Now</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              {!user && (
                <Link
                  href="/register?type=B2B"
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-full bg-white/95 border border-[#478D19]/30 text-[#28630E] font-bold text-sm hover:bg-[#EFF8E5] transition"
                >
                  B2B Bulk Account
                </Link>
              )}
            </div>
          </div>

          {!activeHero.isFullBg && (
            <div className="w-full md:w-[360px] shrink-0">
              <img
                src={activeHero.image}
                alt={`${activeHero.titleTop} ${activeHero.titleBottom}`}
                className="w-full h-44 md:h-60 object-contain mix-blend-multiply"
              />
            </div>
          )}
        </div>

        {/* Slider Controls + Dots */}
        <div className="relative z-10 flex items-center justify-between mt-4">
          <button
            type="button"
            aria-label="Previous slide"
            onClick={() => setHeroIdx((i) => (i - 1 + HERO_SLIDES.length) % HERO_SLIDES.length)}
            className="w-8 h-8 rounded-full bg-white/80 hover:bg-white border border-[#DCE8CF] flex items-center justify-center text-[#28630E] shadow-2xs cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          <div className="flex items-center justify-center gap-2">
            {HERO_SLIDES.map((_, i) => (
              <button
                key={i}
                type="button"
                aria-label={`Banner ${i + 1}`}
                onClick={() => setHeroIdx(i)}
                className={`h-2 rounded-full transition-all cursor-pointer ${
                  i === heroIdx ? "w-6 bg-[#478D19]" : "w-2 bg-gray-300"
                }`}
              />
            ))}
          </div>

          <button
            type="button"
            aria-label="Next slide"
            onClick={() => setHeroIdx((i) => (i + 1) % HERO_SLIDES.length)}
            className="w-8 h-8 rounded-full bg-white/80 hover:bg-white border border-[#DCE8CF] flex items-center justify-center text-[#28630E] shadow-2xs cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </section>

      {/* Shop by Category matching image copy 6.png */}
      <RevealOnScroll className="mt-7">
        <div className="flex items-center justify-between mb-3.5">
          <h2 className="text-lg md:text-xl font-extrabold text-[#1B2418]">
            Shop by Category
          </h2>
          <Link
            href="/categories"
            className="text-xs md:text-sm font-bold text-[#1B2418] hover:text-[#478D19] flex items-center gap-1"
          >
            View All <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
        <div className="grid grid-cols-3 md:grid-cols-6 gap-3 md:gap-4">
          {categories.map((cat, idx) => (
            <Link
              key={cat.id}
              href={`/categories/${cat.slug}`}
              className={`${PASTEL_BG[idx % PASTEL_BG.length]} rounded-2xl border border-[#E5EEDB] p-2.5 md:p-3.5 flex flex-col items-center text-center shadow-xs hover:shadow-md hover:-translate-y-0.5 transition group`}
            >
              <div className="w-16 h-16 md:w-20 md:h-20 rounded-xl flex items-center justify-center overflow-hidden">
                <img
                  src={cat.imageUrl}
                  alt={cat.name}
                  className="w-full h-full object-contain mix-blend-multiply group-hover:scale-105 transition"
                />
              </div>
              <span className="mt-2 text-xs md:text-sm font-bold text-[#1B2418] leading-tight line-clamp-2">
                {cat.name}
              </span>
            </Link>
          ))}
        </div>
      </RevealOnScroll>

      {/* Featured Products */}
      <RevealOnScroll className="mt-8" delayMs={60}>
        <div className="flex items-center justify-between mb-3.5">
          <h2 className="text-lg md:text-xl font-extrabold text-[#1B2418]">
            Featured Vegetables
          </h2>
          <Link
            href="/search"
            className="text-xs md:text-sm font-bold text-[#478D19] flex items-center gap-1 hover:underline"
          >
            Browse All <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
        {loading ? (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3 md:gap-4">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <div key={n} className="h-60 rounded-3xl bg-gray-100 animate-pulse" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 md:gap-4">
            {featured.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        )}
      </RevealOnScroll>

      {/* Today's Specials */}
      {specials.length > 0 && (
        <RevealOnScroll className="mt-8" delayMs={80}>
          <div className="flex items-center gap-2 mb-3.5">
            <h2 className="text-lg md:text-xl font-extrabold text-[#1B2418]">
              Today&apos;s Specials
            </h2>
            <span className="px-2.5 py-0.5 rounded-full bg-[#E78A2D]/15 text-[#E78A2D] text-[11px] font-bold">
              Fresh Pick
            </span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 md:gap-4">
            {specials.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </RevealOnScroll>
      )}

      {/* Best Sellers */}
      {bestSellers.length > 0 && (
        <RevealOnScroll className="mt-8" delayMs={100}>
          <h2 className="text-lg md:text-xl font-extrabold text-[#1B2418] mb-3.5">
            Best Sellers
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 md:gap-4">
            {bestSellers.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </RevealOnScroll>
      )}

      {/* Fresh Arrivals */}
      {freshArrivals.length > 0 && (
        <RevealOnScroll className="mt-8" delayMs={120}>
          <h2 className="text-lg md:text-xl font-extrabold text-[#1B2418] mb-3.5">
            Fresh Arrivals
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 md:gap-4">
            {freshArrivals.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </RevealOnScroll>
      )}

      {/* Why Choose THE VEGGIES */}
      <RevealOnScroll className="mt-10 rounded-3xl bg-[#FAFCF7] border border-[#E5EEDB] p-5 md:p-8">
        <h2 className="text-lg md:text-xl font-extrabold text-[#1B2418] text-center mb-6">
          Why Choose THE VEGGIES?
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <div className="flex items-start gap-3.5 p-4 rounded-2xl bg-white border border-[#E5EEDB]">
            <div className="w-10 h-10 rounded-xl bg-[#EFF8E5] text-[#478D19] flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-sm text-[#1B2418]">Farm-to-Kitchen Quality</h3>
              <p className="text-xs text-gray-600 mt-1">
                Hand-sorted, chemical-safe produce sourced directly from trusted local farms.
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3.5 p-4 rounded-2xl bg-white border border-[#E5EEDB]">
            <div className="w-10 h-10 rounded-xl bg-[#EFF8E5] text-[#478D19] flex items-center justify-center shrink-0">
              <Truck className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-sm text-[#1B2418]">Guaranteed Next-Day Delivery</h3>
              <p className="text-xs text-gray-600 mt-1">
                Order today and receive fresh crates at your home or restaurant dock tomorrow.
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3.5 p-4 rounded-2xl bg-white border border-[#E5EEDB]">
            <div className="w-10 h-10 rounded-xl bg-[#EFF8E5] text-[#478D19] flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-sm text-[#1B2418]">Transparent B2C &amp; B2B Rates</h3>
              <p className="text-xs text-gray-600 mt-1">
                Fair retail pricing for homes and dedicated wholesale tiers for hotels &amp; caterers.
              </p>
            </div>
          </div>
        </div>
      </RevealOnScroll>
    </AppShell>
  );
}
