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
  { href: "/admin", label: "Inventory Dashboard", icon: LayoutDashboard, staffAllowed: true },
  { href: "/admin/warehouses", label: "Warehouses", icon: Package, staffAllowed: false },
  { href: "/admin/purchases", label: "Purchase Entry", icon: Package, staffAllowed: false },
  { href: "/admin/sales", label: "Sales Entry", icon: ShoppingBag, staffAllowed: false },
  { href: "/admin/ledger", label: "Inventory Ledger", icon: ClipboardList, staffAllowed: false },
  { href: "/admin/orders", label: "Orders", icon: ClipboardList, staffAllowed: true },
  { href: "/admin/live-map", label: "Live Ops & Maps", icon: BarChart3, staffAllowed: true },
  { href: "/admin/hotel-pricing", label: "B2B Hotel Pricing", icon: CreditCard, staffAllowed: false },
  { href: "/admin/b2c-charges", label: "B2C Delivery Charges", icon: Truck, staffAllowed: false },
  { href: "/admin/integrations", label: "Integrations & Logs", icon: ShieldCheck, staffAllowed: false },
  { href: "/admin/accounts", label: "Account Analytics", icon: Users, staffAllowed: false },
  { href: "/admin/products", label: "Products", icon: ShoppingBag, staffAllowed: false },
  { href: "/admin/categories", label: "Categories", icon: Package, staffAllowed: false },
  { href: "/admin/users", label: "Users", icon: Users, staffAllowed: false },
  { href: "/admin/riders", label: "Partners / Riders", icon: Bike, staffAllowed: false },
  { href: "/admin/invoices", label: "Invoices", icon: FileText, staffAllowed: true },
  { href: "/admin/payments", label: "Payments", icon: CreditCard, staffAllowed: false },
  { href: "/admin/delivery", label: "Delivery Management", icon: Truck, staffAllowed: true },
  { href: "/admin/reports", label: "Reports", icon: BarChart3, staffAllowed: false },
  { href: "/admin/notifications", label: "Notifications", icon: Bell, staffAllowed: true },
  { href: "/admin/download-items", label: "Download Order Items", icon: Download, staffAllowed: true },
  { href: "/admin/activity", label: "Activity History", icon: FileText, staffAllowed: false },
  { href: "/admin/settings", label: "Settings", icon: Settings, staffAllowed: false },
];

export function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, loadingUser, logout, refreshSession, showToast } = useApp();
  const [collapsed, setCollapsed] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [adminIdentifier, setAdminIdentifier] = useState("");
  const [adminPassword, setAdminPassword] = useState("");
  const [adminLoginLoading, setAdminLoginLoading] = useState(false);
  const [adminLoginError, setAdminLoginError] = useState("");

  useEffect(() => {
    setDrawerOpen(false);
  }, [pathname]);

  const isAdminOrStaff = user && (user.role === "ADMIN" || user.role === "STAFF");
  const visibleNavItems =
    user?.role === "STAFF"
      ? ADMIN_NAV_ITEMS.filter((item) => item.staffAllowed)
      : ADMIN_NAV_ITEMS;

  useEffect(() => {
    if (!isAdminOrStaff) return;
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

  const handleAdminLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAdminLoginError("");
    setAdminLoginLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          identifier: adminIdentifier.trim(),
          password: adminPassword,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Invalid admin credentials");
      }
      if (data.user?.role !== "ADMIN" && data.user?.role !== "STAFF") {
        throw new Error("This account does not have Admin or Billing Staff access.");
      }
      await refreshSession();
      showToast("Signed in to Admin Panel");
    } catch (err) {
      setAdminLoginError(err instanceof Error ? err.message : "Login failed");
    } finally {
      setAdminLoginLoading(false);
    }
  };

  if (!isAdminOrStaff) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FAFCF7] p-4 sm:p-6">
        <div className="bg-white rounded-3xl border border-[#E5EEDB] max-w-md w-full overflow-hidden shadow-lg">
          <div className="bg-gradient-to-r from-[#2D6114] to-[#478D19] p-6 text-white text-center">
            <div className="w-14 h-14 mx-auto rounded-full bg-white p-1.5 shadow mb-3 flex items-center justify-center">
              <img
                src="/images/logo.png"
                alt="The Veggies"
                className="w-full h-full object-contain rounded-full"
              />
            </div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 text-xs font-semibold mb-1.5">
              <ShieldCheck className="w-3.5 h-3.5" />
              Authorized Access Only
            </div>
            <h1 className="text-xl font-extrabold">Admin & Billing Portal</h1>
            <p className="text-xs text-emerald-100 mt-1">
              Sign in with your Super Admin or Billing Staff credentials
            </p>
          </div>

          <form onSubmit={handleAdminLogin} className="p-6 space-y-4">

            {adminLoginError && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-medium">
                {adminLoginError}
              </div>
            )}

            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1.5">
                Admin Email or Mobile
              </label>
              <input
                type="text"
                required
                value={adminIdentifier}
                onChange={(e) => setAdminIdentifier(e.target.value)}
                placeholder="admin@theveggies.in or 9999999999"
                className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-sm focus:border-[#478D19] outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1.5">
                Admin Password
              </label>
              <input
                type="password"
                required
                value={adminPassword}
                onChange={(e) => setAdminPassword(e.target.value)}
                placeholder="Enter admin password"
                className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-sm focus:border-[#478D19] outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={adminLoginLoading}
              className="w-full py-3 rounded-xl bg-[#478D19] hover:bg-[#387113] text-white text-sm font-bold shadow-sm transition disabled:opacity-60"
            >
              {adminLoginLoading ? "Signing in..." : "Sign In to Admin Panel"}
            </button>

            <div className="text-center pt-1">
              <Link href="/home" className="text-xs font-semibold text-gray-500 hover:text-[#478D19]">
                ← Back to Customer Store
              </Link>
            </div>
          </form>
        </div>
      </div>
    );
  }

  const isItemActive = (href: string) =>
    href === "/admin"
      ? pathname === "/admin" || pathname === "/admin/dashboard"
      : pathname.startsWith(href);

  return (
    <div className="min-h-screen bg-[#FAFCF7] flex flex-col lg:flex-row pb-20 lg:pb-0">
      {/* Desktop Collapsible Fixed Sidebar */}
      <aside
        className={`hidden lg:flex flex-col justify-between bg-white border-r border-[#E5EEDB] sticky top-0 h-screen transition-all duration-200 shrink-0 ${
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
                  <p className="text-[11px] font-semibold text-gray-500">
                    {user?.role === "STAFF" ? "Billing Staff" : "Super Admin"}
                  </p>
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
            {visibleNavItems.map((item) => {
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
              className="lg:hidden p-1.5 rounded-xl hover:bg-[#EFF8E5] cursor-pointer"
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
                <p className="text-[11px] font-medium text-gray-500 leading-tight">
                  {user?.role === "STAFF" ? "Billing Staff" : "Super Admin"}
                </p>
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
            {user?.role === "ADMIN" && (
              <Link
                href="/admin/settings"
                className="w-9 h-9 rounded-full bg-[#EFF8E5] text-[#478D19] flex items-center justify-center"
              >
                <User className="w-5 h-5" />
              </Link>
            )}
          </div>
        </header>

        <main className="flex-1 p-4 md:p-7 max-w-7xl w-full mx-auto">{children}</main>
      </div>

      {/* Mobile Fixed Bottom Navigation matching image copy 38.png */}
      <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white border-t border-[#E5EEDB] h-16 px-2 flex items-center justify-around shadow-[0_-2px_10px_rgba(0,0,0,0.04)]">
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
        <div className="fixed inset-0 z-50 lg:hidden flex">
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
                {visibleNavItems.map((item) => {
                  const Icon = item.icon;
                  const active = isItemActive(item.href);
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setDrawerOpen(false)}
                      className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold cursor-pointer ${
                        active ? "bg-[#478D19] text-white" : "text-[#1B2418] hover:bg-[#EFF8E5]"
                      }`}
                    >
                      <Icon className="w-4 h-4 shrink-0" />
                      <span>{item.label}</span>
                    </Link>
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
