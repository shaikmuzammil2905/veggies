import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import * as WebBrowser from "expo-web-browser";
import { apiFetch, getApiBaseUrl } from "../api/client";
import { useApp } from "../context/AppContext";
import { ScreenBackground } from "../components/ScreenBackground";
import { DeliverySlot, OrderRecord } from "../types";
import { COLORS, SHADOW } from "../theme";

const PAYMENT_METHODS = [
  { id: "COD", label: "Cash on Delivery (COD)", sub: "Pay when your fresh produce arrives" },
  { id: "UPI", label: "UPI / QR", sub: "GPay, PhonePe, Paytm" },
  { id: "CARD", label: "Credit / Debit Card", sub: "Visa, Mastercard, RuPay" },
];

export function CheckoutScreen() {
  const navigation = useNavigation<any>();
  const {
    user,
    cartItems,
    cartSummary,
    selectedAddress,
    clearCart,
    addLocalOrder,
    addLocalNotification,
    refreshNotifications,
    showInAppBanner,
  } = useApp();

  const [slots, setSlots] = useState<DeliverySlot[]>([]);
  const [nextDayDate, setNextDayDate] = useState("Tomorrow Morning");
  const [selectedSlotId, setSelectedSlotId] = useState<string>("");
  const [paymentMethod, setPaymentMethod] = useState("COD");
  const [notes, setNotes] = useState("");
  const [placing, setPlacing] = useState(false);

  useEffect(() => {
    apiFetch<{ slots?: DeliverySlot[]; nextDayDate?: string }>("/api/store/config", {
      cache: "no-store",
    })
      .then((res) => {
        const list = res.slots || [];
        setSlots(list);
        if (list[0]) setSelectedSlotId(list[0].id);
        if (res.nextDayDate) setNextDayDate(res.nextDayDate);
      })
      .catch(() => {});
  }, []);

  const placeOrder = async () => {
    if (!selectedAddress) {
      showInAppBanner({
        title: "Delivery Address Required",
        message: "Please add a delivery address before placing your order.",
        type: "ERROR",
      });
      navigation.navigate("Addresses");
      return;
    }

    setPlacing(true);
    try {
      const idempotencyKey = `mob-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      const res = await apiFetch<{
        ok: boolean;
        requiresPayment?: boolean;
        gatewayMode?: "RAZORPAY" | "SANDBOX";
        razorpayKeyId?: string;
        razorpayOrderId?: string;
        amount?: number;
        order?: OrderRecord;
      }>("/api/orders", {
        method: "POST",
        body: JSON.stringify({
          addressId: selectedAddress.id,
          slotId: selectedSlotId || undefined,
          deliverySlotId: selectedSlotId || undefined,
          paymentMethod,
          deliveryNotes: notes.trim() || undefined,
          idempotencyKey,
          items: cartItems,
          address: selectedAddress,
        }),
      });

      const orderId = res.order?.id || "";
      const orderNumber = res.order?.orderNumber || "TVG-NEW";
      const totalAmt = res.order?.totalAmount ?? cartSummary.totalPayable;

      if (res.requiresPayment && res.gatewayMode === "RAZORPAY" && res.razorpayKeyId && res.razorpayOrderId) {
        const baseUrl = getApiBaseUrl().replace(/\/+$/, "");
        const sanitizedContact = (selectedAddress.mobile || user?.mobile || "")
          .replace(/\D/g, "")
          .slice(-10);
        const payUrl =
          `${baseUrl}/api/payments/razorpay-page` +
          `?key=${encodeURIComponent(res.razorpayKeyId)}` +
          `&rpOrderId=${encodeURIComponent(res.razorpayOrderId)}` +
          `&amount=${encodeURIComponent(String(res.amount || Math.max(100, Math.round(totalAmt * 100))))}` +
          `&orderNumber=${encodeURIComponent(orderNumber)}` +
          `&name=${encodeURIComponent(user?.name || "Customer")}` +
          `&email=${encodeURIComponent(user?.email || "")}` +
          `&contact=${encodeURIComponent(sanitizedContact)}` +
          `&method=${encodeURIComponent(paymentMethod)}`;

        const browserRes = await WebBrowser.openAuthSessionAsync(
          payUrl,
          "theveggies://payment/callback"
        );

        if (browserRes.type === "success" && browserRes.url) {
          const queryPart = browserRes.url.split("?")[1] || "";
          const params = new URLSearchParams(queryPart);
          const status = params.get("status");

          if (status === "success") {
            await apiFetch("/api/payments/verify", {
              method: "POST",
              body: JSON.stringify({
                orderId,
                orderNumber,
                razorpay_payment_id: params.get("razorpay_payment_id") || "",
                razorpay_order_id: params.get("razorpay_order_id") || res.razorpayOrderId,
                razorpay_signature: params.get("razorpay_signature") || "",
                outcome: "PAID",
              }),
            });
            await clearCart();
            if (res.order) {
              await addLocalOrder({
                ...res.order,
                paymentStatus: "PAID",
              });
            }
            await addLocalNotification({
              title: "Order Confirmed!",
              message: `Order #${orderNumber} (₹${totalAmt}) paid & scheduled for ${nextDayDate}.`,
              type: "ORDER",
              link: `/track/${orderNumber}`,
            });
            await refreshNotifications();
            navigation.replace("OrderSuccess", {
              orderNumber,
              totalAmount: totalAmt,
              deliveryDate: nextDayDate,
              order: res.order ? { ...res.order, paymentStatus: "PAID" } : undefined,
            });
            return;
          }

          await apiFetch("/api/payments/verify", {
            method: "POST",
            body: JSON.stringify({ orderId, outcome: "FAILED" }),
          }).catch(() => {});

          showInAppBanner({
            title: "Payment Not Completed",
            message: params.get("error") || "Payment was cancelled or failed.",
            type: "ERROR",
          });
          return;
        }

        showInAppBanner({
          title: "Payment Cancelled",
          message: "You closed Razorpay checkout before completing payment.",
          type: "ERROR",
        });
        return;
      }

      if (res.requiresPayment && res.gatewayMode === "SANDBOX") {
        Alert.alert(
          "Confirm Test Payment",
          `Complete ${paymentMethod} payment of ₹${totalAmt} for Order #${orderNumber}?`,
          [
            {
              text: "Cancel / Fail",
              style: "destructive",
              onPress: async () => {
                await apiFetch("/api/payments/verify", {
                  method: "POST",
                  body: JSON.stringify({ orderId, outcome: "FAILED" }),
                }).catch(() => {});
                showInAppBanner({
                  title: "Payment Cancelled",
                  message: "Payment was cancelled. You can retry anytime.",
                  type: "ERROR",
                });
              },
            },
            {
              text: `Pay ₹${totalAmt}`,
              onPress: async () => {
                try {
                  await apiFetch("/api/payments/verify", {
                    method: "POST",
                    body: JSON.stringify({
                      orderId,
                      orderNumber,
                      razorpay_order_id: res.razorpayOrderId || `order_sandbox_${orderNumber}`,
                      razorpay_payment_id: `pay_sandbox_${Date.now()}`,
                      razorpay_signature: "sandbox",
                      outcome: "PAID",
                    }),
                  });
                  await clearCart();
                  if (res.order) {
                    await addLocalOrder({
                      ...res.order,
                      paymentStatus: "PAID",
                      status: "CONFIRMED",
                    });
                  }
                  await addLocalNotification({
                    title: "Order Confirmed!",
                    message: `Order #${orderNumber} (₹${totalAmt}) paid & scheduled for ${nextDayDate}.`,
                    type: "ORDER",
                    link: `/track/${orderNumber}`,
                  });
                  await refreshNotifications();
                  navigation.replace("OrderSuccess", {
                    orderNumber,
                    totalAmount: totalAmt,
                    deliveryDate: nextDayDate,
                    order: res.order
                      ? { ...res.order, paymentStatus: "PAID", status: "CONFIRMED" }
                      : undefined,
                  });
                } catch (err) {
                  showInAppBanner({
                    title: "Verification Failed",
                    message: err instanceof Error ? err.message : "Could not verify payment",
                    type: "ERROR",
                  });
                }
              },
            },
          ]
        );
        return;
      }

      await clearCart();
      if (res.order) {
        await addLocalOrder(res.order);
      }
      await addLocalNotification({
        title: "Order Confirmed!",
        message: `Order #${orderNumber} (₹${totalAmt}) placed for ${nextDayDate}.`,
        type: "ORDER",
        link: `/track/${orderNumber}`,
      });
      await refreshNotifications();

      navigation.replace("OrderSuccess", {
        orderNumber,
        totalAmount: totalAmt,
        deliveryDate: nextDayDate,
        order: res.order,
      });
    } catch (err) {
      showInAppBanner({
        title: "Order Failed",
        message: err instanceof Error ? err.message : "Could not place order",
        type: "ERROR",
      });
    } finally {
      setPlacing(false);
    }
  };

  return (
    <ScreenBackground>
      <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.scroll}>
        {/* Delivery Address */}
        <View style={[styles.card, SHADOW]}>
          <View style={styles.cardHeader}>
            <Text style={styles.cardTitle}>Delivery Address</Text>
            <TouchableOpacity onPress={() => navigation.navigate("Addresses")}>
              <Text style={styles.link}>
                {selectedAddress ? "Change" : "Add Address"}
              </Text>
            </TouchableOpacity>
          </View>
          {selectedAddress ? (
            <View>
              <Text style={styles.addrLabel}>
                {selectedAddress.label} • {selectedAddress.fullName}
              </Text>
              <Text style={styles.addrText}>
                {selectedAddress.houseNo}, {selectedAddress.street}, {selectedAddress.area},{" "}
                {selectedAddress.city} - {selectedAddress.pincode}
              </Text>
              <Text style={styles.addrPhone}>Mobile: {selectedAddress.mobile}</Text>
            </View>
          ) : (
            <Text style={styles.noAddr}>
              No delivery address saved for {user?.name}. Tap Add Address.
            </Text>
          )}
        </View>

        {/* Delivery Slot (B2C Only — B2B has Admin-Controlled Dispatch) */}
        {user?.accountType === "B2B" ? (
          <View style={[styles.card, SHADOW, { backgroundColor: "#FFF6EB" }]}>
            <Text style={[styles.cardTitle, { color: "#7C440D" }]}>
              Direct Hotel Order — Admin Controlled Dispatch
            </Text>
            <Text style={[styles.optSub, { marginTop: 4, color: "#7C440D" }]}>
              Place your order immediately without selecting a next-day delivery slot. Admin will accept &amp; dispatch as required.
            </Text>
          </View>
        ) : (
          <View style={[styles.card, SHADOW]}>
            <Text style={styles.cardTitle}>Next-Day Delivery Slot ({nextDayDate})</Text>
            <View style={{ gap: 8, marginTop: 10 }}>
              {slots.map((slot) => {
                const active = slot.id === selectedSlotId;
                return (
                  <TouchableOpacity
                    key={slot.id}
                    onPress={() => setSelectedSlotId(slot.id)}
                    style={[styles.optionRow, active && styles.optionActive]}
                  >
                    <Ionicons
                      name={active ? "radio-button-on" : "radio-button-off"}
                      size={19}
                      color={active ? COLORS.primaryGreen : COLORS.muted}
                    />
                    <View style={{ flex: 1 }}>
                      <Text style={styles.optTitle}>{slot.label}</Text>
                      <Text style={styles.optSub}>
                        Free above ₹{slot.freeDeliveryAbove} • Fee ₹{slot.deliveryCharge}
                      </Text>
                    </View>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        )}

        {/* Payment Method */}
        <View style={[styles.card, SHADOW]}>
          <Text style={styles.cardTitle}>Payment Method</Text>
          <View style={{ gap: 8, marginTop: 10 }}>
            {PAYMENT_METHODS.map((pm) => {
              const active = pm.id === paymentMethod;
              return (
                <TouchableOpacity
                  key={pm.id}
                  onPress={() => setPaymentMethod(pm.id)}
                  style={[styles.optionRow, active && styles.optionActive]}
                >
                  <Ionicons
                    name={active ? "radio-button-on" : "radio-button-off"}
                    size={19}
                    color={active ? COLORS.primaryGreen : COLORS.muted}
                  />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.optTitle}>{pm.label}</Text>
                    <Text style={styles.optSub}>{pm.sub}</Text>
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* Delivery Notes */}
        <View style={[styles.card, SHADOW]}>
          <Text style={styles.cardTitle}>Delivery Instructions (Optional)</Text>
          <TextInput
            value={notes}
            onChangeText={setNotes}
            placeholder="E.g., Leave at kitchen back gate before 7 AM"
            placeholderTextColor={COLORS.muted}
            style={styles.notesInput}
            multiline
          />
        </View>
      </ScrollView>

      <View style={[styles.footer, SHADOW]}>
        <View>
          <Text style={styles.payLabel}>Total Payable</Text>
          <Text style={styles.payAmt}>₹{cartSummary.totalPayable}</Text>
        </View>
        <TouchableOpacity
          disabled={placing}
          onPress={placeOrder}
          style={[styles.placeBtn, placing && { opacity: 0.7 }]}
        >
          {placing ? (
            <ActivityIndicator color={COLORS.white} />
          ) : (
            <Text style={styles.placeBtnText}>Place Order</Text>
          )}
        </TouchableOpacity>
      </View>
      </View>
    </ScreenBackground>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "transparent" },
  scroll: { padding: 16, paddingBottom: 110, gap: 14 },
  card: {
    backgroundColor: COLORS.white,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  cardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  cardTitle: { fontSize: 15, fontWeight: "800", color: COLORS.foreground },
  link: { fontSize: 13, fontWeight: "700", color: COLORS.primaryGreen },
  addrLabel: { fontSize: 14, fontWeight: "700", color: COLORS.darkGreen },
  addrText: { fontSize: 13, color: COLORS.foreground, marginTop: 4, lineHeight: 18 },
  addrPhone: { fontSize: 12, color: COLORS.muted, marginTop: 4 },
  noAddr: { fontSize: 13, color: COLORS.danger },
  optionRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.background,
  },
  optionActive: {
    backgroundColor: COLORS.lightGreen,
    borderColor: COLORS.primaryGreen,
  },
  optTitle: { fontSize: 13, fontWeight: "700", color: COLORS.foreground },
  optSub: { fontSize: 11, color: COLORS.muted, marginTop: 2 },
  notesInput: {
    marginTop: 8,
    backgroundColor: COLORS.background,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 10,
    minHeight: 70,
    textAlignVertical: "top",
    color: COLORS.foreground,
    fontSize: 13,
  },
  footer: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: COLORS.white,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingHorizontal: 16,
    paddingVertical: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  payLabel: { fontSize: 12, color: COLORS.muted },
  payAmt: { fontSize: 19, fontWeight: "900", color: COLORS.darkGreen },
  placeBtn: {
    backgroundColor: COLORS.primaryGreen,
    paddingHorizontal: 26,
    height: 46,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  placeBtnText: { color: COLORS.white, fontSize: 15, fontWeight: "800" },
});
