"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Building2,
  Calendar,
  CheckCircle2,
  ChevronLeft,
  CreditCard,
  Landmark,
  MapPin,
  Plus,
  ShieldCheck,
  Smartphone,
  Truck,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { useApp } from "@/components/AppProvider";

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
    showToast,
  } = useApp();

  const [slots, setSlots] = useState<DeliverySlot[]>([]);
  const [nextDayDate, setNextDayDate] = useState("Tomorrow");
  const [selectedSlotId, setSelectedSlotId] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<"UPI" | "CARD" | "NET_BANKING" | "COD">("UPI");
  const [submitting, setSubmitting] = useState(false);

  // Add Address Modal
  const [showAddAddress, setShowAddAddress] = useState(false);
  const [addrForm, setAddrForm] = useState({
    label: "Home",
    fullName: "",
    mobile: "",
    houseNo: "",
    street: "",
    area: "",
    city: "Hyderabad",
    state: "Telangana",
    pincode: "500049",
  });

  // Sandbox Gateway Modal (used when RAZORPAY_KEY_ID is not set in .env)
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
        setSlots(d.slots || []);
        if (d.nextDayDate) setNextDayDate(d.nextDayDate);
        if (d.slots?.length > 0) setSelectedSlotId(d.slots[0].id);
      });
  }, []);

  const isApprovedB2B = user?.accountType === "B2B" && user?.businessStatus === "APPROVED";
  const canUseCod = isApprovedB2B && Boolean(user?.businessProfile?.allowPayLater);

  const selectedSlot = slots.find((s) => s.id === selectedSlotId) || slots[0];
  const deliveryCharge =
    selectedSlot && cartSummary.itemTotal < selectedSlot.freeDeliveryAbove
      ? selectedSlot.deliveryCharge
      : 0;
  const totalPayable = cartSummary.itemTotal + deliveryCharge + cartSummary.taxAmount;

  const handleAddAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/addresses", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...addrForm, isDefault: true }),
    });
    const data = await res.json();
    if (!res.ok) {
      showToast(data.error || "Failed to save address", "error");
      return;
    }
    await refreshSession();
    setSelectedAddressId(data.address.id);
    setShowAddAddress(false);
    showToast("Address saved!");
  };

  const handlePlaceOrder = async () => {
    if (!selectedAddress) {
      showToast("Please add or select a delivery address.", "error");
      setShowAddAddress(true);
      return;
    }
    if (!selectedSlot) {
      showToast("Please select a delivery slot.", "error");
      return;
    }

    setSubmitting(true);
    try {
      const idempotencyKey = `ord_${user?.id}_${Date.now()}`;
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          addressId: selectedAddress.id,
          slotId: selectedSlot.id,
          paymentMethod,
          idempotencyKey,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "Failed to place order.", "error");
        return;
      }

      if (!data.requiresPayment) {
        await refreshCart();
        router.push(`/order-success/${data.order.orderNumber}`);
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

      // Live Razorpay Checkout
      const script = document.createElement("script");
      script.src = "https://checkout.razorpay.com/v1/checkout.js";
      script.onload = () => {
        const RazorpayCtor = (window as unknown as { Razorpay: new (opts: unknown) => { open: () => void } }).Razorpay;
        const rzp = new RazorpayCtor({
          key: data.razorpayKeyId,
          amount: data.amount,
          currency: "INR",
          name: "THE VEGGIES",
          description: `Order ${data.order.orderNumber}`,
          order_id: data.razorpayOrderId,
          handler: async (resp: {
            razorpay_order_id: string;
            razorpay_payment_id: string;
            razorpay_signature: string;
          }) => {
            const vRes = await fetch("/api/payments/verify", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                orderId: data.order.id,
                ...resp,
              }),
            });
            if (vRes.ok) {
              await refreshCart();
              router.push(`/order-success/${data.order.orderNumber}`);
            } else {
              showToast("Payment verification failed.", "error");
            }
          },
        });
        rzp.open();
      };
      document.body.appendChild(script);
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
      await refreshCart();
      router.push(`/order-success/${sandboxPayment.orderNumber}`);
    } finally {
      setSubmitting(false);
    }
  };

  if (!user || cartItems.length === 0) {
    return (
      <AppShell hideMobileSearch>
        <div className="max-w-lg mx-auto bg-white rounded-3xl border border-[#E5EEDB] p-8 text-center">
          <p className="font-bold text-gray-700">Your cart is empty.</p>
          <button
            type="button"
            onClick={() => router.push("/home")}
            className="mt-4 px-5 py-2.5 rounded-xl bg-[#478D19] text-white text-sm font-semibold"
          >
            Go Shopping
          </button>
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell hideMobileSearch>
      <div className="max-w-4xl mx-auto">
        <div className="flex items-center gap-3 mb-5">
          <button
            type="button"
            onClick={() => router.back()}
            className="w-9 h-9 rounded-xl bg-white border border-[#E5EEDB] flex items-center justify-center hover:bg-[#EFF8E5]"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <h1 className="text-xl md:text-2xl font-extrabold text-[#222222]">Checkout</h1>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-5">
            {/* Section 1: Delivery Address */}
            <section className="bg-white rounded-2xl border border-[#E5EEDB] p-4 md:p-5 shadow-xs">
              <div className="flex items-center justify-between mb-3">
                <h2 className="font-bold text-base text-[#222222]">Delivery Address</h2>
                <button
                  type="button"
                  onClick={() => setShowAddAddress((v) => !v)}
                  className="text-xs font-bold text-[#478D19] flex items-center gap-1 hover:underline"
                >
                  <Plus className="w-3.5 h-3.5" /> Add New
                </button>
              </div>

              {user.addresses.length === 0 ? (
                <p className="text-xs text-gray-500">No saved addresses. Add one below.</p>
              ) : (
                <div className="space-y-2.5">
                  {user.addresses.map((addr) => {
                    const active = selectedAddress?.id === addr.id;
                    return (
                      <div
                        key={addr.id}
                        onClick={() => setSelectedAddressId(addr.id)}
                        className={`p-3.5 rounded-2xl border cursor-pointer flex items-start justify-between gap-3 transition ${
                          active
                            ? "border-[#478D19] bg-[#EFF8E5]/60"
                            : "border-gray-200 hover:border-[#478D19]/40"
                        }`}
                      >
                        <div className="flex items-start gap-2.5">
                          <MapPin className="w-4 h-4 text-[#478D19] mt-0.5 shrink-0" />
                          <div>
                            <p className="font-bold text-sm text-[#222222]">{addr.label}</p>
                            <p className="text-xs text-gray-600 mt-0.5">
                              {addr.houseNo}, {addr.street}, {addr.area}, {addr.city} -{" "}
                              {addr.pincode}
                            </p>
                          </div>
                        </div>
                        {active && <CheckCircle2 className="w-5 h-5 text-[#478D19] shrink-0" />}
                      </div>
                    );
                  })}
                </div>
              )}

              {showAddAddress && (
                <form onSubmit={handleAddAddress} className="mt-4 pt-4 border-t space-y-2.5">
                  <div className="grid grid-cols-2 gap-2.5">
                    <input
                      required
                      placeholder="Label (Home / Kitchen)"
                      value={addrForm.label}
                      onChange={(e) => setAddrForm({ ...addrForm, label: e.target.value })}
                      className="px-3 py-2 rounded-xl border border-[#DCE8CF] text-xs"
                    />
                    <input
                      required
                      placeholder="Full Name"
                      value={addrForm.fullName}
                      onChange={(e) => setAddrForm({ ...addrForm, fullName: e.target.value })}
                      className="px-3 py-2 rounded-xl border border-[#DCE8CF] text-xs"
                    />
                    <input
                      required
                      placeholder="Mobile"
                      value={addrForm.mobile}
                      onChange={(e) => setAddrForm({ ...addrForm, mobile: e.target.value })}
                      className="px-3 py-2 rounded-xl border border-[#DCE8CF] text-xs"
                    />
                    <input
                      required
                      placeholder="House / Flat No"
                      value={addrForm.houseNo}
                      onChange={(e) => setAddrForm({ ...addrForm, houseNo: e.target.value })}
                      className="px-3 py-2 rounded-xl border border-[#DCE8CF] text-xs"
                    />
                    <input
                      required
                      placeholder="Street / Building"
                      value={addrForm.street}
                      onChange={(e) => setAddrForm({ ...addrForm, street: e.target.value })}
                      className="px-3 py-2 rounded-xl border border-[#DCE8CF] text-xs"
                    />
                    <input
                      required
                      placeholder="Area"
                      value={addrForm.area}
                      onChange={(e) => setAddrForm({ ...addrForm, area: e.target.value })}
                      className="px-3 py-2 rounded-xl border border-[#DCE8CF] text-xs"
                    />
                    <input
                      required
                      placeholder="City"
                      value={addrForm.city}
                      onChange={(e) => setAddrForm({ ...addrForm, city: e.target.value })}
                      className="px-3 py-2 rounded-xl border border-[#DCE8CF] text-xs"
                    />
                    <input
                      required
                      placeholder="PIN Code"
                      value={addrForm.pincode}
                      onChange={(e) => setAddrForm({ ...addrForm, pincode: e.target.value })}
                      className="px-3 py-2 rounded-xl border border-[#DCE8CF] text-xs"
                    />
                  </div>
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-xl bg-[#478D19] text-white text-xs font-bold"
                  >
                    Save Address
                  </button>
                </form>
              )}
            </section>

            {/* Section 2: Delivery Slot */}
            <section className="bg-white rounded-2xl border border-[#E5EEDB] p-4 md:p-5 shadow-xs">
              <h2 className="font-bold text-base text-[#222222] mb-3">Delivery Slot</h2>
              <div className="space-y-2.5">
                {slots.map((slot) => {
                  const active = selectedSlot?.id === slot.id;
                  return (
                    <div
                      key={slot.id}
                      onClick={() => setSelectedSlotId(slot.id)}
                      className={`p-3.5 rounded-2xl border cursor-pointer flex items-center justify-between transition ${
                        active
                          ? "border-[#478D19] bg-[#EFF8E5]/60"
                          : "border-gray-200 hover:border-[#478D19]/40"
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <Calendar className="w-5 h-5 text-[#478D19]" />
                        <div>
                          <p className="font-bold text-sm text-[#222222]">
                            Next-Day Delivery · {nextDayDate}
                          </p>
                          <p className="text-xs text-gray-600">{slot.label}</p>
                        </div>
                      </div>
                      {active && <CheckCircle2 className="w-5 h-5 text-[#478D19]" />}
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Section 3: Payment Method */}
            <section className="bg-white rounded-2xl border border-[#E5EEDB] p-4 md:p-5 shadow-xs">
              <h2 className="font-bold text-base text-[#222222] mb-3">Payment Method</h2>
              <div className="space-y-2.5">
                {[
                  {
                    id: "UPI" as const,
                    label: "UPI (Google Pay, PhonePe, Paytm)",
                    icon: Smartphone,
                    disabled: false,
                  },
                  {
                    id: "CARD" as const,
                    label: "Credit / Debit Card",
                    icon: CreditCard,
                    disabled: false,
                  },
                  {
                    id: "NET_BANKING" as const,
                    label: "Net Banking",
                    icon: Landmark,
                    disabled: false,
                  },
                  {
                    id: "COD" as const,
                    label: "Cash on Delivery / Pay Later",
                    sub: canUseCod
                      ? "Approved B2B business account privilege"
                      : "Available for approved business accounts only",
                    icon: Building2,
                    disabled: !canUseCod,
                  },
                ].map((m) => {
                  const Icon = m.icon;
                  const active = paymentMethod === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      disabled={m.disabled}
                      onClick={() => setPaymentMethod(m.id)}
                      className={`w-full text-left p-3.5 rounded-2xl border flex items-center justify-between transition ${
                        m.disabled
                          ? "opacity-50 cursor-not-allowed bg-gray-50 border-gray-200"
                          : active
                          ? "border-[#478D19] bg-[#EFF8E5]/60"
                          : "border-gray-200 hover:border-[#478D19]/40"
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <Icon className="w-5 h-5 text-[#478D19]" />
                        <div>
                          <p className="font-semibold text-sm text-[#222222]">{m.label}</p>
                          {m.sub && <p className="text-[11px] text-gray-500">{m.sub}</p>}
                        </div>
                      </div>
                      <span
                        className={`w-4 h-4 rounded-full border-2 flex items-center justify-center ${
                          active ? "border-[#478D19]" : "border-gray-300"
                        }`}
                      >
                        {active && <span className="w-2 h-2 rounded-full bg-[#478D19]" />}
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>
          </div>

          {/* Section 4: Order Summary */}
          <div className="bg-white rounded-3xl border border-[#E5EEDB] p-5 h-fit shadow-xs space-y-4">
            <h2 className="font-extrabold text-base text-[#222222]">Order Summary</h2>
            <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
              {cartItems.map((i) => (
                <div key={i.id} className="flex justify-between text-xs">
                  <span className="text-gray-700">
                    {i.name} × {i.quantity} {i.unit}
                  </span>
                  <span className="font-semibold">₹{i.lineTotal}</span>
                </div>
              ))}
            </div>
            <div className="pt-3 border-t border-[#E5EEDB] space-y-2 text-sm">
              <div className="flex justify-between text-gray-600">
                <span>Subtotal</span>
                <span>₹{cartSummary.itemTotal}</span>
              </div>
              <div className="flex justify-between text-gray-600">
                <span>Delivery Charge</span>
                <span>{deliveryCharge === 0 ? "FREE" : `₹${deliveryCharge}`}</span>
              </div>
              <div className="flex justify-between font-extrabold text-base text-[#222222] pt-2 border-t border-[#E5EEDB]">
                <span>Total Payable</span>
                <span>₹{totalPayable}</span>
              </div>
            </div>

            <button
              type="button"
              disabled={submitting}
              onClick={handlePlaceOrder}
              className="w-full py-3.5 rounded-2xl bg-[#478D19] hover:bg-[#28630E] text-white font-bold text-sm shadow-md transition disabled:opacity-60"
            >
              {submitting ? "Processing..." : `Place Order · ₹${totalPayable}`}
            </button>

            <p className="text-[11px] text-gray-500 flex items-center justify-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5 text-[#478D19]" /> 100% Secure Server-Verified
              Checkout
            </p>
          </div>
        </div>
      </div>

      {/* Sandbox Gateway Verification Modal */}
      {sandboxPayment && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 space-y-4 shadow-2xl">
            <div className="flex items-center gap-2.5 text-[#478D19] font-extrabold text-lg">
              <Truck className="w-6 h-6" />
              <span>Payment Gateway (Test Mode)</span>
            </div>
            <p className="text-sm text-gray-600">
              Order <strong>{sandboxPayment.orderNumber}</strong> · Amount:{" "}
              <strong>₹{sandboxPayment.amount}</strong>
            </p>
            <p className="text-xs text-gray-500 bg-[#FAFCF7] p-3 rounded-xl border border-[#E5EEDB]">
              Razorpay live keys are not set in <code>.env</code>. Complete or fail this test
              payment to verify server-side order confirmation.
            </p>
            <div className="flex gap-3 pt-2">
              <button
                type="button"
                disabled={submitting}
                onClick={() => completeSandboxPayment("FAILED")}
                className="flex-1 py-3 rounded-xl border border-red-300 text-red-600 font-bold text-sm"
              >
                Simulate Failure
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={() => completeSandboxPayment("PAID")}
                className="flex-1 py-3 rounded-xl bg-[#478D19] text-white font-bold text-sm"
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
