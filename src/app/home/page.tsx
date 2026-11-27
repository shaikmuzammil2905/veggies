"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle2, Leaf, ShieldCheck, Truck } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { ProductCard, ProductCardItem } from "@/components/ProductCard";
import { useApp } from "@/components/AppProvider";

interface CategoryItem {
  id: string;
  name: string;
  slug: string;
  imageUrl: string;
  _count: { products: number };
}

export default function HomePage() {
  const { user } = useApp();
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [featured, setFeatured] = useState<ProductCardItem[]>([]);
  const [bestSellers, setBestSellers] = useState<ProductCardItem[]>([]);
  const [specials, setSpecials] = useState<ProductCardItem[]>([]);
  const [freshArrivals, setFreshArrivals] = useState<ProductCardItem[]>([]);
  const [heroTitle, setHeroTitle] = useState("Fresh Today, Delivered Tomorrow.");
  const [heroSubtitle, setHeroSubtitle] = useState(
    "Farm-fresh vegetables for your home, restaurant, hotel and catering needs."
  );
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      fetch("/api/categories").then((r) => r.json()),
      fetch("/api/products").then((r) => r.json()),
      fetch("/api/store/config").then((r) => r.json()),
    ])
      .then(([catRes, prodRes, cfgRes]) => {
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
        if (cfgRes.settings?.heroTitle) setHeroTitle(cfgRes.settings.heroTitle);
        if (cfgRes.settings?.heroSubtitle) setHeroSubtitle(cfgRes.settings.heroSubtitle);
      })
      .finally(() => setLoading(false));
  }, [user]);

  return (
    <AppShell>
      {/* Account Status Banner for B2B */}
      {user?.accountType === "B2B" && (
        <div
          className={`mb-4 rounded-2xl px-4 py-3 text-xs md:text-sm font-medium flex items-center justify-between ${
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

      {/* Hero Section matching mobile & desktop reference */}
      <section className="rounded-3xl bg-gradient-to-br from-[#EFF8E5] via-[#F7FBF1] to-[#E2F3D1] border border-[#DCE8CF] p-5 md:p-10 flex flex-col md:flex-row items-center justify-between gap-6 shadow-xs overflow-hidden">
        <div className="max-w-xl">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white text-[#478D19] text-xs font-bold shadow-xs mb-3">
            <Leaf className="w-3.5 h-3.5" /> Next-Day Morning Delivery
          </span>
          <h1 className="text-2xl sm:text-3xl md:text-5xl font-black text-[#28630E] leading-tight">
            {heroTitle}
          </h1>
          <p className="mt-2.5 text-sm md:text-base text-gray-700 leading-relaxed max-w-md">
            {heroSubtitle}
          </p>
          <div className="mt-5 flex flex-wrap items-center gap-3">
            <Link
              href="/categories"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-[#478D19] hover:bg-[#28630E] text-white font-bold text-sm shadow-md transition"
            >
              <span>Order Now</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
            {!user && (
              <Link
                href="/register?type=B2B"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-white border border-[#478D19]/30 text-[#28630E] font-bold text-sm hover:bg-[#EFF8E5] transition"
              >
                B2B Bulk Account
              </Link>
            )}
          </div>
        </div>
        <div className="w-full md:w-[380px] shrink-0">
          <img
            src="/images/veg-basket.svg"
            alt="Farm Fresh Vegetables Basket"
            className="w-full h-44 md:h-60 object-contain"
          />
        </div>
      </section>

      {/* Shop by Category */}
      <section className="mt-7">
        <div className="flex items-center justify-between mb-3.5">
          <h2 className="text-lg md:text-xl font-extrabold text-[#222222]">
            Shop by Category
          </h2>
          <Link
            href="/categories"
            className="text-xs md:text-sm font-bold text-[#478D19] flex items-center gap-1 hover:underline"
          >
            View All <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
        <div className="grid grid-cols-3 md:grid-cols-6 gap-3 md:gap-4">
          {categories.map((cat) => (
            <Link
              key={cat.id}
              href={`/categories/${cat.slug}`}
              className="bg-white rounded-2xl border border-[#E5EEDB] p-2.5 md:p-3.5 flex flex-col items-center text-center shadow-xs hover:shadow-md hover:border-[#478D19]/40 transition group"
            >
              <div className="w-16 h-16 md:w-20 md:h-20 rounded-xl bg-[#FAFCF7] flex items-center justify-center overflow-hidden">
                <img
                  src={cat.imageUrl}
                  alt={cat.name}
                  className="w-full h-full object-contain group-hover:scale-105 transition"
                />
              </div>
              <span className="mt-2 text-xs md:text-sm font-bold text-[#222222] leading-tight line-clamp-2">
                {cat.name}
              </span>
              <span className="text-[11px] text-gray-500 mt-0.5">
                {cat._count?.products || 0} items
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* Featured Products */}
      <section className="mt-8">
        <div className="flex items-center justify-between mb-3.5">
          <h2 className="text-lg md:text-xl font-extrabold text-[#222222]">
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
              <div key={n} className="h-60 rounded-2xl bg-gray-100 animate-pulse" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 md:gap-4">
            {featured.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        )}
      </section>

      {/* Today's Specials & Best Sellers */}
      {specials.length > 0 && (
        <section className="mt-8">
          <div className="flex items-center justify-between mb-3.5">
            <div className="flex items-center gap-2">
              <h2 className="text-lg md:text-xl font-extrabold text-[#222222]">
                Today&apos;s Specials
              </h2>
              <span className="px-2 py-0.5 rounded-full bg-[#E78A2D]/15 text-[#E78A2D] text-[11px] font-bold">
                Fresh Pick
              </span>
            </div>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 md:gap-4">
            {specials.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}

      {bestSellers.length > 0 && (
        <section className="mt-8">
          <h2 className="text-lg md:text-xl font-extrabold text-[#222222] mb-3.5">
            Best Sellers
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 md:gap-4">
            {bestSellers.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}

      {freshArrivals.length > 0 && (
        <section className="mt-8">
          <h2 className="text-lg md:text-xl font-extrabold text-[#222222] mb-3.5">
            Fresh Arrivals
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 md:gap-4">
            {freshArrivals.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}

      {/* Why Choose THE VEGGIES */}
      <section className="mt-10 rounded-3xl bg-white border border-[#E5EEDB] p-5 md:p-8">
        <h2 className="text-lg md:text-xl font-extrabold text-[#222222] text-center mb-6">
          Why Choose THE VEGGIES?
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <div className="flex items-start gap-3.5 p-4 rounded-2xl bg-[#FAFCF7]">
            <div className="w-10 h-10 rounded-xl bg-[#EFF8E5] text-[#478D19] flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-sm text-[#222222]">Farm-to-Kitchen Quality</h3>
              <p className="text-xs text-gray-600 mt-1">
                Hand-sorted, chemical-safe produce sourced directly from trusted local farms.
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3.5 p-4 rounded-2xl bg-[#FAFCF7]">
            <div className="w-10 h-10 rounded-xl bg-[#EFF8E5] text-[#478D19] flex items-center justify-center shrink-0">
              <Truck className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-sm text-[#222222]">Guaranteed Next-Day Delivery</h3>
              <p className="text-xs text-gray-600 mt-1">
                Order today and receive fresh crates at your home or restaurant dock tomorrow.
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3.5 p-4 rounded-2xl bg-[#FAFCF7]">
            <div className="w-10 h-10 rounded-xl bg-[#EFF8E5] text-[#478D19] flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-sm text-[#222222]">Transparent B2C &amp; B2B Rates</h3>
              <p className="text-xs text-gray-600 mt-1">
                Fair retail pricing for homes and dedicated wholesale tiers for hotels &amp; caterers.
              </p>
            </div>
          </div>
        </div>
      </section>
    </AppShell>
  );
}
