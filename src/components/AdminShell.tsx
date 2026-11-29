"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BarChart3,
  Bell,
  Bike,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  CreditCard,
  Download,
  FileText,
  Home,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  Settings,
  ShieldCheck,
  ShoppingBag,
  Truck,
  User,
  Users,
  X,
} from "lucide-react";
import { useApp } from "./AppProvider";

export const ADMIN_NAV_ITEMS = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard },
  { href: "/admin/orders", label: "Orders", icon: ClipboardList },
  { href: "/admin/products", label: "Products", icon: ShoppingBag },
  { href: "/admin/categories", label: "Categories", icon: Package },
  { href: "/admin/users", label: "Users", icon: Users },
  { href: "/admin/riders", label: "Rider Management", icon: Bike },
  { href: "/admin/invoices", label: "Invoices", icon: FileText },
  { href: "/admin/payments", label: "Payments", icon: CreditCard },
  { href: "/admin/delivery", label: "Delivery Management", icon: Truck },
  { href: "/admin/reports", label: "Reports", icon: BarChart3 },
  { href: "/admin/notifications", label: "Notifications", icon: Bell },
  { href: "/admin/download-items", label: "Download Order Items", icon: Download },
  { href: "/admin/settings", label: "Settings", icon: Settings },
];

export function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, loadingUser, logout } = useApp();
  const [collapsed, setCollapsed] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    if (!user || user.role !== "ADMIN") return;
    fetch("/api/notifications")
      .then((r) => r.json())
      .then((d) => {
        const count = (d.notifications || []).filter((n: { isRead: boolean }) => !n.isRead).length;
        setUnreadCount(count);
      })
      .catch(() => {});
  }, [user, pathname]);

  if (loadingUser) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FAFCF7]">
        <div className="w-10 h-10 rounded-full border-4 border-[#478D19] border-t-transparent animate-spin" />
      </div>
    );
  }

  if (!user || user.role !== "ADMIN") {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FAFCF7] p-6">
        <div className="bg-white rounded-3xl border border-[#E5EEDB] p-8 max-w-md w-full text-center space-y-4 shadow-sm">
          <ShieldCheck className="w-12 h-12 text-[#478D19] mx-auto" />
          <h1 className="text-xl font-extrabold text-[#1B2418]">Admin Access Required</h1>
          <p className="text-sm text-gray-600">
            Please sign in with an authorized THE VEGGIES Admin account to access the Admin Panel.
          </p>
          <div className="flex gap-3 justify-center">
            <Link
              href="/login"
              className="px-5 py-2.5 rounded-full bg-[#478D19] text-white text-sm font-bold"
            >
              Admin Login
            </Link>
            <Link
              href="/home"
              className="px-5 py-2.5 rounded-full border border-gray-200 text-sm font-bold"
            >
              Customer Store
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const isItemActive = (href: string) =>
    href === "/admin"
      ? pathname === "/admin" || pathname === "/admin/dashboard"
      : pathname.startsWith(href);

  return (
    <div className="min-h-screen bg-[#FAFCF7] flex flex-col md:flex-row pb-20 md:pb-0">
      {/* Desktop Collapsible Fixed Sidebar */}
      <aside
        className={`hidden md:flex flex-col justify-between bg-white border-r border-[#E5EEDB] sticky top-0 h-screen transition-all duration-200 shrink-0 ${
          collapsed ? "w-20 p-3" : "w-64 p-4"
        }`}
      >
        <div className="overflow-y-auto pr-1">
          <div className="flex items-center justify-between pb-4 border-b border-[#E5EEDB]">
            <Link href="/admin" className="flex items-center gap-2.5 overflow-hidden">
              <img
                src="/images/logo.png"
                alt="THE VEGGIES"
                className="w-10 h-10 rounded-full object-contain shrink-0 border border-[#478D19]/30"
              />
              {!collapsed && (
                <div className="truncate">
                  <p className="font-extrabold text-sm text-[#1E5C0A]">The Veggies</p>
                  <p className="text-[11px] font-semibold text-gray-500">Admin Panel</p>
                </div>
              )}
            </Link>
            <button
              type="button"
              aria-label="Toggle sidebar"
              onClick={() => setCollapsed((c) => !c)}
              className="p-1.5 rounded-lg hover:bg-[#EFF8E5] text-gray-600 cursor-pointer"
            >
              {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
            </button>
          </div>

          <nav className="mt-4 space-y-1">
            {ADMIN_NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = isItemActive(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-bold transition ${
                    active
                      ? "bg-[#478D19] text-white shadow-xs"
                      : "text-gray-700 hover:bg-[#EFF8E5]"
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  {!collapsed && <span className="truncate">{item.label}</span>}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="pt-3 border-t border-[#E5EEDB] space-y-1.5">
          <Link
            href="/home"
            className="flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-bold text-[#28630E] hover:bg-[#EFF8E5]"
          >
            <Home className="w-4 h-4 shrink-0" />
            {!collapsed && <span>Customer Store</span>}
          </Link>
          <button
            type="button"
            onClick={async () => {
              await logout();
              router.push("/login");
            }}
            className="w-full flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-bold text-red-600 hover:bg-red-50 cursor-pointer"
          >
            <LogOut className="w-4 h-4 shrink-0" />
            {!collapsed && <span>Logout</span>}
          </button>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Mobile Header matching image copy 38.png */}
        <header className="sticky top-0 z-30 bg-white border-b border-[#E5EEDB] px-4 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              aria-label="Open admin menu"
              onClick={() => setDrawerOpen(true)}
              className="md:hidden p-1.5 rounded-xl hover:bg-[#EFF8E5] cursor-pointer"
            >
              <Menu className="w-6 h-6 text-[#1B2418]" />
            </button>
            <Link href="/admin" className="flex items-center gap-2.5">
              <img
                src="/images/logo.png"
                alt="The Veggies"
                className="w-10 h-10 rounded-full object-contain border border-[#478D19]/30 bg-white"
              />
              <div>
                <p className="font-extrabold text-sm md:text-base text-[#1E5C0A] leading-tight">
                  The Veggies
                </p>
                <p className="text-[11px] font-medium text-gray-500 leading-tight">Admin Panel</p>
              </div>
            </Link>
          </div>

          <div className="flex items-center gap-2.5">
            <Link
              href="/admin/notifications"
              className="relative p-2 rounded-full hover:bg-[#EFF8E5]"
            >
              <Bell className="w-5 h-5 text-[#1B2418]" />
              {unreadCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-red-600 text-white text-[10px] font-bold flex items-center justify-center">
                  {unreadCount}
                </span>
              )}
            </Link>
            <Link
              href="/admin/settings"
              className="w-9 h-9 rounded-full bg-[#EFF8E5] text-[#478D19] flex items-center justify-center"
            >
              <User className="w-5 h-5" />
            </Link>
          </div>
        </header>

        <main className="flex-1 p-4 md:p-7 max-w-7xl w-full mx-auto">{children}</main>
      </div>

      {/* Mobile Fixed Bottom Navigation matching image copy 38.png */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white border-t border-[#E5EEDB] h-16 px-2 flex items-center justify-around shadow-[0_-2px_10px_rgba(0,0,0,0.04)]">
        {[
          { href: "/admin", label: "Dashboard", icon: Home },
          { href: "/admin/orders", label: "Orders", icon: Package },
          { href: "/admin/products", label: "Products", icon: ShoppingBag },
          { href: "/admin/reports", label: "Reports", icon: BarChart3 },
          { href: "/admin/settings", label: "Settings", icon: Settings },
        ].map((item) => {
          const Icon = item.icon;
          const active = isItemActive(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex flex-col items-center justify-center gap-0.5 px-2.5 py-1 text-[11px] font-semibold ${
                active ? "text-[#478D19] font-bold border-b-2 border-[#478D19]" : "text-gray-500"
              }`}
            >
              <Icon className="w-5 h-5" />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      {/* Mobile Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 md:hidden flex">
          <div
            className="fixed inset-0 z-40 bg-black/45"
            onClick={() => setDrawerOpen(false)}
          />
          <div className="relative z-50 w-72 max-w-[85vw] bg-white h-full p-5 flex flex-col justify-between shadow-2xl overflow-y-auto">
            <div>
              <div className="flex items-center justify-between pb-4 border-b border-[#E5EEDB]">
                <div className="flex items-center gap-2">
                  <img src="/images/logo.png" alt="The Veggies" className="w-9 h-9 rounded-full" />
                  <span className="font-extrabold text-[#1E5C0A]">Admin Panel</span>
                </div>
                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  className="p-1.5 rounded-lg hover:bg-gray-100 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="mt-3 space-y-1">
                {ADMIN_NAV_ITEMS.map((item) => {
                  const Icon = item.icon;
                  const active = isItemActive(item.href);
                  return (
                    <button
                      key={item.href}
                      type="button"
                      onClick={() => {
                        setDrawerOpen(false);
                        router.push(item.href);
                      }}
                      className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold cursor-pointer ${
                        active ? "bg-[#478D19] text-white" : "text-[#1B2418] hover:bg-[#EFF8E5]"
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
            <button
              type="button"
              onClick={async () => {
                setDrawerOpen(false);
                await logout();
                router.push("/login");
              }}
              className="mt-4 w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-bold text-red-600 bg-red-50 cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              <span>Logout</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
