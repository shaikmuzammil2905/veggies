"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  MapPin,
  Navigation,
  Package,
  Phone,
  ShieldCheck,
  Store,
  Truck,
} from "lucide-react";
import RiderShell from "@/components/RiderShell";
import { useApp } from "@/components/AppProvider";

interface AssignmentDetail {
  id: string;
  status: string;
  pickupLocation?: string | null;
  pickupCode: string | null;
  deliveryOtp: string | null;
  failureReason: string | null;
  remarks: string | null;
  assignedAt?: string;
  pickedUpAt?: string | null;
  deliveredAt?: string | null;
  order: {
    id: string;
    orderNumber: string;
    total?: number;
    buyerAccountType?: string;
    financialsRedacted?: boolean;
    paymentMethod?: string;
    paymentStatus?: string;
    deliverySlot: string;
    deliveryDate?: string;
    deliveryNotes?: string | null;
    deliveryAddressSnapshot?: string;
    addressSnapshot?: string;
    createdAt?: string;
    items: Array<{
      id: string;
      productName: string;
      quantity: number;
      unit: string;
      totalPrice?: number;
      lineTotal?: number;
    }>;
    user: { id: string; name: string; mobile: string };
  };
}

export default function RiderOrderDetailPage() {
  const params = useParams<{ id: string }>();
  const { showToast } = useApp();
  const [assignment, setAssignment] = useState<AssignmentDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);

  const [otpInput, setOtpInput] = useState("");
  const [failOpen, setFailOpen] = useState(false);
  const [failReason, setFailReason] = useState("Customer Unavailable");
  const [failRemarks, setFailRemarks] = useState("");

  const loadOrder = useCallback(async () => {
    if (!params?.id) return;
    try {
      const res = await fetch(`/api/rider/orders/${params.id}`);
      if (res.ok) {
        const data = await res.json();
        setAssignment(data.assignment);
      }
    } finally {
      setLoading(false);
    }
  }, [params?.id]);

  useEffect(() => {
    const t = setTimeout(() => {
      void loadOrder();
    }, 0);
    return () => clearTimeout(t);
  }, [loadOrder]);

  const updateStatus = async (payload: Record<string, string>) => {
    if (!assignment) return;
    setUpdating(true);
    try {
      const res = await fetch(`/api/rider/orders/${assignment.order.orderNumber}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Update failed");
      showToast(`Order marked as ${payload.status.replaceAll("_", " ")}`);
      setFailOpen(false);
      await loadOrder();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to update", "error");
    } finally {
      setUpdating(false);
    }
  };

  const parseAddress = (snap?: string) => {
    if (!snap) return "Hyderabad";
    try {
      const p = JSON.parse(snap);
      return [p.houseNo, p.street, p.addressLine1, p.addressLine2, p.area, p.city, p.pincode]
        .filter(Boolean)
        .join(", ");
    } catch {
      return snap;
    }
  };

  const pickupLocation =
    assignment?.pickupLocation || "The Veggies Central Hub, Miyapur, Hyderabad";
  const deliveryAddr = parseAddress(
    assignment?.order.deliveryAddressSnapshot || assignment?.order.addressSnapshot
  );

  return (
    <RiderShell
      title={assignment ? `Order #${assignment.order.orderNumber}` : "Order Details"}
    >
      <div className="max-w-3xl mx-auto px-3.5 sm:px-6 py-4 space-y-4">
        <Link
          href="/partner/orders"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-[#075B20] hover:underline"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Assigned Orders
        </Link>

        {loading ? (
          <div className="bg-white rounded-3xl p-8 text-center text-sm text-gray-500 border border-[#DCEFD9]">
            Loading order details...
          </div>
        ) : !assignment ? (
          <div className="bg-white rounded-3xl p-8 text-center text-sm text-gray-600 border border-[#DCEFD9]">
            Order assignment not found or assigned to another partner.
          </div>
        ) : (
          <>
            {/* Order Summary Header */}
            <div className="bg-white rounded-3xl p-5 border border-[#DCEFD9] shadow-sm space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="text-xs font-bold text-gray-500">Order Reference</div>
                  <h1 className="text-xl font-extrabold text-[#0F2418]">
                    #{assignment.order.orderNumber}
                  </h1>
                </div>
                <span className="px-3.5 py-1.5 rounded-full text-xs font-extrabold bg-[#E6F6E8] text-[#087C2C]">
                  {assignment.status.replaceAll("_", " ")}
                </span>
              </div>

              <div className="grid grid-cols-3 gap-3 pt-2 border-t border-gray-100 text-xs">
                {assignment.order.financialsRedacted || assignment.order.buyerAccountType === "B2B" ? (
                  <div className="col-span-2">
                    <div className="text-gray-500">Order Type</div>
                    <div className="font-extrabold text-sm text-[#075B20]">
                      B2B Hotel Delivery (Operational View)
                    </div>
                  </div>
                ) : (
                  <>
                    <div>
                      <div className="text-gray-500">Order Total</div>
                      <div className="font-extrabold text-sm text-[#075B20]">
                        ₹{(assignment.order.total ?? 0).toFixed(0)}
                      </div>
                    </div>
                    <div>
                      <div className="text-gray-500">Payment</div>
                      <div className="font-bold text-[#0F2418]">
                        {assignment.order.paymentMethod} ({assignment.order.paymentStatus})
                      </div>
                    </div>
                  </>
                )}
                <div>
                  <div className="text-gray-500">Delivery Date</div>
                  <div className="font-bold text-[#0F2418]">
                    {assignment.order.deliveryDate || assignment.order.deliverySlot}
                  </div>
                </div>
              </div>
            </div>

            {/* SECTION 1: PICK UP FROM + COMPLETE VEGETABLE TABLE */}
            <div className="bg-white rounded-3xl p-5 border-2 border-[#C6E8C5] shadow-sm space-y-3">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#E6F6E8] text-[#075B20] text-xs font-extrabold uppercase tracking-wider">
                  <Store className="w-3.5 h-3.5" />
                  1. Pick Up From
                </span>
                {assignment.pickupCode && (
                  <span className="text-xs font-bold text-gray-600">
                    Code: <b className="text-[#075B20]">{assignment.pickupCode}</b>
                  </span>
                )}
              </div>

              <div>
                <div className="font-extrabold text-base text-[#0F2418]">
                  The Veggies Store / Central Hub
                </div>
                <div className="text-xs text-gray-600 mt-0.5 flex items-start gap-1.5">
                  <MapPin className="w-4 h-4 text-[#087C2C] shrink-0 mt-0.5" />
                  <span>{pickupLocation}</span>
                </div>
              </div>

              {/* Complete Vegetable Table */}
              <div className="bg-[#F6FBF5] rounded-2xl border border-[#E2F2E1] overflow-hidden">
                <div className="px-3.5 py-2.5 text-xs font-extrabold text-[#075B20] flex items-center justify-between border-b border-[#E2F2E1]">
                  <span className="flex items-center gap-1.5">
                    <Package className="w-3.5 h-3.5" />
                    Complete Vegetable List ({assignment.order.items.length} items)
                  </span>
                  <span>
                    Total Qty:{" "}
                    {assignment.order.items.reduce((s, i) => s + Number(i.quantity || 0), 0)}
                  </span>
                </div>
                <table className="w-full text-xs text-left">
                  <thead className="bg-[#EAF7E9] text-[#075B20]">
                    <tr>
                      <th className="py-2 px-3">#</th>
                      <th className="py-2 px-3">Vegetable</th>
                      <th className="py-2 px-3 text-right">Quantity</th>
                      <th className="py-2 px-3 text-center">Unit</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E2F2E1]">
                    {assignment.order.items.map((item, idx) => (
                      <tr key={item.id || idx}>
                        <td className="py-2 px-3 text-gray-500">{idx + 1}</td>
                        <td className="py-2 px-3 font-bold text-[#0F2418]">
                          {item.productName}
                        </td>
                        <td className="py-2 px-3 text-right font-extrabold text-[#075B20]">
                          {item.quantity}
                        </td>
                        <td className="py-2 px-3 text-center uppercase text-gray-600">
                          {item.unit}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <a
                href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                  pickupLocation
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full py-2.5 px-3 rounded-xl bg-[#EAF7E9] text-[#075B20] font-bold text-xs flex items-center justify-center gap-1.5 hover:bg-[#D5EDD3]"
              >
                <Navigation className="w-4 h-4" />
                Get Directions to Pickup
              </a>
            </div>

            {/* SECTION 2: DELIVER TO */}
            <div className="bg-white rounded-3xl p-5 border-2 border-[#FDECC8] shadow-sm space-y-3">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-100 text-amber-800 text-xs font-extrabold uppercase tracking-wider">
                  <Truck className="w-3.5 h-3.5" />
                  2. Deliver To
                </span>
              </div>

              <div className="space-y-1">
                <div className="font-extrabold text-base text-[#0F2418]">
                  {assignment.order.user.name}
                </div>
                <div className="text-xs font-semibold text-gray-700">
                  Phone: +91 {assignment.order.user.mobile}
                </div>
                <div className="text-xs text-gray-600 flex items-start gap-1.5 pt-1">
                  <MapPin className="w-4 h-4 text-[#087C2C] shrink-0 mt-0.5" />
                  <span>{deliveryAddr}</span>
                </div>
                {assignment.order.deliveryNotes && (
                  <div className="text-xs text-amber-800 bg-amber-50 rounded-xl px-3 py-2 mt-2">
                    <b>Instructions:</b> {assignment.order.deliveryNotes}
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 gap-2.5 pt-1">
                <a
                  href={`tel:${assignment.order.user.mobile}`}
                  className="py-2.5 px-3 rounded-xl bg-[#EAF7E9] text-[#075B20] font-bold text-xs flex items-center justify-center gap-1.5 hover:bg-[#D5EDD3]"
                >
                  <Phone className="w-4 h-4" />
                  Call Customer
                </a>
                <a
                  href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                    deliveryAddr
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="py-2.5 px-3 rounded-xl bg-[#087C2C] text-white font-bold text-xs flex items-center justify-center gap-1.5 hover:bg-[#075B20]"
                >
                  <Navigation className="w-4 h-4" />
                  Get Directions
                </a>
              </div>
            </div>

            {/* Simplified 2-Action Delivery Workflow */}
            {assignment.status !== "DELIVERED" &&
              assignment.status !== "FAILED" &&
              assignment.status !== "CANCELLED" && (
                <div className="bg-white rounded-3xl p-5 border-2 border-[#087C2C]/30 shadow-sm space-y-4">
                  <div className="flex items-center justify-between">
                    <h2 className="font-extrabold text-sm text-[#075B20] uppercase tracking-wider">
                      Delivery Action
                    </h2>
                    <span className="text-[11px] text-gray-500">
                      Foreground GPS active while en route
                    </span>
                  </div>

                  {assignment.status === "ASSIGNED" ? (
                    <button
                      disabled={updating}
                      onClick={() => updateStatus({ status: "ACCEPTED" })}
                      className="w-full py-3.5 rounded-xl bg-[#087C2C] hover:bg-[#075B20] text-white font-bold text-sm flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      Accept Delivery
                    </button>
                  ) : (
                    <div className="space-y-3">
                      {assignment.deliveryOtp && (
                        <input
                          value={otpInput}
                          onChange={(e) => setOtpInput(e.target.value)}
                          placeholder="Delivery OTP (Optional if verified)"
                          maxLength={6}
                          className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 text-sm font-bold tracking-widest focus:border-[#087C2C] outline-none"
                        />
                      )}
                      <button
                        disabled={updating}
                        onClick={() => {
                          if (!window.confirm("Confirm that this order has been delivered to the customer?")) {
                            return;
                          }
                          if (navigator.geolocation) {
                            navigator.geolocation.getCurrentPosition(
                              (pos) => {
                                void updateStatus({
                                  status: "DELIVERED",
                                  deliveryLat: String(pos.coords.latitude),
                                  deliveryLng: String(pos.coords.longitude),
                                  ...(otpInput.trim() ? { deliveryOtp: otpInput.trim() } : {}),
                                });
                              },
                              () => {
                                void updateStatus({
                                  status: "DELIVERED",
                                  ...(otpInput.trim() ? { deliveryOtp: otpInput.trim() } : {}),
                                });
                              },
                              { timeout: 5000 }
                            );
                          } else {
                            void updateStatus({
                              status: "DELIVERED",
                              ...(otpInput.trim() ? { deliveryOtp: otpInput.trim() } : {}),
                            });
                          }
                        }}
                        className="w-full py-3.5 rounded-xl bg-[#087C2C] hover:bg-[#075B20] text-white font-bold text-sm flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
                      >
                        <ShieldCheck className="w-4 h-4" />
                        Mark as Delivered
                      </button>
                    </div>
                  )}

                  <div className="pt-2 border-t border-gray-100">
                    {!failOpen ? (
                      <button
                        type="button"
                        onClick={() => setFailOpen(true)}
                        className="w-full py-2.5 rounded-xl border border-red-200 text-red-600 font-bold text-xs hover:bg-red-50 flex items-center justify-center gap-1.5"
                      >
                        <AlertTriangle className="w-4 h-4" />
                        Report Failed / Cancelled Delivery
                      </button>
                    ) : (
                      <div className="space-y-2.5 bg-red-50/60 p-3.5 rounded-2xl border border-red-200">
                        <div className="text-xs font-bold text-red-700">Failed Delivery Report</div>
                        <select
                          value={failReason}
                          onChange={(e) => setFailReason(e.target.value)}
                          className="w-full px-3 py-2 rounded-xl border border-red-200 text-xs bg-white"
                        >
                          <option value="Customer Unavailable">Customer Unavailable</option>
                          <option value="Phone Unreachable">Phone Unreachable</option>
                          <option value="Wrong / Incomplete Address">Wrong / Incomplete Address</option>
                          <option value="Customer Refused Order">Customer Refused Order</option>
                        </select>
                        <textarea
                          rows={2}
                          value={failRemarks}
                          onChange={(e) => setFailRemarks(e.target.value)}
                          placeholder="Add remarks..."
                          className="w-full px-3 py-2 rounded-xl border border-red-200 text-xs bg-white"
                        />
                        <div className="flex gap-2">
                          <button
                            disabled={updating}
                            onClick={() =>
                              updateStatus({
                                status: "FAILED",
                                failureReason: failReason,
                                remarks: failRemarks,
                              })
                            }
                            className="flex-1 py-2.5 rounded-xl bg-red-600 text-white font-bold text-xs hover:bg-red-700"
                          >
                            Submit Failed
                          </button>
                          <button
                            type="button"
                            onClick={() => setFailOpen(false)}
                            className="px-4 py-2.5 rounded-xl bg-white border border-gray-200 text-xs font-bold text-gray-600"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}

            {assignment.status === "DELIVERED" && (
              <div className="bg-[#E6F6E8] border border-[#B6E2BA] rounded-3xl p-5 flex items-center gap-3 text-[#075B20]">
                <CheckCircle2 className="w-8 h-8 shrink-0 text-[#087C2C]" />
                <div>
                  <div className="font-extrabold text-sm">Order Delivered Successfully</div>
                  <div className="text-xs text-[#196E30]">
                    Delivery completed and synced with Admin Panel.
                  </div>
                </div>
              </div>
            )}

            {(assignment.status === "FAILED" || assignment.status === "CANCELLED") && (
              <div className="bg-red-50 border border-red-200 rounded-3xl p-5 text-red-800 space-y-1">
                <div className="font-extrabold text-sm">Marked as Cancelled / Failed Delivery</div>
                <div className="text-xs">Reason: {assignment.failureReason}</div>
                {assignment.remarks && <div className="text-xs">Remarks: {assignment.remarks}</div>}
              </div>
            )}
          </>
        )}
      </div>
    </RiderShell>
  );
}
