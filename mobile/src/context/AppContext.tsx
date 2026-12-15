import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import * as Notifications from "expo-notifications";
import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  apiFetch,
  getApiBaseUrl,
  initApiClient,
  setApiBaseUrl as persistApiBaseUrl,
  setAuthToken,
} from "../api/client";
import {
  Address,
  CartItem,
  CartSummary,
  NotificationItem,
  OrderRecord,
  UserSession,
} from "../types";
import {
  registerForExpoPushNotificationsAsync,
  scheduleLocalExpoNotification,
  syncPushTokenWithBackend,
} from "../services/notifications";
import { BannerPayload } from "../components/InAppNotificationBanner";
import { AppLanguage, translate } from "../i18n";

const EMPTY_SUMMARY: CartSummary = {
  itemCount: 0,
  totalUnits: 0,
  itemTotal: 0,
  discount: 0,
  deliveryCharge: 0,
  freeDeliveryAbove: 500,
  taxAmount: 0,
  totalPayable: 0,
};

interface ProductHint {
  slug: string;
  name: string;
  unit: string;
  effectivePrice: number;
  b2cPrice: number;
  primaryImage: string;
  stock: number;
}

interface AppContextValue {
  user: UserSession | null;
  loadingUser: boolean;
  apiUrl: string;
  expoPushToken: string | null;
  cartItems: CartItem[];
  cartSummary: CartSummary;
  wishlistIds: string[];
  addresses: Address[];
  localOrders: OrderRecord[];
  selectedAddress: Address | null;
  setSelectedAddressId: (id: string) => void;
  addLocalAddress: (addr: Address) => Promise<void>;
  addLocalOrder: (order: OrderRecord) => Promise<void>;
  addLocalNotification: (params: {
    title: string;
    message: string;
    type?: string;
    link?: string | null;
  }) => Promise<void>;
  notifications: NotificationItem[];
  unreadCount: number;
  banner: BannerPayload | null;
  dismissBanner: () => void;
  showInAppBanner: (payload: BannerPayload) => void;
  updateApiUrl: (url: string) => Promise<void>;
  refreshSession: () => Promise<void>;
  refreshCart: () => Promise<void>;
  refreshNotifications: () => Promise<void>;
  completeAuth: (token: string | null, userData: UserSession) => Promise<void>;
  addToCart: (productId: string, quantity?: number, hint?: ProductHint) => Promise<boolean>;
  updateCartQty: (productId: string, quantity: number) => Promise<void>;
  removeFromCart: (productId: string) => Promise<void>;
  clearCart: () => Promise<void>;
  toggleWishlist: (productId: string) => Promise<void>;
  markNotificationRead: (id?: string) => Promise<void>;
  deleteNotification: (id: string) => Promise<void>;
  clearAllNotifications: () => Promise<void>;
  sendTestPush: () => Promise<void>;
  logout: () => Promise<void>;
  language: AppLanguage;
  setLanguage: (lang: AppLanguage) => Promise<void>;
  t: (key: string) => string;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({
  children,
  onNotificationNavigate,
}: {
  children: React.ReactNode;
  onNotificationNavigate?: (link?: string | null) => void;
}) {
  const [user, setUser] = useState<UserSession | null>(null);
  const [loadingUser, setLoadingUser] = useState(true);
  const [apiUrl, setApiUrl] = useState(getApiBaseUrl());
  const [expoPushToken, setExpoPushToken] = useState<string | null>(null);
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [cartSummary, setCartSummary] = useState<CartSummary>(EMPTY_SUMMARY);
  const [wishlistIds, setWishlistIds] = useState<string[]>([]);
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [localOrders, setLocalOrders] = useState<OrderRecord[]>([]);
  const [selectedAddressId, setSelectedAddressId] = useState<string | null>(null);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [banner, setBanner] = useState<BannerPayload | null>(null);
  const [language, setLanguageState] = useState<AppLanguage>("en");

  useEffect(() => {
    AsyncStorage.getItem("veggies_lang")
      .then((saved) => {
        if (saved && ["en", "te", "hi", "ur"].includes(saved)) {
          setLanguageState(saved as AppLanguage);
        }
      })
      .catch(() => {});
  }, []);

  const setLanguage = useCallback(async (lang: AppLanguage) => {
    setLanguageState(lang);
    await AsyncStorage.setItem("veggies_lang", lang).catch(() => {});
  }, []);

  const t = useCallback((key: string) => translate(language, key), [language]);

  const bannerTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const dismissBanner = useCallback(() => {
    setBanner(null);
  }, []);

  const showInAppBanner = useCallback((payload: BannerPayload) => {
    if (bannerTimerRef.current) clearTimeout(bannerTimerRef.current);
    setBanner(payload);
    bannerTimerRef.current = setTimeout(() => {
      setBanner(null);
    }, 4500);
  }, []);

  const recomputeLocalCart = useCallback(
    (items: CartItem[], ownerId?: string | null) => {
      const itemTotal = items.reduce((s, i) => s + i.lineTotal, 0);
      const totalUnits = items.reduce((s, i) => s + i.quantity, 0);
      const deliveryCharge = itemTotal > 0 && itemTotal < 500 ? 20 : 0;
      setCartItems(items);
      setCartSummary({
        itemCount: items.length,
        totalUnits,
        itemTotal,
        discount: 0,
        deliveryCharge,
        freeDeliveryAbove: 500,
        taxAmount: 0,
        totalPayable: itemTotal + deliveryCharge,
      });
      const storageKey = `veggies_cart_${ownerId || "guest"}`;
      AsyncStorage.setItem(storageKey, JSON.stringify(items)).catch(() => {});
    },
    []
  );

  const refreshCart = useCallback(
    async (ownerId?: string | null) => {
      const targetId = ownerId ?? user?.id ?? "guest";
      const storageKey = `veggies_cart_${targetId}`;
      try {
        const data = await apiFetch<{
          stateless?: boolean;
          items?: CartItem[];
          summary?: CartSummary;
        }>("/api/cart", {
          cache: "no-store",
        });
        if (!data.stateless && Array.isArray(data.items)) {
          setCartItems(data.items);
          setCartSummary(data.summary || EMPTY_SUMMARY);
          AsyncStorage.setItem(storageKey, JSON.stringify(data.items)).catch(() => {});
          return;
        }
      } catch {
        // fall through to per-user AsyncStorage cart
      }
      try {
        const saved = await AsyncStorage.getItem(storageKey);
        if (saved) {
          const parsed = JSON.parse(saved) as CartItem[];
          recomputeLocalCart(parsed, targetId);
          return;
        }
      } catch {
        // ignore
      }
      setCartItems([]);
      setCartSummary(EMPTY_SUMMARY);
    },
    [recomputeLocalCart, user?.id]
  );

  const refreshWishlist = useCallback(async () => {
    try {
      const data = await apiFetch<{ items?: { productId: string }[] }>("/api/wishlist", {
        cache: "no-store",
      });
      setWishlistIds((data.items || []).map((i) => i.productId));
    } catch {
      // ignore
    }
  }, []);

  const refreshNotifications = useCallback(async (explicitUserId?: string) => {
    const targetId = explicitUserId || user?.id;
    let savedLocal: NotificationItem[] = [];
    if (targetId) {
      try {
        const raw = await AsyncStorage.getItem(`veggies_notifications_${targetId}`);
        savedLocal = raw ? (JSON.parse(raw) as NotificationItem[]) : [];
      } catch {
        savedLocal = [];
      }
    }

    try {
      const data = await apiFetch<{ notifications?: NotificationItem[] }>("/api/notifications", {
        cache: "no-store",
      });
      const apiList = data.notifications || [];
      const apiIds = new Set(apiList.map((n) => n.id));
      const merged = [
        ...apiList,
        ...savedLocal.filter((n) => !apiIds.has(n.id)),
      ].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      setNotifications(merged);
    } catch {
      if (savedLocal.length > 0) {
        setNotifications(savedLocal);
      }
    }
  }, [user?.id]);

  const registerAndSyncPush = useCallback(async (loggedInUser: UserSession | null) => {
    const token = await registerForExpoPushNotificationsAsync();
    if (token) {
      setExpoPushToken(token);
      if (loggedInUser) {
        await syncPushTokenWithBackend(token);
      }
    }
  }, []);

  const refreshSession = useCallback(async () => {
    try {
      const data = await apiFetch<{ user?: UserSession | null }>("/api/auth/session", {
        cache: "no-store",
      });
      const current = data.user || null;
      setUser(current);
      if (current) {
        let mergedAddrs: Address[] = current.addresses || [];
        try {
          const addrRes = await apiFetch<{ addresses?: Address[]; stateless?: boolean }>(
            "/api/addresses",
            { cache: "no-store" }
          );
          if (!addrRes.stateless && Array.isArray(addrRes.addresses) && addrRes.addresses.length > 0) {
            mergedAddrs = addrRes.addresses;
          }
        } catch {
          // ignore
        }

        const addrKey = `veggies_addresses_${current.id}`;
        try {
          const savedRaw = await AsyncStorage.getItem(addrKey);
          const savedAddrs = savedRaw ? (JSON.parse(savedRaw) as Address[]) : [];
          if (mergedAddrs.length === 0 && savedAddrs.length > 0) {
            mergedAddrs = savedAddrs;
          } else if (savedAddrs.length > 0) {
            const existingIds = new Set(mergedAddrs.map((a) => a.id));
            mergedAddrs = [
              ...mergedAddrs,
              ...savedAddrs.filter((a) => !existingIds.has(a.id)),
            ];
          }
          await AsyncStorage.setItem(addrKey, JSON.stringify(mergedAddrs));
        } catch {
          // ignore
        }

        setAddresses(mergedAddrs);
        if (mergedAddrs.length > 0) {
          const def = mergedAddrs.find((a) => a.isDefault) || mergedAddrs[0];
          setSelectedAddressId((prev) =>
            prev && mergedAddrs.some((a) => a.id === prev) ? prev : def.id
          );
        } else {
          setSelectedAddressId(null);
        }

        try {
          const savedOrdersRaw = await AsyncStorage.getItem(`veggies_orders_${current.id}`);
          setLocalOrders(savedOrdersRaw ? (JSON.parse(savedOrdersRaw) as OrderRecord[]) : []);
        } catch {
          setLocalOrders([]);
        }

        await Promise.all([
          refreshCart(current.id),
          refreshWishlist(),
          refreshNotifications(current.id),
        ]);
        registerAndSyncPush(current);
      } else {
        setAddresses([]);
        setLocalOrders([]);
        setSelectedAddressId(null);
        setNotifications([]);
        await refreshCart("guest");
      }
    } catch {
      setUser(null);
    } finally {
      setLoadingUser(false);
    }
  }, [registerAndSyncPush, refreshCart, refreshNotifications, refreshWishlist]);

  useEffect(() => {
    (async () => {
      const { baseUrl } = await initApiClient();
      setApiUrl(baseUrl);
      await refreshSession();
    })();
  }, [refreshSession]);

  // Listen for incoming Expo push notifications (foreground) and taps (background/killed)
  useEffect(() => {
    const receivedSub = Notifications.addNotificationReceivedListener((notification) => {
      const content = notification.request.content;
      showInAppBanner({
        title: content.title || "THE VEGGIES",
        message: content.body || "You have a new update.",
        type: ((content.data?.type as string) || "INFO") as BannerPayload["type"],
        link: (content.data?.link as string) || "/account/notifications",
      });
      refreshNotifications();
    });

    const responseSub = Notifications.addNotificationResponseReceivedListener((response) => {
      const data = response.notification.request.content.data as { link?: string } | undefined;
      if (onNotificationNavigate) {
        onNotificationNavigate(data?.link || "/account/notifications");
      }
    });

    return () => {
      receivedSub.remove();
      responseSub.remove();
    };
  }, [onNotificationNavigate, refreshNotifications, showInAppBanner]);

  const updateApiUrl = useCallback(
    async (url: string) => {
      const updated = await persistApiBaseUrl(url);
      setApiUrl(updated);
      showInAppBanner({
        title: "Backend URL Updated",
        message: `Connected to ${updated}`,
        type: "INFO",
      });
      await refreshSession();
    },
    [refreshSession, showInAppBanner]
  );

  const completeAuth = useCallback(
    async (token: string | null, userData: UserSession) => {
      if (token) {
        await setAuthToken(token);
      }
      setUser(userData);
      await refreshSession();
    },
    [refreshSession]
  );

  const addToCart = useCallback(
    async (productId: string, quantity = 1, hint?: ProductHint): Promise<boolean> => {
      const ownerId = user?.id || "guest";

      if (hint) {
        const existing = cartItems.find((c) => c.productId === productId);
        const nextQty = (existing?.quantity || 0) + quantity;
        const updated = existing
          ? cartItems.map((c) =>
              c.productId === productId
                ? { ...c, quantity: nextQty, lineTotal: nextQty * c.unitPrice }
                : c
            )
          : [
              ...cartItems,
              {
                id: `${ownerId}-${productId}`,
                productId,
                slug: hint.slug,
                name: hint.name,
                unit: hint.unit,
                stock: hint.stock,
                isAvailable: true,
                image: hint.primaryImage,
                quantity,
                unitPrice: hint.effectivePrice,
                retailPrice: hint.b2cPrice,
                isB2BApplied: false,
                tierApplied: false,
                lineTotal: quantity * hint.effectivePrice,
              },
            ];
        recomputeLocalCart(updated, ownerId);
      }

      if (user) {
        try {
          const res = await apiFetch<{
            stateless?: boolean;
            items?: CartItem[];
            summary?: CartSummary;
          }>("/api/cart", {
            method: "POST",
            body: JSON.stringify({ productId, quantity }),
          });
          if (!res.stateless && Array.isArray(res.items)) {
            setCartItems(res.items);
            setCartSummary(res.summary || EMPTY_SUMMARY);
          }
        } catch {
          // keep local per-user cart when backend DB is unavailable
        }
      }

      showInAppBanner({
        title: "Added to Cart",
        message: `${hint?.name || "Item"} added to your basket.`,
        type: "INFO",
        link: "/cart",
      });
      return true;
    },
    [cartItems, recomputeLocalCart, showInAppBanner, user]
  );

  const updateCartQty = useCallback(
    async (productId: string, quantity: number) => {
      const ownerId = user?.id || "guest";
      if (quantity <= 0) {
        recomputeLocalCart(
          cartItems.filter((c) => c.productId !== productId),
          ownerId
        );
      } else {
        recomputeLocalCart(
          cartItems.map((c) =>
            c.productId === productId
              ? { ...c, quantity, lineTotal: quantity * c.unitPrice }
              : c
          ),
          ownerId
        );
      }

      if (user) {
        try {
          const res = await apiFetch<{
            stateless?: boolean;
            items?: CartItem[];
            summary?: CartSummary;
          }>("/api/cart", {
            method: "PATCH",
            body: JSON.stringify({ productId, quantity }),
          });
          if (!res.stateless && Array.isArray(res.items)) {
            setCartItems(res.items);
            setCartSummary(res.summary || EMPTY_SUMMARY);
          }
        } catch {
          // keep local per-user cart
        }
      }
    },
    [cartItems, recomputeLocalCart, user]
  );

  const removeFromCart = useCallback(
    async (productId: string) => {
      await updateCartQty(productId, 0);
    },
    [updateCartQty]
  );

  const clearCart = useCallback(async () => {
    if (user) {
      await apiFetch("/api/cart", { method: "DELETE" });
    }
    setCartItems([]);
    setCartSummary(EMPTY_SUMMARY);
  }, [user]);

  const toggleWishlist = useCallback(
    async (productId: string) => {
      if (!user) {
        showInAppBanner({
          title: "Sign In Required",
          message: "Please sign in to save items to your wishlist.",
          type: "INFO",
          link: "/login",
        });
        return;
      }
      try {
        const data = await apiFetch<{ wishlisted: boolean }>("/api/wishlist", {
          method: "POST",
          body: JSON.stringify({ productId }),
        });
        setWishlistIds((prev) =>
          data.wishlisted
            ? Array.from(new Set([...prev, productId]))
            : prev.filter((id) => id !== productId)
        );
      } catch {
        // ignore
      }
    },
    [showInAppBanner, user]
  );

  const markNotificationRead = useCallback(
    async (id?: string) => {
      setNotifications((prev) => {
        const updated = prev.map((n) =>
          !id || n.id === id ? { ...n, isRead: true } : n
        );
        if (user?.id) {
          AsyncStorage.setItem(
            `veggies_notifications_${user.id}`,
            JSON.stringify(updated.filter((n) => n.id.startsWith("loc-")))
          ).catch(() => {});
        }
        return updated;
      });
      try {
        await apiFetch("/api/notifications", {
          method: "PATCH",
          body: JSON.stringify(id ? { id } : { markAll: true }),
        });
      } catch {
        // keep local read state
      }
    },
    [user?.id]
  );

  const deleteNotification = useCallback(
    async (id: string) => {
      setNotifications((prev) => {
        const updated = prev.filter((n) => n.id !== id);
        if (user?.id) {
          AsyncStorage.setItem(
            `veggies_notifications_${user.id}`,
            JSON.stringify(updated.filter((n) => n.id.startsWith("loc-")))
          ).catch(() => {});
        }
        return updated;
      });
      if (!id.startsWith("loc-")) {
        try {
          await apiFetch(`/api/notifications?id=${encodeURIComponent(id)}`, {
            method: "DELETE",
          });
        } catch {
          // keep local deletion
        }
      }
    },
    [user?.id]
  );

  const clearAllNotifications = useCallback(async () => {
    setNotifications([]);
    if (user?.id) {
      await AsyncStorage.removeItem(`veggies_notifications_${user.id}`).catch(() => {});
    }
    try {
      await apiFetch("/api/notifications?clearAll=true", {
        method: "DELETE",
      });
    } catch {
      // keep local clear
    }
  }, [user?.id]);

  const sendTestPush = useCallback(async () => {
    try {
      if (user) {
        await apiFetch("/api/notifications/test-push", {
          method: "POST",
          body: JSON.stringify({
            title: "THE VEGGIES Fresh Update",
            message: "Farm-fresh produce is packed and ready for your next-day slot!",
          }),
        });
        await refreshNotifications();
      }
      // Also fire an immediate local Expo notification so it works even on emulator / offline
      await scheduleLocalExpoNotification({
        title: "THE VEGGIES Fresh Update",
        body: "Farm-fresh produce is packed and ready for your next-day slot!",
        data: { link: "/account/notifications", type: "ORDER" },
      });
    } catch (err) {
      showInAppBanner({
        title: "Notification Error",
        message: err instanceof Error ? err.message : "Could not send test notification",
        type: "ERROR",
      });
    }
  }, [refreshNotifications, showInAppBanner, user]);

  const addLocalAddress = useCallback(
    async (addr: Address) => {
      const next = [addr, ...addresses.filter((a) => a.id !== addr.id)];
      setAddresses(next);
      setSelectedAddressId(addr.id);
      if (user?.id) {
        await AsyncStorage.setItem(
          `veggies_addresses_${user.id}`,
          JSON.stringify(next)
        ).catch(() => {});
      }
    },
    [addresses, user?.id]
  );

  const addLocalOrder = useCallback(
    async (order: OrderRecord) => {
      const next = [order, ...localOrders.filter((o) => o.orderNumber !== order.orderNumber)];
      setLocalOrders(next);
      if (user?.id) {
        await AsyncStorage.setItem(
          `veggies_orders_${user.id}`,
          JSON.stringify(next)
        ).catch(() => {});
      }
    },
    [localOrders, user?.id]
  );

  const addLocalNotification = useCallback(
    async (params: {
      title: string;
      message: string;
      type?: string;
      link?: string | null;
    }) => {
      const item: NotificationItem = {
        id: `loc-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        title: params.title,
        message: params.message,
        type: params.type || "ORDER",
        isRead: false,
        link: params.link || null,
        createdAt: new Date().toISOString(),
      };
      setNotifications((prev) => {
        const next = [item, ...prev];
        if (user?.id) {
          AsyncStorage.setItem(
            `veggies_notifications_${user.id}`,
            JSON.stringify(next.filter((n) => n.id.startsWith("loc-")))
          ).catch(() => {});
        }
        return next;
      });
      showInAppBanner({
        title: params.title,
        message: params.message,
        type: "INFO",
      });
      scheduleLocalExpoNotification({
        title: params.title,
        body: params.message,
        data: params.link ? { link: params.link } : {},
      }).catch(() => {});
    },
    [showInAppBanner, user?.id]
  );

  const logout = useCallback(async () => {
    try {
      if (expoPushToken) {
        await apiFetch("/api/notifications/push-token", {
          method: "DELETE",
          body: JSON.stringify({ token: expoPushToken }),
        }).catch(() => {});
      }
      await apiFetch("/api/auth/session", { method: "DELETE" }).catch(() => {});
    } finally {
      await setAuthToken(null);
      setUser(null);
      setAddresses([]);
      setLocalOrders([]);
      setSelectedAddressId(null);
      setCartItems([]);
      setCartSummary(EMPTY_SUMMARY);
      setWishlistIds([]);
      setNotifications([]);
    }
  }, [expoPushToken]);

  const selectedAddress =
    addresses.find((a) => a.id === selectedAddressId) || addresses[0] || null;

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  return (
    <AppContext.Provider
      value={{
        user,
        loadingUser,
        apiUrl,
        expoPushToken,
        cartItems,
        cartSummary,
        wishlistIds,
        addresses,
        localOrders,
        selectedAddress,
        setSelectedAddressId,
        addLocalAddress,
        addLocalOrder,
        addLocalNotification,
        notifications,
        unreadCount,
        banner,
        dismissBanner,
        showInAppBanner,
        updateApiUrl,
        refreshSession,
        refreshCart,
        refreshNotifications,
        completeAuth,
        addToCart,
        updateCartQty,
        removeFromCart,
        clearCart,
        toggleWishlist,
        markNotificationRead,
        deleteNotification,
        clearAllNotifications,
        sendTestPush,
        logout,
        language,
        setLanguage,
        t,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used inside AppProvider");
  return ctx;
}
