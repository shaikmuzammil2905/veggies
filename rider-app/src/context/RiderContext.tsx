import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import * as Location from "expo-location";
import { apiFetch, initRiderApiClient, setRiderToken } from "../api/client";
import {
  EarningRecord,
  EarningsSummary,
  RiderAssignment,
  RiderProfile,
  RiderStats,
  RiderUser,
} from "../types";

interface RiderContextValue {
  user: RiderUser | null;
  riderProfile: RiderProfile | null;
  stats: RiderStats;
  activeOrders: RiderAssignment[];
  allOrders: RiderAssignment[];
  earningsSummary: EarningsSummary;
  earningsList: EarningRecord[];
  loading: boolean;
  login: (identifier: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  refreshDashboard: () => Promise<void>;
  refreshOrders: (filter?: string) => Promise<void>;
  refreshEarnings: () => Promise<void>;
  toggleOnline: () => Promise<void>;
  syncGpsLocation: () => Promise<{ lat: number; lng: number } | null>;
  updateAssignmentStatus: (
    assignmentId: string,
    status: string,
    extra?: { deliveryOtp?: string; failureReason?: string; remarks?: string }
  ) => Promise<void>;
}

const EMPTY_STATS: RiderStats = {
  todaysOrders: 0,
  completed: 0,
  onTheWay: 0,
  cancelled: 0,
  todaysEarnings: 0,
};

const EMPTY_EARNINGS: EarningsSummary = {
  today: 0,
  weekly: 0,
  monthly: 0,
  lifetime: 0,
  pendingSettlement: 0,
  paidSettlement: 0,
  completedDeliveries: 0,
};

const RiderContext = createContext<RiderContextValue | undefined>(undefined);

export function RiderProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<RiderUser | null>(null);
  const [riderProfile, setRiderProfile] = useState<RiderProfile | null>(null);
  const [stats, setStats] = useState<RiderStats>(EMPTY_STATS);
  const [activeOrders, setActiveOrders] = useState<RiderAssignment[]>([]);
  const [allOrders, setAllOrders] = useState<RiderAssignment[]>([]);
  const [earningsSummary, setEarningsSummary] = useState<EarningsSummary>(EMPTY_EARNINGS);
  const [earningsList, setEarningsList] = useState<EarningRecord[]>([]);
  const [loading, setLoading] = useState(true);

  const refreshDashboard = useCallback(async () => {
    try {
      const data = await apiFetch<{
        rider?: RiderProfile;
        stats?: RiderStats;
        activeOrders?: RiderAssignment[];
      }>("/api/rider/dashboard", { cache: "no-store" });
      if (data.rider) setRiderProfile(data.rider);
      if (data.stats) setStats(data.stats);
      setActiveOrders(data.activeOrders || []);
    } catch {
      // ignore if offline
    }
  }, []);

  const refreshOrders = useCallback(async (filter = "ALL") => {
    try {
      const data = await apiFetch<{ assignments?: RiderAssignment[] }>(
        `/api/rider/orders?filter=${encodeURIComponent(filter)}`,
        { cache: "no-store" }
      );
      setAllOrders(data.assignments || []);
    } catch {
      // ignore
    }
  }, []);

  const refreshEarnings = useCallback(async () => {
    try {
      const data = await apiFetch<{
        summary?: EarningsSummary;
        earnings?: EarningRecord[];
      }>("/api/rider/earnings", { cache: "no-store" });
      if (data.summary) setEarningsSummary(data.summary);
      setEarningsList(data.earnings || []);
    } catch {
      // ignore
    }
  }, []);

  const refreshSession = useCallback(async () => {
    try {
      const res = await apiFetch<{ user?: RiderUser | null }>("/api/auth/session", {
        cache: "no-store",
      });
      if (res.user && res.user.role === "RIDER") {
        setUser(res.user);
        if (res.user.riderProfile) setRiderProfile(res.user.riderProfile);
        await Promise.all([refreshDashboard(), refreshOrders("ALL"), refreshEarnings()]);
      } else {
        setUser(null);
      }
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, [refreshDashboard, refreshEarnings, refreshOrders]);

  useEffect(() => {
    (async () => {
      await initRiderApiClient();
      await refreshSession();
    })();
  }, [refreshSession]);

  const login = useCallback(
    async (identifier: string, password: string) => {
      const data = await apiFetch<{
        ok: boolean;
        token?: string;
        user: RiderUser;
      }>("/api/auth/login", {
        method: "POST",
        body: JSON.stringify({ identifier: identifier.trim(), password }),
      });

      if (data.user?.role !== "RIDER") {
        throw new Error("This account is not a Delivery Partner (RIDER) account.");
      }

      if (data.token) {
        await setRiderToken(data.token);
      }
      setUser(data.user);
      if (data.user.riderProfile) setRiderProfile(data.user.riderProfile);
      await Promise.all([refreshDashboard(), refreshOrders("ALL"), refreshEarnings()]);
    },
    [refreshDashboard, refreshEarnings, refreshOrders]
  );

  const logout = useCallback(async () => {
    try {
      await apiFetch("/api/auth/session", { method: "DELETE" }).catch(() => {});
    } finally {
      await setRiderToken(null);
      setUser(null);
      setRiderProfile(null);
      setStats(EMPTY_STATS);
      setActiveOrders([]);
      setAllOrders([]);
      setEarningsSummary(EMPTY_EARNINGS);
      setEarningsList([]);
    }
  }, []);

  const toggleOnline = useCallback(async () => {
    const nextOnline = !(riderProfile?.isOnline ?? false);
    setRiderProfile((prev) => (prev ? { ...prev, isOnline: nextOnline } : prev));
    try {
      const data = await apiFetch<{ riderProfile?: RiderProfile }>("/api/rider/dashboard", {
        method: "PATCH",
        body: JSON.stringify({ isOnline: nextOnline }),
      });
      if (data.riderProfile) {
        setRiderProfile((prev) => ({ ...(prev || {}), ...data.riderProfile! }));
      }
    } catch {
      // revert on error
      setRiderProfile((prev) => (prev ? { ...prev, isOnline: !nextOnline } : prev));
    }
  }, [riderProfile?.isOnline]);

  const syncGpsLocation = useCallback(async () => {
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") return null;
      const loc = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });
      const coords = { lat: loc.coords.latitude, lng: loc.coords.longitude };
      await apiFetch("/api/rider/dashboard", {
        method: "PATCH",
        body: JSON.stringify({
          currentLat: coords.lat,
          currentLng: coords.lng,
        }),
      }).catch(() => {});
      setRiderProfile((prev) =>
        prev ? { ...prev, currentLat: coords.lat, currentLng: coords.lng } : prev
      );
      return coords;
    } catch {
      return null;
    }
  }, []);

  const updateAssignmentStatus = useCallback(
    async (
      assignmentId: string,
      status: string,
      extra?: { deliveryOtp?: string; failureReason?: string; remarks?: string }
    ) => {
      await apiFetch(`/api/rider/orders/${encodeURIComponent(assignmentId)}`, {
        method: "PATCH",
        body: JSON.stringify({ status, ...(extra || {}) }),
      });
      await Promise.all([refreshDashboard(), refreshOrders("ALL"), refreshEarnings()]);
    },
    [refreshDashboard, refreshEarnings, refreshOrders]
  );

  return (
    <RiderContext.Provider
      value={{
        user,
        riderProfile,
        stats,
        activeOrders,
        allOrders,
        earningsSummary,
        earningsList,
        loading,
        login,
        logout,
        refreshDashboard,
        refreshOrders,
        refreshEarnings,
        toggleOnline,
        syncGpsLocation,
        updateAssignmentStatus,
      }}
    >
      {children}
    </RiderContext.Provider>
  );
}

export function useRider() {
  const ctx = useContext(RiderContext);
  if (!ctx) throw new Error("useRider must be used inside RiderProvider");
  return ctx;
}
