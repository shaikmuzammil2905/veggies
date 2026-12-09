"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useApp } from "@/components/AppProvider";

export default function RiderRootPage() {
  const { user, loadingUser } = useApp();
  const router = useRouter();

  useEffect(() => {
    if (loadingUser) return;
    if (user?.role === "RIDER") {
      router.replace("/rider/dashboard");
    } else {
      router.replace("/rider/login");
    }
  }, [user, loadingUser, router]);

  return (
    <div className="min-h-screen bg-[#EAF7E9] flex items-center justify-center">
      <div className="w-10 h-10 rounded-full border-4 border-[#087C2C] border-t-transparent animate-spin" />
    </div>
  );
}
