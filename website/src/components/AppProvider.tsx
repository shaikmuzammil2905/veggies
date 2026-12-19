"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import Link from "next/link";
import { FALLBACK_PRODUCTS } from "@/lib/fallback-catalog";
import { AppLanguage, translate } from "@/lib/i18n";

export interface Address {
  id: string;
  label: string;
  fullName: string;
  mobile: string;
  houseNo: string;
  street: string;
  area: string;
  city: string;
  state: string;
  pincode: string;
  instructions?: string | null;
  isDefault: boolean;
}

export interface UserSession {
  id: string;
  name: string;
  email?: string | null;
  mobile: string;
  accountType: "B2C" | "B2B";
  role: "CUSTOMER" | "ADMIN" | "STAFF" | "RIDER";
  businessStatus: "NONE" | "PENDING" | "APPROVED" | "REJECTED";
  businessProfile?: {
    businessName: string;
    businessType: string;
    contactPerson: string;
    gstNumber?: string | null;
    businessAddress: string;
    allowPayLater: boolean;
  } | null;
  riderProfile?: {
    id: string;
    riderCode: string;
    approvalStatus: string;
    isOnline: boolean;
    vehicleType: string;
    vehicleNumber: string;
    vehicleModel?: string | null;
    aadhaarNumber?: string | null;
    licenseNumber?: string | null;
    bankAccountName?: string | null;
    bankAccountNo?: string | null;
    ifscCode?: string | null;
    upiId?: string | null;
    currentLat?: number | null;
    currentLng?: number | null;
  } | null;
  addresses: Address[];
}

export interface CartItem {
  id: string;
  productId: string;
  slug: string;
  name: string;
  unit: string;
  stock: number;
  isAvailable: boolean;
  image: string;
  quantity: number;
  unitPrice: number;
  retailPrice: number;
  isB2BApplied: boolean;
  tierApplied: boolean;
  lineTotal: number;
}

export interface CartSummary {
  itemCount: number;
  totalUnits: number;
  itemTotal: number;
  discount: number;
  deliveryCharge: number;
  freeDeliveryAbove: number;
  taxAmount: number;
  totalPayable: number;
}

interface ToastState {
  message: string;
  type: "success" | "error";
  showCartLink?: boolean;
}

interface AppContextValue {
  user: UserSession | null;
  loadingUser: boolean;
  cartItems: CartItem[];
  cartSummary: CartSummary;
  wishlistIds: string[];
  selectedAddress: Address | null;
  setSelectedAddressId: (id: string) => void;
  refreshSession: () => Promise<void>;
  refreshCart: () => Promise<void>;
  addToCart: (
    productId: string,
    quantity?: number,
    showCartToast?: boolean,
    productHint?: {
      slug: string;
      name: string;
      unit: string;
      effectivePrice: number;
      b2cPrice: number;
      primaryImage: string;
      stock: number;
    }
  ) => Promise<boolean>;
  updateCartQty: (productId: string, quantity: number) => Promise<void>;
  removeFromCart: (productId: string) => Promise<void>;
  clearCart: () => Promise<void>;
  toggleWishlist: (productId: string) => Promise<void>;
  logout: () => Promise<void>;
  language: AppLanguage;
  setLanguage: (lang: AppLanguage) => void;
  t: (key: string) => string;
  showToast: (message: string, type?: "success" | "error", showCartLink?: boolean) => void;
}

const emptySummary: CartSummary = {
  itemCount: 0,
  totalUnits: 0,
  itemTotal: 0,
  discount: 0,
  deliveryCharge: 0,
  freeDeliveryAbove: 500,
  taxAmount: 0,
  totalPayable: 0,
};

const LOCAL_CART_KEY = "veggies_local_cart_v1";

function computeSummary(items: CartItem[]): CartSummary {
  const itemTotal = items.reduce((s, i) => s + i.lineTotal, 0);
  const retailTotal = items.reduce((s, i) => s + i.retailPrice * i.quantity, 0);
  const discount = Math.max(0, retailTotal - itemTotal);
  const freeDeliveryAbove = 500;
  const deliveryCharge = itemTotal === 0 || itemTotal >= freeDeliveryAbove ? 0 : 20;
  return {
    itemCount: items.length,
    totalUnits: items.reduce((s, i) => s + i.quantity, 0),
    itemTotal,
    discount,
    deliveryCharge,
    freeDeliveryAbove,
    taxAmount: 0,
    totalPayable: itemTotal + deliveryCharge,
  };
}

function readLocalCart(): CartItem[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(LOCAL_CART_KEY);
    return raw ? (JSON.parse(raw) as CartItem[]) : [];
  } catch {
    return [];
  }
}

function writeLocalCart(items: CartItem[]) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(LOCAL_CART_KEY, JSON.stringify(items));
  } catch {
    // ignore
  }
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserSession | null>(null);
  const [loadingUser, setLoadingUser] = useState(true);
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [cartSummary, setCartSummary] = useState<CartSummary>(emptySummary);
  const [wishlistIds, setWishlistIds] = useState<string[]>([]);
  const [selectedAddressId, setSelectedAddressId] = useState<string>("");
  const [toast, setToast] = useState<ToastState | null>(null);
  const [language, setLanguageState] = useState<AppLanguage>("en");

  useEffect(() => {
    try {
      const saved = localStorage.getItem("veggies_lang") as AppLanguage | null;
      if (saved && ["en", "te", "hi", "ur"].includes(saved)) {
        setLanguageState(saved);
      }
    } catch {
      // ignore
    }
  }, []);

  const setLanguage = useCallback((lang: AppLanguage) => {
    setLanguageState(lang);
    try {
      localStorage.setItem("veggies_lang", lang);
    } catch {
      // ignore
    }
  }, []);

  const t = useCallback((key: string) => translate(language, key), [language]);

  const showToast = useCallback(
    (message: string, type: "success" | "error" = "success", showCartLink = false) => {
      setToast({ message, type, showCartLink });
      setTimeout(() => {
        setToast((prev) => (prev?.message === message ? null : prev));
      }, 3600);
    },
    []
  );

  const syncLocalCartState = useCallback((items: CartItem[]) => {
    writeLocalCart(items);
    setCartItems(items);
    setCartSummary(computeSummary(items));
  }, []);

  const refreshCart = useCallback(async () => {
    try {
      const res = await fetch("/api/cart", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data.items) && data.items.length > 0) {
          setCartItems(data.items);
          setCartSummary(data.summary || computeSummary(data.items));
          return;
        }
      }
    } catch {
      // ignore
    }
    const local = readLocalCart();
    setCartItems(local);
    setCartSummary(computeSummary(local));
  }, []);

  const refreshWishlist = useCallback(async () => {
    try {
      const res = await fetch("/api/wishlist", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setWishlistIds(data.productIds || []);
      }
    } catch {
      // ignore
    }
  }, []);

  const refreshSession = useCallback(async () => {
    setLoadingUser(true);
    try {
      const res = await fetch("/api/auth/session", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setUser(data.user || null);
        if (data.user?.addresses?.length > 0) {
          const def =
            data.user.addresses.find((a: Address) => a.isDefault) || data.user.addresses[0];
          setSelectedAddressId((prev) => prev || def.id);
        }
      }
    } catch {
      setUser(null);
    } finally {
      setLoadingUser(false);
    }
  }, []);

  useEffect(() => {
    const t = setTimeout(() => {
      void refreshSession();
      void refreshCart();
      void refreshWishlist();
    }, 0);
    return () => clearTimeout(t);
  }, [refreshSession, refreshCart, refreshWishlist]);

  const addToCart = useCallback(
    async (
      productId: string,
      quantity = 1,
      showCartToast = true,
      productHint?: {
        slug: string;
        name: string;
        unit: string;
        effectivePrice: number;
        b2cPrice: number;
        primaryImage: string;
        stock: number;
      }
    ) => {
      try {
        const res = await fetch("/api/cart", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ productId, quantity }),
        });
        if (res.ok) {
          const data = await res.json();
          if (!data.stateless && Array.isArray(data.items)) {
            setCartItems(data.items);
            setCartSummary(data.summary || emptySummary);
            showToast("Added to cart!", "success", showCartToast);
            return true;
          }
        }
      } catch {
        // fallback to local cart below
      }

      // Local fallback cart so Add to Cart works smoothly for all users & Vercel serverless
      const existing = readLocalCart();
      const idx = existing.findIndex((i) => i.productId === productId);
      const fb = FALLBACK_PRODUCTS.find((p) => p.id === productId);
      const meta = productHint || fb;

      if (!meta && idx === -1) {
        showToast("Unable to add item right now.", "error");
        return false;
      }

      const next = [...existing];
      if (idx >= 0) {
        const item = next[idx];
        const newQty = item.quantity + quantity;
        next[idx] = { ...item, quantity: newQty, lineTotal: item.unitPrice * newQty };
      } else if (meta) {
        const isApprovedB2B =
          user?.accountType === "B2B" && user?.businessStatus === "APPROVED";
        const unitPrice =
          isApprovedB2B && fb ? fb.b2bPrice : meta.effectivePrice;
        next.push({
          id: `local-${productId}`,
          productId,
          slug: meta.slug,
          name: meta.name,
          unit: meta.unit,
          stock: meta.stock || 100,
          isAvailable: true,
          image: meta.primaryImage,
          quantity,
          unitPrice,
          retailPrice: meta.b2cPrice || unitPrice,
          isB2BApplied: isApprovedB2B,
          tierApplied: false,
          lineTotal: unitPrice * quantity,
        });
      }

      syncLocalCartState(next);
      showToast("Added to cart!", "success", showCartToast);
      return true;
    },
    [showToast, syncLocalCartState, user]
  );

  const updateCartQty = useCallback(
    async (productId: string, quantity: number) => {
      try {
        const res = await fetch("/api/cart", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ productId, quantity }),
        });
        if (res.ok) {
          const data = await res.json();
          if (!data.stateless && Array.isArray(data.items)) {
            setCartItems(data.items);
            setCartSummary(data.summary || emptySummary);
            return;
          }
        }
      } catch {
        // fallback below
      }

      const current = readLocalCart();
      const next =
        quantity <= 0
          ? current.filter((i) => i.productId !== productId)
          : current.map((i) =>
              i.productId === productId
                ? { ...i, quantity, lineTotal: i.unitPrice * quantity }
                : i
            );
      syncLocalCartState(next);
    },
    [syncLocalCartState]
  );

  const removeFromCart = useCallback(
    async (productId: string) => {
      try {
        const res = await fetch(`/api/cart?productId=${encodeURIComponent(productId)}`, {
          method: "DELETE",
        });
        if (res.ok) {
          const data = await res.json();
          if (!data.stateless && Array.isArray(data.items)) {
            setCartItems(data.items);
            setCartSummary(data.summary || emptySummary);
            showToast("Item removed from cart");
            return;
          }
        }
      } catch {
        // fallback below
      }
      const next = readLocalCart().filter((i) => i.productId !== productId);
      syncLocalCartState(next);
      showToast("Item removed from cart");
    },
    [showToast, syncLocalCartState]
  );

  const clearCart = useCallback(async () => {
    try {
      await fetch("/api/cart", { method: "DELETE" });
    } catch {
      // ignore
    }
    syncLocalCartState([]);
    showToast("Cart cleared");
  }, [showToast, syncLocalCartState]);

  const toggleWishlist = useCallback(
    async (productId: string) => {
      try {
        const res = await fetch("/api/wishlist", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ productId }),
        });
        if (res.ok) {
          const data = await res.json();
          setWishlistIds((prev) =>
            data.wishlisted ? [...prev, productId] : prev.filter((id) => id !== productId)
          );
          showToast(data.wishlisted ? "Saved to wishlist" : "Removed from wishlist");
          return;
        }
      } catch {
        // local toggle fallback
      }
      setWishlistIds((prev) => {
        const exists = prev.includes(productId);
        showToast(exists ? "Removed from wishlist" : "Saved to wishlist");
        return exists ? prev.filter((id) => id !== productId) : [...prev, productId];
      });
    },
    [showToast]
  );

  const logout = useCallback(async () => {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      await fetch("/api/auth/session", { method: "DELETE" });
    } catch {
      // ignore
    } finally {
      if (typeof window !== "undefined") {
        localStorage.removeItem("token");
        localStorage.removeItem("user");
        localStorage.removeItem("cart_user");
        localStorage.removeItem("veggies_local_cart");
        sessionStorage.clear();
      }
      setUser(null);
      syncLocalCartState([]);
      setWishlistIds([]);
      showToast("Logged out successfully");
      if (typeof window !== "undefined") {
        window.location.href = "/login";
      }
    }
  }, [showToast, syncLocalCartState]);

  const selectedAddress =
    user?.addresses?.find((a) => a.id === selectedAddressId) ||
    user?.addresses?.[0] ||
    null;

  return (
    <AppContext.Provider
      value={{
        user,
        loadingUser,
        cartItems,
        cartSummary,
        wishlistIds,
        selectedAddress,
        setSelectedAddressId,
        refreshSession,
        refreshCart,
        addToCart,
        updateCartQty,
        removeFromCart,
        clearCart,
        toggleWishlist,
        logout,
        showToast,
        language,
        setLanguage,
        t,
      }}
    >
      {children}

      {toast && (
        <div className="fixed bottom-20 md:bottom-6 right-4 left-4 md:left-auto md:w-96 z-50 flex items-center justify-between gap-3 rounded-2xl px-4 py-3 shadow-xl border bg-white border-[#478D19]/30 animate-pop-in">
          <div className="flex items-center gap-2.5 text-sm font-medium">
            <span
              className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                toast.type === "error" ? "bg-red-500" : "bg-[#478D19]"
              }`}
            />
            <span className={toast.type === "error" ? "text-red-700" : "text-[#222222]"}>
              {toast.message}
            </span>
          </div>
          {toast.showCartLink && toast.type === "success" && (
            <Link
              href="/cart"
              onClick={() => setToast(null)}
              className="shrink-0 text-xs font-semibold px-3 py-1.5 rounded-lg bg-[#478D19] text-white hover:bg-[#28630E]"
            >
              View Cart
            </Link>
          )}
        </div>
      )}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used inside AppProvider");
  return ctx;
}
