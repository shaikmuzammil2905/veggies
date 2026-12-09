"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { AppShell } from "@/components/AppShell";

interface CategoryItem {
  id: string;
  name: string;
  slug: string;
  description?: string | null;
  imageUrl: string;
  _count: { products: number };
}

export default function CategoriesPage() {
  const router = useRouter();
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/categories", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => setCategories(d.categories || []))
      .finally(() => setLoading(false));
  }, []);

  return (
    <AppShell hideMobileSearch>
      <div className="max-w-3xl mx-auto">
        <div className="flex items-center justify-between mb-5">
          <button
            type="button"
            onClick={() => router.back()}
            className="w-9 h-9 rounded-xl bg-white border border-[#E5EEDB] flex items-center justify-center hover:bg-[#EFF8E5] cursor-pointer"
          >
            <ChevronLeft className="w-5 h-5 text-[#1B2418]" />
          </button>
          <h1 className="text-xl md:text-2xl font-extrabold text-[#1E5C0A]">Categories</h1>
          <div className="w-9" />
        </div>

        {loading ? (
          <div className="space-y-3">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <div key={n} className="h-24 rounded-2xl bg-gray-100 animate-pulse" />
            ))}
          </div>
        ) : categories.length === 0 ? (
          <div className="text-center py-12 bg-white rounded-3xl border border-[#E5EEDB]">
            <p className="text-gray-500 text-sm">No categories available yet.</p>
          </div>
        ) : (
          <div className="space-y-3 animate-fade-up">
            {categories.map((cat) => (
              <Link
                key={cat.id}
                href={`/categories/${cat.slug}`}
                className="bg-white rounded-2xl border border-[#DCE8CF] px-4 py-3.5 flex items-center justify-between gap-4 shadow-xs hover:shadow-md hover:border-[#478D19] transition group"
              >
                <div className="flex items-center gap-4">
                  <div className="w-20 h-16 rounded-xl bg-[#FAFCF7] flex items-center justify-center overflow-hidden shrink-0">
                    <img
                      src={cat.imageUrl}
                      alt={cat.name}
                      className="w-full h-full object-contain group-hover:scale-105 transition"
                    />
                  </div>
                  <div>
                    <h2 className="font-extrabold text-base md:text-lg text-[#1E5C0A]">
                      {cat.name}
                    </h2>
                    <p className="text-xs md:text-sm text-gray-500 mt-0.5">
                      ({cat._count?.products || 0} items)
                    </p>
                  </div>
                </div>
                <ChevronRight className="w-5 h-5 text-[#478D19] group-hover:translate-x-0.5 transition" />
              </Link>
            ))}
          </div>
        )}
      </div>
    </AppShell>
  );
}
