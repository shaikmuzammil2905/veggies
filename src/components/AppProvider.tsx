"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import Link from "next/link";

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
  role: "CUSTOMER" | "ADMIN";
  businessStatus: "NONE" | "PENDING" | "APPROVED" | "REJECTED";
  businessProfile?: {
    businessName: string;
    businessType: string;
    contactPerson: string;
    gstNumber?: string | null;
    businessAddress: string;
    allowPayLater: boolean;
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
  addToCart: (productId: string, quantity?: number, showCartToast?: boolean) => Promise<boolean>;
  updateCartQty: (productId: string, quantity: number) => Promise<void>;
  removeFromCart: (productId: string) => Promise<void>;
  clearCart: () => Promise<void>;
  toggleWishlist: (productId: string) => Promise<void>;
  logout: () => Promise<void>;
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

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserSession | null>(null);
  const [loadingUser, setLoadingUser] = useState(true);
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [cartSummary, setCartSummary] = useState<CartSummary>(emptySummary);
  const [wishlistIds, setWishlistIds] = useState<string[]>([]);
  const [selectedAddressId, setSelectedAddressId] = useState<string>("");
  const [toast, setToast] = useState<ToastState | null>(null);

  const showToast = useCallback(
    (message: string, type: "success" | "error" = "success", showCartLink = false) => {
      setToast({ message, type, showCartLink });
      setTimeout(() => {
        setToast((prev) => (prev?.message === message ? null : prev));
      }, 3600);
    },
    []
  );

  const refreshCart = useCallback(async () => {
    try {
      const res = await fetch("/api/cart", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setCartItems(data.items || []);
        setCartSummary(data.summary || emptySummary);
      }
    } catch {
      // ignore
    }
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
          const def = data.user.addresses.find((a: Address) => a.isDefault) || data.user.addresses[0];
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
    async (productId: string, quantity = 1, showCartToast = true) => {
      const res = await fetch("/api/cart", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productId, quantity }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "Please login to add to cart.", "error");
        return false;
      }
      setCartItems(data.items || []);
      setCartSummary(data.summary || emptySummary);
      showToast("Added to cart!", "success", showCartToast);
      return true;
    },
    [showToast]
  );

  const updateCartQty = useCallback(
    async (productId: string, quantity: number) => {
      const res = await fetch("/api/cart", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productId, quantity }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "Failed to update quantity.", "error");
        return;
      }
      setCartItems(data.items || []);
      setCartSummary(data.summary || emptySummary);
    },
    [showToast]
  );

  const removeFromCart = useCallback(
    async (productId: string) => {
      const res = await fetch(`/api/cart?productId=${encodeURIComponent(productId)}`, {
        method: "DELETE",
      });
      if (res.ok) {
        const data = await res.json();
        setCartItems(data.items || []);
        setCartSummary(data.summary || emptySummary);
        showToast("Item removed from cart");
      }
    },
    [showToast]
  );

  const clearCart = useCallback(async () => {
    const res = await fetch("/api/cart", { method: "DELETE" });
    if (res.ok) {
      setCartItems([]);
      setCartSummary(emptySummary);
      showToast("Cart cleared");
    }
  }, [showToast]);

  const toggleWishlist = useCallback(
    async (productId: string) => {
      const res = await fetch("/api/wishlist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productId }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "Please login to save favorites.", "error");
        return;
      }
      setWishlistIds((prev) =>
        data.wishlisted ? [...prev, productId] : prev.filter((id) => id !== productId)
      );
      showToast(data.wishlisted ? "Saved to wishlist" : "Removed from wishlist");
    },
    [showToast]
  );

  const logout = useCallback(async () => {
    await fetch("/api/auth/session", { method: "DELETE" });
    setUser(null);
    setCartItems([]);
    setCartSummary(emptySummary);
    setWishlistIds([]);
    showToast("Logged out successfully");
  }, [showToast]);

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
