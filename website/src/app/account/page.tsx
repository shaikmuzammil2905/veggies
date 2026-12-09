"use client";

import React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Bell,
  ChevronLeft,
  ChevronRight,
  CreditCard,
  FileText,
  HelpCircle,
  Info,
  LogOut,
  MapPin,
  Settings,
  ShieldCheck,
  Store,
  User,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { useApp } from "@/components/AppProvider";

export default function AccountPage() {
  const router = useRouter();
  const { user, logout } = useApp();

  const handleLogout = async () => {
    await logout();
    router.push("/login");
  };

  const menuItems = [
    { href: "/orders", label: "My Orders", icon: Store },
    { href: "/account/addresses", label: "My Addresses", icon: MapPin },
    { href: "/account/business", label: "Business Details (B2B)", icon: Store },
    { href: "/account/invoices", label: "Invoices", icon: FileText },
    { href: "/account/help?tab=payments", label: "Payment Methods", icon: CreditCard },
    { href: "/account/notifications", label: "Notifications", icon: Bell },
    { href: "/account/help", label: "Help & Support", icon: HelpCircle },
    { href: "/account/help?tab=about", label: "About THE VEGGIES", icon: Info },
  ];

  return (
    <AppShell hideMobileSearch>
      <div className="max-w-2xl mx-auto space-y-4 animate-fade-up">
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={() => router.back()}
            className="w-9 h-9 rounded-xl bg-white border border-[#E5EEDB] flex items-center justify-center cursor-pointer"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <h1 className="text-xl md:text-2xl font-extrabold text-[#1E5C0A]">My Account</h1>
          <Link
            href="/account/profile"
            aria-label="Profile settings"
            className="w-9 h-9 rounded-xl bg-white border border-[#E5EEDB] flex items-center justify-center hover:bg-[#EFF8E5]"
          >
            <Settings className="w-4 h-4 text-[#1B2418]" />
          </Link>
        </div>

        {!user ? (
          <div className="bg-white rounded-3xl border border-[#E5EEDB] p-8 text-center shadow-xs">
            <User className="w-12 h-12 text-[#478D19] mx-auto mb-3" />
            <h2 className="font-bold text-lg text-[#1B2418]">Welcome to THE VEGGIES</h2>
            <p className="text-sm text-gray-500 mt-1">
              Sign in to manage your orders, addresses, and B2B/B2C profile.
            </p>
            <Link
              href="/login"
              className="inline-block mt-5 px-7 py-3 rounded-full bg-gradient-to-r from-[#4B9B18] to-[#2E730D] text-white font-bold text-sm"
            >
              Login / Register
            </Link>
          </div>
        ) : (
          <>
            {/* Profile Card matching image copy 33.png + image copy 30.png */}
            <Link
              href="/account/profile"
              className="relative rounded-3xl border border-[#DCE8CF] p-5 flex items-center justify-between shadow-sm hover:shadow-md transition overflow-hidden min-h-[104px]"
            >
              <img
                src="/images/splash-bottom.png"
                alt=""
                aria-hidden="true"
                className="absolute inset-0 w-full h-full object-cover object-right pointer-events-none select-none"
              />
              <div className="absolute inset-0 bg-gradient-to-r from-white/95 via-white/80 to-white/10 pointer-events-none" />

              <div className="relative z-10 flex items-center gap-3.5">
                <div className="w-14 h-14 rounded-full bg-white border-2 border-[#478D19]/40 flex items-center justify-center text-[#3D8B16] shadow-xs shrink-0">
                  <User className="w-7 h-7" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="font-extrabold text-base md:text-lg text-[#1E5C0A]">
                      {user.name}
                    </h2>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-white text-[#28630E] border border-[#DCE8CF]">
                      {user.accountType}
                    </span>
                  </div>
                  <p className="text-xs md:text-sm text-gray-700 mt-0.5 font-semibold">
                    +91 {user.mobile}
                  </p>
                  {user.accountType === "B2B" && (
                    <p className="text-[11px] font-bold text-[#E78A2D] mt-0.5">
                      Business Status: {user.businessStatus}
                    </p>
                  )}
                </div>
              </div>
            </Link>

            {user.role === "ADMIN" && (
              <Link
                href="/admin"
                className="bg-[#793D82] text-white rounded-2xl p-4 flex items-center justify-between shadow-sm hover:opacity-95"
              >
                <div className="flex items-center gap-3">
                  <ShieldCheck className="w-5 h-5" />
                  <span className="font-bold text-sm">Open Admin Dashboard</span>
                </div>
                <ChevronRight className="w-5 h-5" />
              </Link>
            )}

            {/* Menu List with Orange Outline Icons matching image copy 15.png */}
            <div className="space-y-2.5">
              {menuItems.map((item) => {
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className="bg-white rounded-2xl border border-[#DCE8CF] flex items-center justify-between px-4 py-3.5 hover:bg-[#FAFCF7] shadow-2xs transition"
                  >
                    <div className="flex items-center gap-3.5">
                      <Icon className="w-5 h-5 text-[#E78A2D]" />
                      <span className="text-sm font-bold text-[#1B2418]">{item.label}</span>
                    </div>
                    <ChevronRight className="w-4 h-4 text-gray-500" />
                  </Link>
                );
              })}

              <button
                type="button"
                onClick={handleLogout}
                className="w-full rounded-2xl border border-red-200 bg-red-50/80 hover:bg-red-100/80 flex items-center gap-3.5 px-4 py-3.5 text-red-600 transition text-left cursor-pointer"
              >
                <LogOut className="w-5 h-5" />
                <span className="text-sm font-extrabold">Logout</span>
              </button>
            </div>
          </>
        )}
      </div>
    </AppShell>
  );
}
