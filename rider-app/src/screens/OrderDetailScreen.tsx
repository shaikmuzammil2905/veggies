import React, { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Linking,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation, useRoute } from "@react-navigation/native";
import { useRider } from "../context/RiderContext";
import { RiderAssignment } from "../types";
import { COLORS, SHADOW } from "../theme";

const NEXT_STEPS: { status: string; label: string }[] = [
  { status: "ACCEPTED", label: "Accept Delivery" },
  { status: "REACHED_PICKUP", label: "Reached Pickup Hub" },
  { status: "PICKED_UP", label: "Picked Up Produce" },
  { status: "ON_THE_WAY", label: "On The Way to Customer" },
];

export function OrderDetailScreen() {
  const route = useRoute<any>();
  const navigation = useNavigation<any>();
  const { updateAssignmentStatus } = useRider();
  const initial = route.params?.assignment as RiderAssignment;

  const [assignment, setAssignment] = useState<RiderAssignment>(initial);
  const [otp, setOtp] = useState("");
  const [updating, setUpdating] = useState(false);

  let addr: Record<string, string> = {};
  try {
    addr = JSON.parse(assignment.order.addressSnapshot || "{}") || {};
  } catch {
    addr = {};
  }

  const fullAddress = [addr.houseNo, addr.street, addr.area, addr.city, addr.pincode]
    .filter(Boolean)
    .join(", ");
  const phone = addr.mobile || assignment.order.user?.mobile || "";

  const handleStatusChange = async (nextStatus: string) => {
    setUpdating(true);
    try {
      await updateAssignmentStatus(assignment.id, nextStatus, {
        ...(nextStatus === "DELIVERED" && otp.trim() ? { deliveryOtp: otp.trim() } : {}),
      });
      setAssignment((prev) => ({ ...prev, status: nextStatus }));
      Alert.alert("Updated", `Status updated to ${nextStatus.replaceAll("_", " ")}.`);
      if (nextStatus === "DELIVERED" || nextStatus === "FAILED") {
        navigation.goBack();
      }
    } catch (err) {
      Alert.alert("Update Failed", err instanceof Error ? err.message : "Could not update order");
    } finally {
      setUpdating(false);
    }
  };

  const openMaps = () => {
    const query = encodeURIComponent(fullAddress || "Hyderabad, Telangana");
    Linking.openURL(`https://www.google.com/maps/dir/?api=1&destination=${query}`);
  };

  const callCustomer = () => {
    if (!phone) return;
    Linking.openURL(`tel:${phone}`);
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.scroll}>
      <View style={[styles.card, SHADOW]}>
        <View style={styles.topRow}>
          <Text style={styles.orderNum}>Order #{assignment.order.orderNumber}</Text>
          <View style={styles.badge}>
            <Text style={styles.badgeText}>{assignment.status.replaceAll("_", " ")}</Text>
          </View>
        </View>
        <Text style={styles.slot}>
          {assignment.order.deliveryDate} • {assignment.order.deliverySlotLabel}
        </Text>
        <Text style={styles.pickup}>Pickup: {assignment.pickupLocation}</Text>
      </View>

      {/* Customer & Navigation Card */}
      <View style={[styles.card, SHADOW]}>
        <Text style={styles.sectionTitle}>Customer &amp; Delivery Address</Text>
        <Text style={styles.custName}>{addr.fullName || assignment.order.user?.name || "Customer"}</Text>
        <Text style={styles.addrText}>{fullAddress || "Address not specified"}</Text>

        <View style={styles.actionRow}>
          <TouchableOpacity onPress={callCustomer} style={styles.outlineBtn}>
            <Ionicons name="call" size={16} color={COLORS.primaryGreen} />
            <Text style={styles.outlineText}>Call Customer</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={openMaps} style={styles.primaryBtnSmall}>
            <Ionicons name="navigate" size={16} color={COLORS.white} />
            <Text style={styles.primaryTextSmall}>Navigate</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Items Card */}
      <View style={[styles.card, SHADOW]}>
        <Text style={styles.sectionTitle}>
          Items ({assignment.order.items?.length || 0})
        </Text>
        {(assignment.order.items || []).map((it) => (
          <View key={it.id} style={styles.itemRow}>
            <Text style={styles.itemName}>
              {it.productName} × {it.quantity} ({it.unit})
            </Text>
            <Text style={styles.itemPrice}>₹{it.lineTotal}</Text>
          </View>
        ))}
        <View style={styles.totalRow}>
          <Text style={styles.totalLabel}>
            Total ({assignment.order.paymentMethod} • {assignment.order.paymentStatus})
          </Text>
          <Text style={styles.totalVal}>₹{assignment.order.totalAmount}</Text>
        </View>
      </View>

      {/* Status Actions */}
      {assignment.status !== "DELIVERED" && assignment.status !== "FAILED" && (
        <View style={[styles.card, SHADOW]}>
          <Text style={styles.sectionTitle}>Update Delivery Progress</Text>
          <View style={{ gap: 8, marginTop: 8 }}>
            {NEXT_STEPS.map((st) => (
              <TouchableOpacity
                key={st.status}
                disabled={updating}
                onPress={() => handleStatusChange(st.status)}
                style={[
                  styles.stepBtn,
                  assignment.status === st.status && styles.stepBtnActive,
                ]}
              >
                <Text
                  style={[
                    styles.stepBtnText,
                    assignment.status === st.status && styles.stepBtnTextActive,
                  ]}
                >
                  {st.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <Text style={styles.otpLabel}>Delivery OTP (if required)</Text>
          <TextInput
            value={otp}
            onChangeText={setOtp}
            keyboardType="number-pad"
            placeholder="Enter customer delivery OTP"
            style={styles.otpInput}
          />

          <TouchableOpacity
            disabled={updating}
            onPress={() => handleStatusChange("DELIVERED")}
            style={styles.deliverBtn}
          >
            {updating ? (
              <ActivityIndicator color={COLORS.white} />
            ) : (
              <Text style={styles.deliverText}>Mark as Delivered</Text>
            )}
          </TouchableOpacity>

          <TouchableOpacity
            disabled={updating}
            onPress={() =>
              Alert.alert("Report Failed Delivery", "Mark this delivery as failed?", [
                { text: "Cancel", style: "cancel" },
                { text: "Mark Failed", style: "destructive", onPress: () => handleStatusChange("FAILED") },
              ])
            }
            style={styles.failBtn}
          >
            <Text style={styles.failText}>Report Delivery Failed</Text>
          </TouchableOpacity>
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.softBg },
  scroll: { padding: 16, gap: 14, paddingBottom: 36 },
  card: {
    backgroundColor: COLORS.white,
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  topRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  orderNum: { fontSize: 17, fontWeight: "900", color: COLORS.darkGreen },
  badge: { backgroundColor: COLORS.lightGreen, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 },
  badgeText: { fontSize: 11, fontWeight: "800", color: COLORS.darkGreen },
  slot: { fontSize: 12, color: COLORS.muted, marginTop: 4 },
  pickup: { fontSize: 12, color: COLORS.foreground, fontWeight: "600", marginTop: 4 },
  sectionTitle: { fontSize: 15, fontWeight: "800", color: COLORS.foreground },
  custName: { fontSize: 14, fontWeight: "800", color: COLORS.darkGreen, marginTop: 6 },
  addrText: { fontSize: 13, color: COLORS.muted, marginTop: 3, lineHeight: 19 },
  actionRow: { flexDirection: "row", gap: 10, marginTop: 12 },
  outlineBtn: {
    flex: 1,
    height: 42,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.primaryGreen,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
  outlineText: { color: COLORS.primaryGreen, fontWeight: "800", fontSize: 13 },
  primaryBtnSmall: {
    flex: 1,
    height: 42,
    borderRadius: 12,
    backgroundColor: COLORS.primaryGreen,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
  primaryTextSmall: { color: COLORS.white, fontWeight: "800", fontSize: 13 },
  itemRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 7,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.lightGreen,
  },
  itemName: { fontSize: 13, color: COLORS.foreground, flex: 1 },
  itemPrice: { fontSize: 13, fontWeight: "700", color: COLORS.darkGreen },
  totalRow: { flexDirection: "row", justifyContent: "space-between", paddingTop: 10 },
  totalLabel: { fontSize: 13, fontWeight: "800", color: COLORS.foreground },
  totalVal: { fontSize: 15, fontWeight: "900", color: COLORS.darkGreen },
  stepBtn: {
    paddingVertical: 11,
    paddingHorizontal: 14,
    borderRadius: 12,
    backgroundColor: COLORS.lightGreen,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  stepBtnActive: { backgroundColor: COLORS.primaryGreen, borderColor: COLORS.primaryGreen },
  stepBtnText: { fontSize: 13, fontWeight: "800", color: COLORS.darkGreen, textAlign: "center" },
  stepBtnTextActive: { color: COLORS.white },
  otpLabel: { fontSize: 12, fontWeight: "800", color: COLORS.foreground, marginTop: 14, marginBottom: 6 },
  otpInput: {
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 12,
    fontSize: 14,
    backgroundColor: "#FAFCF7",
  },
  deliverBtn: {
    marginTop: 12,
    height: 46,
    borderRadius: 12,
    backgroundColor: COLORS.primaryGreen,
    alignItems: "center",
    justifyContent: "center",
  },
  deliverText: { color: COLORS.white, fontSize: 15, fontWeight: "800" },
  failBtn: {
    marginTop: 8,
    height: 42,
    borderRadius: 12,
    backgroundColor: COLORS.dangerBg,
    borderWidth: 1,
    borderColor: "#FECACA",
    alignItems: "center",
    justifyContent: "center",
  },
  failText: { color: COLORS.danger, fontSize: 13, fontWeight: "800" },
});
