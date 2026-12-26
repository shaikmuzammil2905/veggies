"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Bell,
  ChevronDown,
  Home,
  LayoutGrid,
  MapPin,
  Menu,
  Package,
  Search,
  ShieldCheck,
  ShoppingCart,
  User,
  X,
} from "lucide-react";
import { useApp } from "./AppProvider";
import { LANGUAGE_OPTIONS } from "@/lib/i18n";

interface SearchSuggestion {
  id: string;
  name: string;
  slug: string;
  effectivePrice: number;
  unit: string;
  primaryImage: string;
}

export function AppShell({
  children,
  hideMobileSearch = false,
}: {
  children: React.ReactNode;
  hideMobileSearch?: boolean;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, cartSummary, selectedAddress, language, setLanguage, t, logout } = useApp();

  const [query, setQuery] = useState("");
  const [suggestions, setSuggestions] = useState<SearchSuggestion[]>([]);
  const [showDropdown, setShowDropdown] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const searchRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!user) return;
    fetch("/api/notifications")
      .then((r) => r.json())
      .then((d) => {
        const count = (d.notifications || []).filter((n: { isRead: boolean }) => !n.isRead).length;
        setUnreadCount(count);
      })
      .catch(() => {});
  }, [user, pathname]);

  useEffect(() => {
    const q = query.trim();
    if (q.length < 1) return;
    const timer = setTimeout(async () => {
      const res = await fetch(`/api/products?q=${encodeURIComponent(q)}`);
      if (res.ok) {
        const data = await res.json();
        setSuggestions((data.products || []).slice(0, 6));
      }
    }, 180);
    return () => clearTimeout(timer);
  }, [query]);

  useEffect(() => {
    function onClick(e: MouseEvent) {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        setShowDropdown(false);
      }
    }
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setShowDropdown(false);
    router.push(`/search?q=${encodeURIComponent(query.trim())}`);
  };

  const locationText = selectedAddress
    ? `${selectedAddress.area || selectedAddress.city} - ${selectedAddress.pincode}`
    : "Hyderabad - 500049";

  return (
    <div className="min-h-screen flex flex-col bg-transparent pb-20 md:pb-0">
      {/* Desktop / Tablet Top Navbar */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-[#E5EEDB] shadow-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          {/* Left: Hamburger (mobile) + Logo */}
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              aria-label="Open menu"
              onClick={() => setDrawerOpen(true)}
              className="md:hidden p-1.5 rounded-lg hover:bg-[#EFF8E5] text-[#222222]"
            >
              <Menu className="w-6 h-6" />
            </button>
            <Link href="/home" className="flex items-center gap-2.5">
              <img
                src="/images/logo.png"
                alt="THE VEGGIES"
                className="w-10 h-10 md:w-12 md:h-12 rounded-full object-contain border-2 border-[#478D19]/40 bg-white shadow-xs"
              />
              <span className="font-black text-base md:text-xl tracking-tight">
                <span className="text-[#3D8B16]">THE </span>
                <span className="text-[#E78A2D]">VE</span>
                <span className="text-[#3D8B16]">G</span>
                <span className="text-[#793D82]">G</span>
                <span className="text-[#E78A2D]">I</span>
                <span className="text-[#793D82]">E</span>
                <span className="text-[#E78A2D]">S</span>
              </span>
            </Link>
          </div>

          {/* Desktop Delivery Location */}
          <Link
            href="/account/addresses"
            className="hidden lg:flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#EFF8E5] text-xs font-medium text-[#28630E] hover:bg-[#E1F3CE] transition shrink-0"
          >
            <MapPin className="w-4 h-4 text-[#478D19]" />
            <span className="max-w-[170px] truncate">{locationText}</span>
            <ChevronDown className="w-3.5 h-3.5" />
          </Link>

          {/* Desktop Search Bar */}
          <div ref={searchRef} className="hidden md:block flex-1 max-w-xl relative">
            <form onSubmit={handleSearchSubmit} className="relative">
              <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={query}
                onFocus={() => setShowDropdown(true)}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setShowDropdown(true);
                }}
                placeholder={t("searchPlaceholder")}
                className="w-full pl-10 pr-4 py-2 rounded-xl border border-[#DCE8CF] bg-[#FAFCF7] text-sm focus:outline-none focus:ring-2 focus:ring-[#478D19]"
              />
            </form>
            <div className="flex items-center gap-1.5 mt-1.5">
              {LANGUAGE_OPTIONS.map((opt) => (
                <button
                  key={opt.code}
                  type="button"
                  onClick={() => setLanguage(opt.code)}
                  className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold transition cursor-pointer ${
                    language === opt.code
                      ? "bg-[#478D19] text-white shadow-2xs"
                      : "bg-[#EFF8E5] text-[#28630E] hover:bg-[#DCE8CF]"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
            {showDropdown && suggestions.length > 0 && (
              <div className="absolute top-full left-0 right-0 mt-1.5 bg-white rounded-2xl shadow-xl border border-[#E5EEDB] overflow-hidden z-50">
                {suggestions.map((s) => (
                  <Link
                    key={s.id}
                    href={`/products/${s.slug}`}
                    onClick={() => setShowDropdown(false)}
                    className="flex items-center justify-between px-4 py-2.5 hover:bg-[#EFF8E5] transition"
                  >
                    <div className="flex items-center gap-3">
                      <img src={s.primaryImage} alt={s.name} className="w-9 h-9 object-contain" />
                      <span className="text-sm font-medium text-[#222222]">{s.name}</span>
                    </div>
                    <span className="text-xs font-bold text-[#478D19]">
                      ₹{s.effectivePrice} / {s.unit}
                    </span>
                  </Link>
                ))}
              </div>
            )}
          </div>

          {/* Right Actions */}
          <div className="flex items-center gap-2 md:gap-3 shrink-0">
            {user?.role === "ADMIN" && (
              <Link
                href="/admin"
                className="hidden sm:flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#793D82] text-white text-xs font-semibold hover:opacity-95"
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                Admin
              </Link>
            )}

            <Link
              href="/account/notifications"
              aria-label="Notifications"
              className="relative p-2 rounded-xl hover:bg-[#EFF8E5] text-[#222222]"
            >
              <Bell className="w-5 h-5" />
              {unreadCount > 0 && (
                <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-[#E78A2D]" />
              )}
            </Link>

            <Link
              href="/cart"
              aria-label="Cart"
              className="relative flex items-center gap-2 p-2 md:px-3.5 md:py-2 rounded-xl bg-[#EFF8E5] hover:bg-[#E1F3CE] text-[#28630E] font-semibold text-sm transition"
            >
              <ShoppingCart className="w-5 h-5 text-[#478D19]" />
              <span className="hidden md:inline">
                Cart {cartSummary.itemTotal > 0 ? `(₹${cartSummary.itemTotal})` : ""}
              </span>
              {cartSummary.itemCount > 0 && (
                <span className="absolute -top-1 -right-1 md:static md:ml-0.5 min-w-[20px] h-5 px-1 rounded-full bg-red-600 text-white text-[11px] font-bold flex items-center justify-center">
                  {cartSummary.itemCount}
                </span>
              )}
            </Link>

            <Link
              href={user ? "/account" : "/login"}
              className="hidden md:flex items-center gap-2 px-3 py-2 rounded-xl border border-[#DCE8CF] hover:bg-[#EFF8E5] text-sm font-medium"
            >
              <User className="w-4 h-4 text-[#478D19]" />
              <span className="max-w-[110px] truncate">
                {user ? user.name.split(" ")[0] : "Login"}
              </span>
              {user?.accountType === "B2B" && (
                <span className="text-[10px] px-1.5 py-0.5 rounded bg-[#E78A2D] text-white font-bold">
                  B2B
                </span>
              )}
            </Link>
            {user && (
              <button
                type="button"
                onClick={logout}
                className="px-2.5 md:px-3 py-1.5 md:py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold transition cursor-pointer shrink-0"
              >
                Logout
              </button>
            )}
          </div>
        </div>

        {/* Desktop Secondary Category Nav */}
        <nav className="hidden md:block bg-[#EFF8E5]/70 border-t border-[#E5EEDB]">
          <div className="max-w-7xl mx-auto px-6 h-10 flex items-center gap-6 text-xs font-semibold text-[#28630E] overflow-x-auto">
            <Link href="/home" className="hover:text-[#478D19] shrink-0">
              Home
            </Link>
            <Link href="/categories" className="hover:text-[#478D19] shrink-0">
              All Categories
            </Link>
            <Link href="/categories/vegetables" className="hover:text-[#478D19] shrink-0">
              VEGETABLES
            </Link>
            <Link href="/categories/fruits" className="hover:text-[#478D19] shrink-0">
              FRUITS
            </Link>
            <Link href="/categories/exotics" className="hover:text-[#478D19] shrink-0">
              EXOTICS
            </Link>
            <Link href="/categories/gourds" className="hover:text-[#478D19] shrink-0">
              Gourds
            </Link>
            <Link href="/categories/exotic-vegetables" className="hover:text-[#478D19] shrink-0">
              Exotic Vegetables
            </Link>
            <Link href="/categories/fruits" className="hover:text-[#478D19] shrink-0">
              Fruits
            </Link>
            <Link href="/categories/herbs-spices" className="hover:text-[#478D19] shrink-0">
              Herbs & Spices
            </Link>
            <Link href="/orders" className="ml-auto hover:text-[#478D19] shrink-0">
              My Orders
            </Link>
          </div>
        </nav>

        {/* Mobile Location + Search Bar */}
        {!hideMobileSearch && (
          <div className="md:hidden px-4 pb-3 pt-1 space-y-2 bg-white">
            <Link
              href="/account/addresses"
              className="flex items-center gap-1.5 text-xs text-[#222222]"
            >
              <MapPin className="w-3.5 h-3.5 text-[#478D19]" />
              <span className="text-gray-500">Deliver to</span>
              <span className="font-semibold text-[#222222] truncate">{locationText}</span>
              <ChevronDown className="w-3.5 h-3.5 text-gray-500" />
            </Link>
            <form onSubmit={handleSearchSubmit} className="relative">
              <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t("searchPlaceholder")}
                className="w-full pl-9 pr-3 py-2 rounded-xl border border-[#DCE8CF] bg-[#FAFCF7] text-sm focus:outline-none focus:ring-2 focus:ring-[#478D19]"
              />
            </form>
            <div className="flex items-center gap-1.5 pt-1 overflow-x-auto no-scrollbar">
              {LANGUAGE_OPTIONS.map((opt) => (
                <button
                  key={opt.code}
                  type="button"
                  onClick={() => setLanguage(opt.code)}
                  className={`px-3 py-1 rounded-full text-xs font-bold shrink-0 transition cursor-pointer ${
                    language === opt.code
                      ? "bg-[#478D19] text-white shadow-2xs"
                      : "bg-[#EFF8E5] text-[#28630E]"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        )}
      </header>

      {/* Main Content */}
      <main className="flex-1 w-full max-w-7xl mx-auto px-3.5 sm:px-6 py-4 md:py-6">
        {children}
      </main>

      {/* Desktop Footer */}
      <footer className="hidden md:block bg-white border-t border-[#E5EEDB] mt-12">
        <div className="max-w-7xl mx-auto px-6 py-8 grid grid-cols-1 md:grid-cols-4 gap-8 text-sm">
          <div>
            <div className="flex items-center gap-2 mb-3">
              <img src="/images/logo.png" alt="THE VEGGIES" className="w-10 h-10 rounded-full" />
              <span className="font-extrabold text-lg text-[#478D19]">THE VEGGIES</span>
            </div>
            <p className="text-gray-600 text-xs leading-relaxed">
              {user?.accountType === "B2B"
                ? "Fresh Vegetables for Hotels, Restaurants & Caterers. Direct B2B wholesale supply across Hyderabad."
                : "Fresh Vegetables for Homes, Restaurants & Hotels. Next-day morning delivery across Hyderabad."}
            </p>
          </div>
          <div>
            <h4 className="font-bold text-[#222222] mb-2">Shop</h4>
            <ul className="space-y-1.5 text-xs text-gray-600">
              <li><Link href="/categories" className="hover:text-[#478D19]">All Categories</Link></li>
              <li><Link href="/search" className="hover:text-[#478D19]">Search Vegetables</Link></li>
              <li><Link href="/cart" className="hover:text-[#478D19]">Your Cart</Link></li>
            </ul>
          </div>
          <div>
            <h4 className="font-bold text-[#222222] mb-2">Account</h4>
            <ul className="space-y-1.5 text-xs text-gray-600">
              <li><Link href="/login" className="hover:text-[#478D19]">Login / Register</Link></li>
              <li><Link href="/orders" className="hover:text-[#478D19]">My Orders</Link></li>
              <li><Link href="/account" className="hover:text-[#478D19]">My Account</Link></li>
            </ul>
          </div>
          <div>
            <h4 className="font-bold text-[#222222] mb-2">B2B & Support</h4>
            <ul className="space-y-1.5 text-xs text-gray-600">
              <li><Link href="/register?type=B2B" className="hover:text-[#478D19]">Register as Restaurant / Hotel</Link></li>
              <li><Link href="/account/help" className="hover:text-[#478D19]">Help & Support</Link></li>
              <li><Link href="/admin" className="hover:text-[#478D19]">Admin Panel</Link></li>
            </ul>
          </div>
        </div>
      </footer>

      {/* Mobile Bottom Navigation (5 items matching reference) */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white border-t border-[#E5EEDB] h-16 px-2 flex items-center justify-around shadow-[0_-2px_10px_rgba(0,0,0,0.04)]">
        {[
          { href: "/home", label: "Home", icon: Home },
          { href: "/categories", label: "Categories", icon: LayoutGrid },
          { href: "/search", label: "Search", icon: Search },
          { href: "/orders", label: "Orders", icon: Package },
          { href: user ? "/account" : "/login", label: "Account", icon: User },
        ].map((item) => {
          const active =
            pathname === item.href ||
            (item.href !== "/home" && pathname.startsWith(item.href));
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex flex-col items-center justify-center gap-0.5 px-3 py-1 rounded-xl text-[11px] font-medium transition ${
                active ? "text-[#478D19] font-bold" : "text-gray-500"
              }`}
            >
              <Icon className={`w-5 h-5 ${active ? "stroke-[2.4]" : ""}`} />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      {/* Mobile Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 md:hidden flex">
          <div
            className="fixed inset-0 z-40 bg-black/45 backdrop-blur-[1px]"
            onClick={() => setDrawerOpen(false)}
          />
          <div className="relative z-50 w-72 max-w-[85vw] bg-white h-full p-5 flex flex-col justify-between shadow-2xl overflow-y-auto">
            <div>
              <div className="flex items-center justify-between pb-4 border-b border-[#E5EEDB]">
                <Link
                  href="/home"
                  onClick={() => setDrawerOpen(false)}
                  className="flex items-center gap-2"
                >
                  <img src="/images/logo.png" alt="THE VEGGIES" className="w-9 h-9 rounded-full" />
                  <span className="font-extrabold text-[#478D19]">THE VEGGIES</span>
                </Link>
                <button
                  type="button"
                  aria-label="Close menu"
                  onClick={() => setDrawerOpen(false)}
                  className="p-1.5 rounded-lg hover:bg-gray-100 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="mt-4 space-y-1 text-sm font-semibold">
                {[
                  { href: "/home", label: "Home" },
                  { href: "/categories", label: "All Categories" },
                  { href: "/categories/leafy-vegetables", label: "Leafy Vegetables" },
                  { href: "/categories/root-vegetables", label: "Root Vegetables" },
                  { href: "/categories/exotic-vegetables", label: "Exotic Vegetables" },
                  { href: "/search", label: "Search Vegetables" },
                  { href: "/cart", label: "Your Cart" },
                  { href: "/orders", label: "My Orders" },
                  { href: "/account", label: "My Account" },
                  ...(user
                    ? []
                    : [
                        { href: "/login", label: "Login" },
                        { href: "/register", label: "Create Account (B2C / B2B)" },
                      ]),
                  ...(user?.role === "ADMIN" ? [{ href: "/admin", label: "Admin Dashboard" }] : []),
                ].map((link) => (
                  <button
                    key={link.href}
                    type="button"
                    onClick={() => {
                      setDrawerOpen(false);
                      router.push(link.href);
                    }}
                    className="w-full text-left block px-3.5 py-2.5 rounded-xl hover:bg-[#EFF8E5] text-[#1B2418] cursor-pointer"
                  >
                    {link.label}
                  </button>
                ))}
              </div>
            </div>
            <div className="pt-4 border-t border-[#E5EEDB] text-xs text-gray-500">
              {user ? `Signed in as ${user.name} (${user.accountType})` : "Welcome to THE VEGGIES"}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
