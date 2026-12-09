"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Bell,
  Clock,
  Home,
  IndianRupee,
  LogOut,
  MapPin,
  Menu,
  Package,
  ShieldAlert,
  User,
  X,
} from "lucide-react";
import { useApp } from "./AppProvider";

interface RiderShellProps {
  children: React.ReactNode;
  title?: string;
}

const NAV_ITEMS = [
  { href: "/partner/dashboard", label: "Home", icon: Home },
  { href: "/partner/orders", label: "Orders", icon: Package },
  { href: "/partner/map", label: "Map", icon: MapPin },
  { href: "/partner/history", label: "History", icon: Clock },
  { href: "/partner/profile", label: "Profile", icon: User },
];

export default function RiderShell({ children, title }: RiderShellProps) {
  const { user, loadingUser, refreshSession, logout, showToast } = useApp();
  const pathname = usePathname();
  const router = useRouter();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [togglingOnline, setTogglingOnline] = useState(false);
  const [localOnline, setLocalOnline] = useState<boolean | null>(null);
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    if (!loadingUser && !user) {
      router.replace("/rider/login");
    }
  }, [loadingUser, user, router]);

  useEffect(() => {
    if (!user || user.role !== "RIDER") return;
    const timer = setTimeout(() => {
      fetch("/api/notifications")
        .then((r) => (r.ok ? r.json() : null))
        .then((data) => {
          if (data?.notifications) {
            setUnreadCount(
              data.notifications.filter((n: { isRead: boolean }) => !n.isRead).length
            );
          }
        })
        .catch(() => {});
    }, 0);
    return () => clearTimeout(timer);
  }, [user, pathname]);

  const isOnline =
    localOnline !== null ? localOnline : Boolean(user?.riderProfile?.isOnline);

  const handleToggleOnline = async () => {
    if (!user?.riderProfile || togglingOnline) return;
    const nextOnline = !isOnline;
    setLocalOnline(nextOnline);
    setTogglingOnline(true);
    try {
      const res = await fetch("/api/rider/dashboard", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isOnline: nextOnline }),
      });
      if (!res.ok) {
        setLocalOnline(!nextOnline);
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || "Failed to update status");
      }
      window.dispatchEvent(
        new CustomEvent("rider-status-changed", { detail: { isOnline: nextOnline } })
      );
      await refreshSession();
      showToast(nextOnline ? "You are now Online" : "You are now Offline");
    } catch (error) {
      setLocalOnline(!nextOnline);
      showToast(error instanceof Error ? error.message : "Failed to update status", "error");
    } finally {
      setTogglingOnline(false);
    }
  };

  if (loadingUser) {
    return (
      <div className="min-h-screen bg-[#EAF7E9] flex items-center justify-center p-6">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 rounded-full border-4 border-[#087C2C] border-t-transparent animate-spin" />
          <p className="text-sm font-semibold text-[#075B20]">Loading Rider Panel...</p>
        </div>
      </div>
    );
  }

  if (!user) return null;

  if (user.role !== "RIDER") {
    return (
      <div className="min-h-screen bg-[#EAF7E9] flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white rounded-3xl p-6 shadow-sm border border-[#D4EED3] text-center space-y-4">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-red-50 text-red-600 flex items-center justify-center">
            <ShieldAlert className="w-7 h-7" />
          </div>
          <h1 className="text-xl font-bold text-[#0F2418]">Rider Access Required</h1>
          <p className="text-sm text-gray-600">
            You are currently signed in as <span className="font-semibold">{user.name}</span> ({user.role}).
            Please sign in with a Rider account to access the delivery partner panel.
          </p>
          <div className="flex flex-col sm:flex-row gap-2.5 pt-2">
            <button
              onClick={async () => {
                await logout();
                router.push("/rider/login");
              }}
              className="flex-1 py-3 px-4 rounded-xl bg-[#087C2C] text-white font-semibold text-sm hover:bg-[#075B20] transition"
            >
              Switch to Rider Login
            </button>
            <Link
              href={user.role === "ADMIN" ? "/admin" : "/home"}
              className="flex-1 py-3 px-4 rounded-xl bg-gray-100 text-gray-800 font-semibold text-sm hover:bg-gray-200 transition"
            >
              Go Back
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const approval = user.riderProfile?.approvalStatus || "PENDING";
  if (approval !== "APPROVED") {
    return (
      <div className="min-h-screen bg-[#EAF7E9] flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white rounded-3xl p-6 shadow-sm border border-[#D4EED3] text-center space-y-4">
          <div className="w-16 h-16 mx-auto rounded-full bg-amber-50 border border-amber-200 flex items-center justify-center">
            <Clock className="w-8 h-8 text-amber-600" />
          </div>
          <div>
            <span className="inline-block px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-amber-100 text-amber-800 mb-2">
              Status: {approval}
            </span>
            <h1 className="text-xl font-bold text-[#0F2418]">
              {approval === "PENDING"
                ? "Rider Verification Pending"
                : approval === "SUSPENDED"
                ? "Rider Account Suspended"
                : "Rider Application Rejected"}
            </h1>
          </div>
          <p className="text-sm text-gray-600 leading-relaxed">
            {approval === "PENDING"
              ? "Your delivery partner onboarding details are under review by The Veggies Admin team. You can start accepting deliveries once approved."
              : "Please contact The Veggies operations support for assistance regarding your rider account status."}
          </p>
          <div className="bg-[#F6FBF5] rounded-2xl p-3.5 text-left text-xs text-gray-700 space-y-1 border border-[#E2F2E1]">
            <div><span className="font-semibold">Name:</span> {user.name}</div>
            <div><span className="font-semibold">Rider Code:</span> {user.riderProfile?.riderCode || "Pending"}</div>
            <div><span className="font-semibold">Vehicle:</span> {user.riderProfile?.vehicleType} ({user.riderProfile?.vehicleNumber})</div>
          </div>
          <div className="flex gap-2.5 pt-2">
            <button
              onClick={() => refreshSession()}
              className="flex-1 py-3 px-4 rounded-xl bg-[#087C2C] text-white font-semibold text-sm hover:bg-[#075B20] transition"
            >
              Refresh Status
            </button>
            <button
              onClick={async () => {
                await logout();
                router.push("/rider/login");
              }}
              className="py-3 px-4 rounded-xl bg-gray-100 text-gray-700 font-semibold text-sm hover:bg-gray-200 transition"
            >
              Logout
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F3FAF2] text-[#0F2418] flex flex-col lg:flex-row">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 bg-[#075B20] text-white z-40 shadow-xl">
        <div className="p-5 flex items-center gap-3 border-b border-white/10">
          <img
            src="/images/logo.png"
            alt="The Veggies"
            className="w-11 h-11 rounded-full bg-white object-contain p-0.5 shrink-0"
          />
            <div className="min-w-0">
            <div className="font-bold text-base leading-tight truncate">The Veggies</div>
            <div className="text-xs text-emerald-200 font-medium">Partner Panel</div>
          </div>
        </div>

        <div className="p-4 border-b border-white/10">
          <div className="bg-white/10 rounded-2xl p-3 flex items-center justify-between">
            <div>
              <div className="text-xs text-emerald-100">Duty Status</div>
              <div className="text-sm font-bold flex items-center gap-1.5 mt-0.5">
                <span
                  className={`w-2.5 h-2.5 rounded-full ${
                    isOnline ? "bg-lime-400 animate-pulse" : "bg-gray-300"
                  }`}
                />
                {isOnline ? "Online" : "Offline"}
              </div>
            </div>
            <button
              onClick={handleToggleOnline}
              disabled={togglingOnline}
              className={`px-3 py-1.5 rounded-full text-xs font-bold transition ${
                isOnline
                  ? "bg-white text-[#075B20] hover:bg-emerald-50"
                  : "bg-emerald-900/60 text-white border border-white/25 hover:bg-emerald-900"
              }`}
            >
              {togglingOnline ? "..." : isOnline ? "Go Offline" : "Go Online"}
            </button>
          </div>
        </div>

        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {[
            ...NAV_ITEMS,
            { href: "/rider/earnings", label: "Earnings", icon: IndianRupee },
            { href: "/rider/notifications", label: "Notifications", icon: Bell },
          ].map((item) => {
            const Icon = item.icon;
            const active =
              pathname === item.href ||
              (item.href !== "/rider/dashboard" && pathname.startsWith(item.href));
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-semibold transition ${
                  active
                    ? "bg-[#E6F4E6] text-[#075B20] shadow-sm"
                    : "text-emerald-50 hover:bg-white/10"
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon className="w-4 h-4" />
                  {item.label}
                </span>
                {item.href === "/rider/notifications" && unreadCount > 0 && (
                  <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-red-500 text-white">
                    {unreadCount}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        <div className="p-3 border-t border-white/10">
          <button
            onClick={async () => {
              await logout();
              router.push("/rider/login");
            }}
            className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold text-emerald-100 hover:bg-white/10 transition"
          >
            <LogOut className="w-4 h-4" />
            Logout
          </button>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 lg:pl-64 flex flex-col min-h-screen">
        {/* Top Header */}
        <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-[#DCEFD9] px-3.5 sm:px-6 h-16 flex items-center justify-between shadow-[0_2px_10px_rgba(7,91,32,0.05)]">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              onClick={() => setDrawerOpen(true)}
              aria-label="Open Rider Menu"
              className="lg:hidden p-2 rounded-xl hover:bg-[#EAF7E9] text-[#075B20]"
            >
              <Menu className="w-5 h-5" />
            </button>
            <Link href="/rider/dashboard" className="flex items-center gap-2.5 min-w-0">
              <img
                src="/images/logo.png"
                alt="The Veggies"
                className="w-9 h-9 rounded-full object-contain border border-[#D5EDD3] bg-white shrink-0"
              />
              <div className="min-w-0">
                <div className="text-[15px] font-extrabold text-[#075B20] leading-tight truncate">
                  {title || "The Veggies"}
                </div>
                <div className="text-[11px] font-semibold text-[#1E8E3E] leading-tight">
                  Partner Panel
                </div>
              </div>
            </Link>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <Link
              href="/rider/notifications"
              className="relative p-2 rounded-full bg-[#F2FAF1] text-[#075B20] hover:bg-[#E1F3DF] transition"
              aria-label="Notifications"
            >
              <Bell className="w-5 h-5" />
              {unreadCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-red-600 text-white text-[10px] font-bold flex items-center justify-center">
                  {unreadCount}
                </span>
              )}
            </Link>

            <button
              onClick={handleToggleOnline}
              disabled={togglingOnline}
              className={`flex items-center gap-2 pl-2.5 pr-1.5 py-1 rounded-full text-xs font-bold border transition ${
                isOnline
                  ? "bg-[#E6F6E8] text-[#087C2C] border-[#B6E2BA]"
                  : "bg-gray-100 text-gray-600 border-gray-300"
              }`}
            >
              <span>{isOnline ? "Online" : "Offline"}</span>
              <span
                className={`w-7 h-4 rounded-full p-0.5 flex items-center transition ${
                  isOnline ? "bg-[#129E42] justify-end" : "bg-gray-400 justify-start"
                }`}
              >
                <span className="w-3 h-3 rounded-full bg-white shadow-sm" />
              </span>
            </button>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 pb-24 lg:pb-8">{children}</main>
      </div>

      {/* Mobile Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/40"
            onClick={() => setDrawerOpen(false)}
          />
          <div className="relative w-72 max-w-[85vw] bg-[#075B20] text-white h-full flex flex-col shadow-2xl z-10">
            <div className="p-4 flex items-center justify-between border-b border-white/10">
              <div className="flex items-center gap-2.5">
                <img
                  src="/images/logo.png"
                  alt="The Veggies"
                  className="w-10 h-10 rounded-full bg-white object-contain p-0.5"
                />
                <div>
                  <div className="font-bold text-sm">{user.name}</div>
                  <div className="text-xs text-emerald-200">
                    {user.riderProfile?.riderCode} • {user.riderProfile?.vehicleType}
                  </div>
                </div>
              </div>
              <button
                onClick={() => setDrawerOpen(false)}
                className="p-1.5 rounded-lg hover:bg-white/10"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
              {[
                ...NAV_ITEMS,
                { href: "/rider/earnings", label: "Earnings & Payouts", icon: IndianRupee },
                { href: "/rider/notifications", label: "Notifications", icon: Bell },
              ].map((item) => {
                const Icon = item.icon;
                const active = pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setDrawerOpen(false)}
                    className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-semibold ${
                      active ? "bg-[#E6F4E6] text-[#075B20]" : "text-emerald-50 hover:bg-white/10"
                    }`}
                  >
                    <span className="flex items-center gap-3">
                      <Icon className="w-4 h-4" />
                      {item.label}
                    </span>
                    {item.href === "/rider/notifications" && unreadCount > 0 && (
                      <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-red-500 text-white">
                        {unreadCount}
                      </span>
                    )}
                  </Link>
                );
              })}
            </nav>

            <div className="p-3 border-t border-white/10">
              <button
                onClick={async () => {
                  setDrawerOpen(false);
                  await logout();
                  router.push("/rider/login");
                }}
                className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold text-emerald-100 hover:bg-white/10"
              >
                <LogOut className="w-4 h-4" />
                Logout
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Mobile Dark Green 5-item Bottom Navigation matching reference */}
      <nav className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-[#075B20] border-t border-[#0A6E29] px-2 py-1.5 shadow-[0_-4px_16px_rgba(0,0,0,0.14)]">
        <div className="grid grid-cols-5 gap-1 max-w-lg mx-auto">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active =
              pathname === item.href ||
              (item.href !== "/rider/dashboard" && pathname.startsWith(item.href));
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex flex-col items-center justify-center py-1.5 px-1 rounded-2xl transition ${
                  active
                    ? "bg-[#E6F4E6] text-[#075B20] font-bold shadow-sm"
                    : "text-emerald-100 hover:text-white font-medium"
                }`}
              >
                <Icon className="w-5 h-5 mb-0.5" />
                <span className="text-[11px] leading-none">{item.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
