"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle2, ChevronLeft, ChevronRight, ShieldCheck, Truck } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { ProductCard, ProductCardItem } from "@/components/ProductCard";
import { RevealOnScroll } from "@/components/RevealOnScroll";
import { useApp } from "@/components/AppProvider";
import { FALLBACK_CATEGORIES, FALLBACK_PRODUCTS } from "@/lib/fallback-catalog";

interface CategoryItem {
  id: string;
  name: string;
  slug: string;
  imageUrl: string;
  _count: { products: number };
}

const HERO_SLIDES = [
  {
    id: "slide-1",
    badge: "Farm-to-Kitchen Freshness",
    titleTop: "Fresh Today,",
    titleBottom: "Delivered Tomorrow.",
    subtitle: "Farm-fresh vegetables for your home, restaurant, hotel and catering needs.",
    ctaLabel: "Order Now",
    ctaHref: "/categories",
    secondaryLabel: "B2B Bulk Account",
    secondaryHref: "/register?type=B2B",
    image: "/images/hero-bg.png",
    mobileImage: "/images/hero-bg.png",
    active: true,
    order: 1,
  },
  {
    id: "slide-2",
    badge: "B2B Wholesale & B2C Retail",
    titleTop: "Wholesale B2B,",
    titleBottom: "Retail B2C Rates.",
    subtitle: "Dedicated bulk pricing for restaurants & hotels with next-day morning delivery.",
    ctaLabel: "Explore Catalogue",
    ctaHref: "/search",
    secondaryLabel: "View Categories",
    secondaryHref: "/categories",
    image: "/images/hero-bg-2.png",
    mobileImage: "/images/hero-bg-2.png",
    active: true,
    order: 2,
  },
  {
    id: "slide-3",
    badge: "Triple-Sorted Produce",
    titleTop: "Hand-Sorted,",
    titleBottom: "Quality Assured.",
    subtitle: "Hygienic farm produce packed fresh every evening for early morning arrival.",
    ctaLabel: "Shop Leafy Greens",
    ctaHref: "/categories/leafy-vegetables",
    secondaryLabel: "Track Order",
    secondaryHref: "/orders",
    image: "/images/hero-bg-3.png",
    mobileImage: "/images/hero-bg-3.png",
    active: true,
    order: 3,
  },
  {
    id: "slide-4",
    badge: "Next-Day Morning Slots",
    titleTop: "Direct From Farms,",
    titleBottom: "Zero Middlemen.",
    subtitle: "Crisp, chemical-safe vegetables delivered to your doorstep or kitchen dock.",
    ctaLabel: "Browse Specials",
    ctaHref: "/categories/exotic-vegetables",
    secondaryLabel: "My Account",
    secondaryHref: "/account",
    image: "/images/splash-bottom.png",
    mobileImage: "/images/splash-bottom.png",
    active: true,
    order: 4,
  },
].filter((s) => s.active).sort((a, b) => a.order - b.order);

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
  const [categories, setCategories] = useState<CategoryItem[]>(FALLBACK_CATEGORIES);
  const [featured, setFeatured] = useState<ProductCardItem[]>(
    FALLBACK_PRODUCTS.filter((p) => p.isFeatured).slice(0, 6)
  );
  const [bestSellers, setBestSellers] = useState<ProductCardItem[]>(
    FALLBACK_PRODUCTS.filter((p) => p.isBestSeller).slice(0, 6)
  );
  const [specials, setSpecials] = useState<ProductCardItem[]>(
    FALLBACK_PRODUCTS.filter((p) => p.isTodaySpecial).slice(0, 4)
  );
  const [freshArrivals, setFreshArrivals] = useState<ProductCardItem[]>(
    FALLBACK_PRODUCTS.filter((p) => p.isFreshArrival).slice(0, 4)
  );
  const [heroIdx, setHeroIdx] = useState(0);
  const [touchStartX, setTouchStartX] = useState<number | null>(null);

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
        if (catRes.categories?.length) setCategories(catRes.categories);
        const all: (ProductCardItem & {
          isFeatured?: boolean;
          isBestSeller?: boolean;
          isTodaySpecial?: boolean;
          isFreshArrival?: boolean;
        })[] = prodRes.products || [];
        if (all.length > 0) {
          setFeatured(all.filter((p) => p.isFeatured).slice(0, 6));
          setBestSellers(all.filter((p) => p.isBestSeller).slice(0, 6));
          setSpecials(all.filter((p) => p.isTodaySpecial).slice(0, 4));
          setFreshArrivals(all.filter((p) => p.isFreshArrival).slice(0, 4));
        }
      })
      .catch(() => {});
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

      {/* Bright Dynamic 4-Banner Hero Slider with Subtle Readability Patch & Mobile Swipe */}
      <section
        onTouchStart={(e) => setTouchStartX(e.touches[0].clientX)}
        onTouchEnd={(e) => {
          if (touchStartX === null) return;
          const diff = touchStartX - e.changedTouches[0].clientX;
          if (diff > 45) setHeroIdx((i) => (i + 1) % HERO_SLIDES.length);
          if (diff < -45) setHeroIdx((i) => (i - 1 + HERO_SLIDES.length) % HERO_SLIDES.length);
          setTouchStartX(null);
        }}
        className="relative rounded-3xl bg-[#EFF8E5] border border-[#DCE8CF] p-4 sm:p-6 md:p-10 shadow-sm overflow-hidden"
      >
        <img
          key={`img-${heroIdx}`}
          src={activeHero.image}
          alt={`${activeHero.titleTop} ${activeHero.titleBottom}`}
          onError={(e) => {
            e.currentTarget.src = "/images/hero-bg.png";
          }}
          className="absolute inset-0 w-full h-full object-cover object-right pointer-events-none select-none transition-opacity duration-500"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-white/75 via-white/35 to-transparent pointer-events-none" />

        <div
          key={heroIdx}
          className="relative z-10 flex flex-col justify-center min-h-[220px] md:min-h-[270px] max-w-xl animate-fade-up"
        >
          {/* Intentional Subtle Translucent Readability Patch */}
          <div className="rounded-3xl bg-white/78 backdrop-blur-md border border-white/80 p-5 md:p-7 shadow-sm">
            <span className="inline-block px-3 py-1 rounded-full bg-[#EFF8E5] text-[#28630E] text-[11px] font-extrabold uppercase tracking-wider mb-2.5">
              {activeHero.badge}
            </span>
            <h1 className="text-2xl sm:text-4xl md:text-5xl font-black leading-[1.1] tracking-tight">
              <span className="block text-[#1E5C0A]">{activeHero.titleTop}</span>
              <span className="block text-[#F27A0A]">{activeHero.titleBottom}</span>
            </h1>
            <p className="mt-2.5 text-xs sm:text-sm md:text-base text-[#1B2418] font-medium leading-relaxed max-w-md">
              {activeHero.subtitle}
            </p>
            <div className="mt-4 flex flex-wrap items-center gap-2.5">
              <Link
                href={activeHero.ctaHref}
                className="inline-flex items-center gap-2 px-5 sm:px-6 py-2.5 sm:py-3 rounded-full bg-gradient-to-r from-[#4B9B18] to-[#2E730D] hover:brightness-105 text-white font-bold text-xs sm:text-sm shadow-md transition"
              >
                <span>{activeHero.ctaLabel}</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              {!user && (
                <Link
                  href={activeHero.secondaryHref}
                  className="inline-flex items-center gap-2 px-4 sm:px-5 py-2.5 sm:py-3 rounded-full bg-white border border-[#478D19]/35 text-[#28630E] font-bold text-xs sm:text-sm hover:bg-[#EFF8E5] transition"
                >
                  {activeHero.secondaryLabel}
                </Link>
              )}
            </div>
          </div>
        </div>

        {/* Slider Controls + Dots */}
        <div className="relative z-10 flex items-center justify-between mt-4">
          <button
            type="button"
            aria-label="Previous slide"
            onClick={() => setHeroIdx((i) => (i - 1 + HERO_SLIDES.length) % HERO_SLIDES.length)}
            className="w-8 h-8 rounded-full bg-white/85 hover:bg-white border border-[#DCE8CF] flex items-center justify-center text-[#28630E] shadow-2xs cursor-pointer"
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
            className="w-8 h-8 rounded-full bg-white/85 hover:bg-white border border-[#DCE8CF] flex items-center justify-center text-[#28630E] shadow-2xs cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </section>

      {/* Shop by Category — renders instantly */}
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
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 md:gap-4">
          {featured.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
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
      <RevealOnScroll className="mt-10 rounded-3xl bg-white/90 border border-[#E5EEDB] p-5 md:p-8 shadow-xs">
        <h2 className="text-lg md:text-xl font-extrabold text-[#1B2418] text-center mb-6">
          Why Choose THE VEGGIES?
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <div className="flex items-start gap-3.5 p-4 rounded-2xl bg-[#FAFCF7] border border-[#E5EEDB]">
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
          <div className="flex items-start gap-3.5 p-4 rounded-2xl bg-[#FAFCF7] border border-[#E5EEDB]">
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
          <div className="flex items-start gap-3.5 p-4 rounded-2xl bg-[#FAFCF7] border border-[#E5EEDB]">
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
