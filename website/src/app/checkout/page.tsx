"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Banknote,
  Calendar,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CreditCard,
  Landmark,
  MapPin,
  Plus,
  Smartphone,
  X,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { useApp } from "@/components/AppProvider";
import {
  MapboxAddressPicker,
  type AddressPickerValue,
} from "@/components/MapboxAddressPicker";
import { formatUnitLabel } from "@/lib/pricing";

interface DeliverySlot {
  id: string;
  label: string;
  startTime: string;
  endTime: string;
  deliveryCharge: number;
  freeDeliveryAbove: number;
}

export default function CheckoutPage() {
  const router = useRouter();
  const {
    user,
    cartItems,
    cartSummary,
    selectedAddress,
    setSelectedAddressId,
    refreshSession,
    refreshCart,
    clearCart,
    showToast,
  } = useApp();

  const [slots, setSlots] = useState<DeliverySlot[]>([
    {
      id: "slot-morning",
      label: "Morning Slot (6:00 AM - 9:00 AM)",
      startTime: "06:00",
      endTime: "09:00",
      deliveryCharge: 20,
      freeDeliveryAbove: 500,
    },
  ]);
  const [nextDayDate, setNextDayDate] = useState("Tomorrow");
  const [selectedSlotId, setSelectedSlotId] = useState("slot-morning");
  const [paymentMethod, setPaymentMethod] = useState<
    "UPI" | "CARD" | "NET_BANKING" | "COD" | "DIRECT_BILLING" | "PAY_ON_DELIVERY" | "CREDIT"
  >("UPI");
  const [hotelBillingMethods, setHotelBillingMethods] = useState<string[]>([
    "DIRECT_BILLING",
    "PAY_ON_DELIVERY",
    "ONLINE",
  ]);
  const [placementCoords, setPlacementCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const isB2B = user?.accountType === "B2B";

  // Address Popup Modal
  const [showAddressModal, setShowAddressModal] = useState(false);
  const [customAddress, setCustomAddress] = useState<
    (AddressPickerValue & { id: string; isDefault: boolean }) | null
  >(null);
  const [addrForm, setAddrForm] = useState<AddressPickerValue>({
    label: "Home",
    fullName: "",
    mobile: "",
    houseNo: "",
    businessName: "",
    street: "",
    area: "",
    landmark: "",
    city: "Hyderabad",
    state: "Telangana",
    pincode: "500049",
    instructions: "",
    lat: null,
    lng: null,
  });

  // Sandbox Gateway Modal
  const [sandboxPayment, setSandboxPayment] = useState<{
    orderId: string;
    orderNumber: string;
    razorpayOrderId: string;
    amount: number;
  } | null>(null);

  useEffect(() => {
    fetch("/api/store/config")
      .then((r) => r.json())
      .then((d) => {
        if (d.slots?.length > 0) {
          setSlots(d.slots);
          setSelectedSlotId(d.slots[0].id);
        }
        if (d.nextDayDate) setNextDayDate(d.nextDayDate);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!isB2B) return;
    fetch("/api/admin/hotel-pricing", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.config?.billingMethods?.length) {
          setHotelBillingMethods(d.config.billingMethods);
          const first = d.config.billingMethods[0];
          if (first === "DIRECT_BILLING" || first === "PAY_ON_DELIVERY" || first === "CREDIT") {
            setPaymentMethod(first);
          }
        }
      })
      .catch(() => {});
  }, [isB2B]);

  const selectedSlot = slots.find((s) => s.id === selectedSlotId) || slots[0];
  const deliveryCharge =
    selectedSlot && cartSummary.itemTotal < selectedSlot.freeDeliveryAbove
      ? selectedSlot.deliveryCharge
      : 0;
  const totalPayable = cartSummary.itemTotal + deliveryCharge + cartSummary.taxAmount;

  const handleAddAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    const localAddr = {
      id: `addr-${Date.now()}`,
      ...addrForm,
      isDefault: true,
    };
    setCustomAddress(localAddr);
    try {
      const res = await fetch("/api/addresses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...addrForm, isDefault: true }),
      });
      const data = await res.json();
      if (res.ok && data.address) {
        setCustomAddress({ ...localAddr, ...data.address });
        await refreshSession();
        setSelectedAddressId(data.address.id);
        setShowAddressModal(false);
        showToast("Address saved!");
        return;
      }
    } catch {
      // ignore
    }
    setShowAddressModal(false);
    showToast("Address updated for this order!");
  };

  const loadRazorpayScript = (): Promise<boolean> =>
    new Promise((resolve) => {
      if (typeof window === "undefined") return resolve(false);
      if ((window as unknown as { Razorpay?: unknown }).Razorpay) return resolve(true);
      const script = document.createElement("script");
      script.src = "https://checkout.razorpay.com/v1/checkout.js";
      script.onload = () => resolve(true);
      script.onerror = () => resolve(false);
      document.body.appendChild(script);
    });

  const handlePlaceOrder = async () => {
    const activeAddress = customAddress || selectedAddress || {
      id: "default-addr",
      label: "Home",
      fullName: user?.name || "Customer",
      mobile: user?.mobile || "9876543210",
      houseNo: "Flat 302",
      street: "Sai Residency",
      area: "Miyapur",
      city: "Hyderabad",
      state: "Telangana",
      pincode: "500049",
      isDefault: true,
    };

    setSubmitting(true);
    try {
      const idempotencyKey = `ord_${user?.id || "guest"}_${Date.now()}`;
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          addressId: activeAddress.id,
          slotId: isB2B ? "direct-b2b" : selectedSlot.id,
          paymentMethod,
          billingMethod: isB2B ? paymentMethod : paymentMethod === "COD" ? "PAY_ON_DELIVERY" : "ONLINE",
          placementLat: placementCoords?.lat ?? null,
          placementLng: placementCoords?.lng ?? null,
          deliveryLat: addrForm.lat ?? (activeAddress as { lat?: number | null }).lat ?? null,
          deliveryLng: addrForm.lng ?? (activeAddress as { lng?: number | null }).lng ?? null,
          idempotencyKey,
          items: cartItems,
          address: activeAddress,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        if (!data.requiresPayment) {
          await clearCart();
          await refreshCart();
          router.push(`/order-success/${data.order.orderNumber}`);
          return;
        }
        if (
          data.gatewayMode === "RAZORPAY" &&
          data.razorpayKeyId &&
          data.razorpayOrderId
        ) {
          const loaded = await loadRazorpayScript();
          if (!loaded) {
            showToast("Unable to load Razorpay Checkout. Please retry.", "error");
            return;
          }
          const RazorpayCtor = (
            window as unknown as {
              Razorpay: new (opts: Record<string, unknown>) => {
                open: () => void;
                on: (event: string, cb: (resp: { error?: { description?: string } }) => void) => void;
              };
            }
          ).Razorpay;
          const sanitizedContact = (activeAddress.mobile || user?.mobile || "")
            .replace(/\D/g, "")
            .slice(-10);
          const rzp = new RazorpayCtor({
            key: data.razorpayKeyId,
            amount: data.amount || Math.max(100, Math.round(totalPayable * 100)),
            currency: "INR",
            name: "THE VEGGIES",
            description: `Order #${data.order.orderNumber}`,
            order_id: data.razorpayOrderId,
            prefill: {
              name: activeAddress.fullName || user?.name || "Customer",
              email: user?.email || "",
              contact: sanitizedContact,
              ...(paymentMethod === "UPI" ? { method: "upi" } : {}),
            },
            theme: { color: "#478D19" },
            handler: async (response: {
              razorpay_payment_id: string;
              razorpay_order_id: string;
              razorpay_signature: string;
            }) => {
              try {
                const verifyRes = await fetch("/api/payments/verify", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({
                    orderId: data.order.id,
                    orderNumber: data.order.orderNumber,
                    razorpay_payment_id: response.razorpay_payment_id,
                    razorpay_order_id: response.razorpay_order_id,
                    razorpay_signature: response.razorpay_signature,
                    outcome: "PAID",
                  }),
                });
                const verifyData = await verifyRes.json();
                if (!verifyRes.ok) {
                  showToast(verifyData.error || "Payment verification failed.", "error");
                  return;
                }
                await clearCart();
                await refreshCart();
                router.push(`/order-success/${data.order.orderNumber}`);
              } catch (verifyErr) {
                console.error("[checkout] Payment verification request failed:", verifyErr);
                showToast("Payment completed, but verification failed. Please contact support.", "error");
              }
            },
            modal: {
              ondismiss: async () => {
                await fetch("/api/payments/verify", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({
                    orderId: data.order.id,
                    outcome: "FAILED",
                  }),
                }).catch(() => {});
                showToast("Payment cancelled. Please retry.", "error");
              },
            },
          });
          rzp.on("payment.failed", async (resp) => {
            const reason = resp?.error?.description || "Payment failed. Please retry.";
            console.warn("[checkout] Razorpay payment.failed:", reason);
            await fetch("/api/payments/verify", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                orderId: data.order.id,
                outcome: "FAILED",
              }),
            }).catch(() => {});
            showToast(reason, "error");
          });
          rzp.open();
          return;
        }
        if (data.gatewayMode === "SANDBOX") {
          setSandboxPayment({
            orderId: data.order.id,
            orderNumber: data.order.orderNumber,
            razorpayOrderId: data.razorpayOrderId,
            amount: data.order.totalAmount,
          });
          return;
        }
      } else {
        showToast(data?.error || "Unable to start payment. Please sign in and retry.", "error");
        return;
      }
    } catch {
      showToast("Network error while starting payment. Please retry.", "error");
      return;
    } finally {
      setSubmitting(false);
    }
  };

  const completeSandboxPayment = async (outcome: "PAID" | "FAILED") => {
    if (!sandboxPayment) return;
    setSubmitting(true);
    try {
      const res = await fetch("/api/payments/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orderId: sandboxPayment.orderId,
          orderNumber: sandboxPayment.orderNumber,
          razorpay_order_id: sandboxPayment.razorpayOrderId,
          razorpay_payment_id: `pay_sandbox_${Date.now()}`,
          razorpay_signature: "sandbox",
          outcome,
        }),
      });
      const data = await res.json();
      if (!res.ok || outcome === "FAILED") {
        setSandboxPayment(null);
        showToast(data.error || "Payment failed. Please retry.", "error");
        return;
      }
      await clearCart();
      await refreshCart();
      router.push(`/order-success/${sandboxPayment.orderNumber}`);
    } finally {
      setSubmitting(false);
    }
  };

  if (cartItems.length === 0) {
    return (
      <AppShell hideMobileSearch>
        <div className="max-w-lg mx-auto bg-white rounded-3xl border border-[#E5EEDB] p-8 text-center shadow-xs">
          <p className="font-bold text-gray-700">Your cart is empty.</p>
          <button
            type="button"
            onClick={() => router.push("/home")}
            className="mt-4 px-6 py-2.5 rounded-full bg-gradient-to-r from-[#4B9B18] to-[#2E730D] text-white text-sm font-bold cursor-pointer"
          >
            Go Shopping
          </button>
        </div>
      </AppShell>
    );
  }

  const displayAddress = customAddress || selectedAddress || {
    label: "Home",
    houseNo: "Flat 302",
    street: "Sri Sai Residency",
    area: "Miyapur",
    city: "Hyderabad",
    pincode: "500049",
  };

  return (
    <AppShell hideMobileSearch>
      <div className="max-w-3xl mx-auto space-y-5 animate-fade-up">
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={() => router.back()}
            className="w-9 h-9 rounded-xl bg-white border border-[#E5EEDB] flex items-center justify-center hover:bg-[#EFF8E5] cursor-pointer"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <h1 className="text-xl md:text-2xl font-extrabold text-[#1E5C0A]">Checkout</h1>
          <div className="w-9" />
        </div>

        {/* Section 1: Delivery Address matching image copy 25.png */}
        <section className="space-y-2.5">
          <div className="flex items-center gap-2 text-base font-extrabold text-[#1B2418]">
            <MapPin className="w-5 h-5 text-[#28630E]" />
            <h2>Delivery Address</h2>
          </div>
          <div className="bg-white rounded-3xl border border-[#DCE8CF] p-4 flex items-center justify-between gap-3 shadow-xs">
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-full bg-[#EFF8E5] flex items-center justify-center shrink-0 mt-0.5">
                <MapPin className="w-5 h-5 text-[#478D19]" />
              </div>
              <div>
                <p className="font-extrabold text-base text-[#1B2418]">{displayAddress.label}</p>
                <p className="text-xs md:text-sm text-gray-600 mt-0.5">
                  {displayAddress.houseNo}, {displayAddress.street}, {displayAddress.area},{" "}
                  {displayAddress.city} - {displayAddress.pincode}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setShowAddressModal(true)}
              className="text-xs md:text-sm font-bold text-[#3D8B16] flex items-center gap-0.5 shrink-0 hover:underline cursor-pointer"
            >
              <span>Change</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </section>

        {/* Section 2: Delivery Slot (B2C Only — B2B has Admin-Controlled Dispatch) */}
        {isB2B ? (
          <section className="space-y-2">
            <div className="flex items-center gap-2 text-base font-extrabold text-[#1B2418]">
              <Calendar className="w-5 h-5 text-[#E78A2D]" />
              <h2>Hotel Order Dispatch</h2>
            </div>
            <div className="bg-[#FFF6EB] rounded-3xl border border-[#F5D0A9] p-4 text-xs md:text-sm text-[#7C440D]">
              <p className="font-extrabold">Direct Hotel Order — Admin Controlled Dispatch</p>
              <p className="mt-0.5 text-[11px] md:text-xs">
                Place your order immediately without selecting a next-day slot. Our Admin team will accept, process, and dispatch according to your hotel requirements.
              </p>
            </div>
          </section>
        ) : (
          <section className="space-y-2.5">
            <div className="flex items-center gap-2 text-base font-extrabold text-[#1B2418]">
              <Calendar className="w-5 h-5 text-[#28630E]" />
              <h2>Delivery Slot</h2>
            </div>
            <div className="space-y-2">
              {slots.map((slot) => {
                const active = selectedSlot?.id === slot.id;
                return (
                  <button
                    key={slot.id}
                    type="button"
                    onClick={() => setSelectedSlotId(slot.id)}
                    className={`w-full text-left p-4 rounded-3xl border-2 flex items-center justify-between transition cursor-pointer ${
                      active
                        ? "border-[#478D19] bg-[#EDF9D8]"
                        : "border-[#DCE8CF] bg-white hover:border-[#478D19]/50"
                    }`}
                  >
                    <div className="flex items-center gap-3.5">
                      <Calendar className="w-6 h-6 text-[#3D8B16]" />
                      <div>
                        <p className="font-extrabold text-sm md:text-base text-[#1B2418]">
                          Next-Day Delivery
                        </p>
                        <p className="text-xs md:text-sm text-gray-700">
                          {nextDayDate} · {slot.label}
                        </p>
                      </div>
                    </div>
                    <span className="w-7 h-7 rounded-full bg-[#3D8B16] text-white flex items-center justify-center shrink-0">
                      <ChevronDown className="w-4 h-4" />
                    </span>
                  </button>
                );
              })}
            </div>
          </section>
        )}

        {/* Section 3: Payment / Billing Method */}
        <section className="space-y-2.5">
          <div className="flex items-center gap-2 text-base font-extrabold text-[#1B2418]">
            <CreditCard className="w-5 h-5 text-[#28630E]" />
            <h2>{isB2B ? "Hotel Billing Method" : "Payment Method"}</h2>
          </div>
          <div className="bg-white rounded-3xl border border-[#DCE8CF] divide-y divide-[#E5EEDB] overflow-hidden shadow-xs">
            {(isB2B
              ? [
                  ...(hotelBillingMethods.includes("DIRECT_BILLING")
                    ? [
                        {
                          id: "DIRECT_BILLING" as const,
                          label: "Direct Billing (Hotel Invoice)",
                          sub: "Order goes directly to Admin for acceptance & billing",
                          icon: Banknote,
                        },
                      ]
                    : []),
                  ...(hotelBillingMethods.includes("PAY_ON_DELIVERY")
                    ? [
                        {
                          id: "PAY_ON_DELIVERY" as const,
                          label: "Pay on Delivery",
                          sub: "Pay upon delivery at your hotel dock",
                          icon: Banknote,
                        },
                      ]
                    : []),
                  ...(hotelBillingMethods.includes("CREDIT")
                    ? [
                        {
                          id: "CREDIT" as const,
                          label: "Approved Credit Billing",
                          sub: "Settled under your approved hotel credit account",
                          icon: Landmark,
                        },
                      ]
                    : []),
                  ...(hotelBillingMethods.includes("ONLINE")
                    ? [
                        {
                          id: "UPI" as const,
                          label: "Online Payment (UPI / Card / NetBanking)",
                          sub: "Instant online settlement via Razorpay",
                          icon: Smartphone,
                        },
                      ]
                    : []),
                ]
              : [
                  {
                    id: "UPI" as const,
                    label: "UPI (Google Pay, PhonePe, Paytm, BHIM)",
                    icon: Smartphone,
                  },
                  {
                    id: "CARD" as const,
                    label: "Credit / Debit Card",
                    icon: CreditCard,
                  },
                  {
                    id: "NET_BANKING" as const,
                    label: "Net Banking",
                    icon: Landmark,
                  },
                  {
                    id: "COD" as const,
                    label: "Cash on Delivery",
                    sub: "Available for approved business & eligible orders",
                    icon: Banknote,
                  },
                ]
            ).map((m) => {
              const Icon = m.icon;
              const active = paymentMethod === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setPaymentMethod(m.id)}
                  className="w-full text-left px-4 py-4 flex items-center justify-between hover:bg-[#FAFCF7] transition cursor-pointer"
                >
                  <div className="flex items-center gap-3.5">
                    <span
                      className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 ${
                        active ? "border-[#3D8B16]" : "border-gray-300"
                      }`}
                    >
                      {active && <span className="w-2.5 h-2.5 rounded-full bg-[#3D8B16]" />}
                    </span>
                    <div>
                      <p className="font-bold text-sm text-[#1B2418]">{m.label}</p>
                      {m.sub && <p className="text-[11px] text-gray-500">{m.sub}</p>}
                    </div>
                  </div>
                  <Icon className="w-5 h-5 text-[#3D8B16] shrink-0" />
                </button>
              );
            })}
          </div>
        </section>

        {/* Section 4: Order Summary before Place Order */}
        <section className="bg-white rounded-3xl border border-[#DCE8CF] p-4 md:p-5 space-y-3 shadow-xs">
          <div className="flex items-center justify-between">
            <h2 className="font-extrabold text-base text-[#1B2418]">Order Summary</h2>
            <span className="text-xs font-semibold text-gray-500">
              {user ? `${user.name} · +91 ${user.mobile}` : "Guest Checkout"}
            </span>
          </div>
          <div className="divide-y divide-[#E5EEDB] text-xs md:text-sm">
            {cartItems.map((item) => (
              <div key={item.id} className="py-2 flex items-center justify-between gap-2">
                <span className="text-gray-700 font-medium">
                  {item.name} × {item.quantity} {formatUnitLabel(item.unit)}{" "}
                  <span className="text-gray-400">(₹{item.unitPrice} / {formatUnitLabel(item.unit)})</span>
                </span>
                <span className="font-bold text-[#1B2418]">₹{item.lineTotal}</span>
              </div>
            ))}
          </div>
          <div className="pt-2.5 border-t border-[#E5EEDB] space-y-1.5 text-sm">
            <div className="flex justify-between text-gray-600">
              <span>Subtotal</span>
              <span className="font-semibold text-[#1B2418]">₹{cartSummary.itemTotal}</span>
            </div>
            <div className="flex justify-between text-gray-600">
              <span>Delivery Charges</span>
              <span className="font-semibold text-[#478D19]">
                {deliveryCharge === 0 ? "FREE" : `₹${deliveryCharge}`}
              </span>
            </div>
            <div className="rounded-2xl bg-[#FFF6E9] px-3.5 py-2.5 flex justify-between text-base font-black text-[#1B2418]">
              <span>Total Payable</span>
              <span>₹{totalPayable}</span>
            </div>
          </div>
        </section>

        {/* Place Order Pill CTA */}
        <button
          type="button"
          disabled={submitting}
          onClick={handlePlaceOrder}
          className="w-full py-4 rounded-full bg-gradient-to-r from-[#4B9B18] to-[#2E730D] hover:brightness-105 text-white font-extrabold text-base shadow-lg transition disabled:opacity-60 cursor-pointer"
        >
          {submitting ? "Processing..." : `Place Order – ₹${totalPayable}`}
        </button>

        {/* Bottom Vegetable Banner (image copy 32.png) */}
        <div className="w-full max-w-2xl mx-auto pt-2 pointer-events-none select-none overflow-hidden rounded-3xl">
          <img
            src="/images/checkout-banner.png"
            alt="Fresh Vegetables"
            className="w-full h-36 sm:h-44 object-cover object-bottom"
          />
        </div>
      </div>

      {/* Change / Add Address Popup Modal */}
      {showAddressModal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="bg-white w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl p-6 space-y-4 shadow-2xl animate-modal-up">
            <div className="flex items-center justify-between">
              <h3 className="font-extrabold text-lg text-[#1B2418]">Select or Add Address</h3>
              <button
                type="button"
                onClick={() => setShowAddressModal(false)}
                className="p-1.5 rounded-full hover:bg-gray-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {user?.addresses && user.addresses.length > 0 && (
              <div className="space-y-2 max-h-40 overflow-y-auto">
                {user.addresses.map((a) => (
                  <button
                    key={a.id}
                    type="button"
                    onClick={() => {
                      setCustomAddress(null);
                      setSelectedAddressId(a.id);
                      setShowAddressModal(false);
                    }}
                    className={`w-full text-left p-3 rounded-2xl border text-xs ${
                      selectedAddress?.id === a.id
                        ? "border-[#478D19] bg-[#EDF9D8]"
                        : "border-gray-200"
                    }`}
                  >
                    <p className="font-bold">{a.label}</p>
                    <p className="text-gray-600">
                      {a.houseNo}, {a.street}, {a.area}, {a.city} - {a.pincode}
                    </p>
                  </button>
                ))}
              </div>
            )}

            <form onSubmit={handleAddAddress} className="space-y-3 pt-2 border-t max-h-[65vh] overflow-y-auto">
              <p className="text-xs font-bold text-[#28630E] flex items-center gap-1">
                <Plus className="w-3.5 h-3.5" /> Add or Pin Delivery Address
              </p>
              <MapboxAddressPicker
                value={addrForm}
                onChange={setAddrForm}
                onCurrentLocationDetected={setPlacementCoords}
                isB2B={isB2B}
              />
              <button
                type="submit"
                className="w-full py-2.5 rounded-full bg-[#478D19] text-white text-xs font-bold cursor-pointer"
              >
                Deliver to This Location
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Sandbox Gateway Verification Modal */}
      {sandboxPayment && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 space-y-4 shadow-2xl animate-modal-up">
            <h3 className="font-extrabold text-lg text-[#3D8B16]">Payment Verification</h3>
            <p className="text-sm text-gray-600">
              Order <strong>{sandboxPayment.orderNumber}</strong> · Amount:{" "}
              <strong>₹{sandboxPayment.amount}</strong>
            </p>
            <div className="flex gap-3 pt-2">
              <button
                type="button"
                disabled={submitting}
                onClick={() => completeSandboxPayment("FAILED")}
                className="flex-1 py-3 rounded-full border border-red-300 text-red-600 font-bold text-sm cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={() => completeSandboxPayment("PAID")}
                className="flex-1 py-3 rounded-full bg-gradient-to-r from-[#4B9B18] to-[#2E730D] text-white font-bold text-sm cursor-pointer"
              >
                Confirm Payment
              </button>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}
