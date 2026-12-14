import React, { useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { apiFetch } from "../api/client";
import { useApp } from "../context/AppContext";
import { useExpoLocation } from "../hooks/useExpoLocation";
import { ScreenBackground } from "../components/ScreenBackground";
import { COLORS, SHADOW } from "../theme";

export function AddressesScreen() {
  const { user, selectedAddress, setSelectedAddressId, refreshSession, showInAppBanner } =
    useApp();
  const { detecting, refreshLocation } = useExpoLocation();

  const [showForm, setShowForm] = useState(false);
  const [label, setLabel] = useState("Home");
  const [fullName, setFullName] = useState(user?.name || "");
  const [mobile, setMobile] = useState(user?.mobile || "");
  const [houseNo, setHouseNo] = useState("");
  const [street, setStreet] = useState("");
  const [area, setArea] = useState("");
  const [city, setCity] = useState("Hyderabad");
  const [state, setState] = useState("Telangana");
  const [pincode, setPincode] = useState("500049");

  const saveAddress = async () => {
    if (!houseNo.trim() || !area.trim() || !pincode.trim()) {
      showInAppBanner({
        title: "Missing Details",
        message: "Please fill House/Plot No, Area, and Pincode.",
        type: "ERROR",
      });
      return;
    }

    try {
      await apiFetch("/api/addresses", {
        method: "POST",
        body: JSON.stringify({
          label,
          fullName,
          mobile,
          houseNo,
          street: street || area,
          area,
          city,
          state,
          pincode,
          isDefault: true,
        }),
      });
      await refreshSession();
      setShowForm(false);
      showInAppBanner({
        title: "Address Saved",
        message: "Your delivery address has been added.",
        type: "INFO",
      });
    } catch (err) {
      showInAppBanner({
        title: "Error",
        message: err instanceof Error ? err.message : "Could not save address",
        type: "ERROR",
      });
    }
  };

  return (
    <ScreenBackground>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        keyboardVerticalOffset={Platform.OS === "ios" ? 80 : 60}
      >
        <ScrollView
          style={styles.container}
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
        >
      {(user?.addresses || []).map((addr) => {
        const active = selectedAddress?.id === addr.id;
        return (
          <TouchableOpacity
            key={addr.id}
            onPress={() => setSelectedAddressId(addr.id)}
            style={[styles.card, SHADOW, active && styles.activeCard]}
          >
            <View style={styles.rowHeader}>
              <Text style={styles.label}>{addr.label}</Text>
              {active && (
                <View style={styles.pill}>
                  <Text style={styles.pillText}>Selected</Text>
                </View>
              )}
            </View>
            <Text style={styles.name}>{addr.fullName}</Text>
            <Text style={styles.addr}>
              {addr.houseNo}, {addr.street}, {addr.area}, {addr.city}, {addr.state} -{" "}
              {addr.pincode}
            </Text>
            <Text style={styles.phone}>Mobile: {addr.mobile}</Text>
          </TouchableOpacity>
        );
      })}

      <TouchableOpacity
        onPress={() => setShowForm((s) => !s)}
        style={styles.addToggleBtn}
      >
        <Ionicons name={showForm ? "close" : "add-circle"} size={18} color={COLORS.primaryGreen} />
        <Text style={styles.addToggleText}>
          {showForm ? "Cancel" : "Add New Delivery Address"}
        </Text>
      </TouchableOpacity>

      {showForm && (
        <View style={[styles.card, SHADOW, { gap: 10 }]}>
          <TouchableOpacity
            onPress={async () => {
              const parts = await refreshLocation();
              if (parts) {
                if (parts.street) setStreet(parts.street);
                if (parts.area) setArea(parts.area);
                if (parts.city) setCity(parts.city);
                if (parts.state) setState(parts.state);
                if (parts.pincode) setPincode(parts.pincode);
                showInAppBanner({
                  title: "Location Detected",
                  message: `${parts.area || parts.city} ${parts.pincode}`.trim(),
                  type: "INFO",
                });
              } else {
                showInAppBanner({
                  title: "Location Unavailable",
                  message: "Please grant location permission or enter address manually.",
                  type: "ERROR",
                });
              }
            }}
            style={styles.gpsBtn}
          >
            <Ionicons name="locate" size={17} color={COLORS.primaryGreen} />
            <Text style={styles.gpsBtnText}>
              {detecting ? "Detecting GPS..." : "Use Current GPS Location"}
            </Text>
          </TouchableOpacity>
          <TextInput
            value={label}
            onChangeText={setLabel}
            placeholder="Label (Home / Kitchen / Office)"
            style={styles.input}
          />
          <TextInput
            value={fullName}
            onChangeText={setFullName}
            placeholder="Full Name"
            style={styles.input}
          />
          <TextInput
            value={mobile}
            onChangeText={setMobile}
            placeholder="10-digit Mobile"
            keyboardType="phone-pad"
            style={styles.input}
          />
          <TextInput
            value={houseNo}
            onChangeText={setHouseNo}
            placeholder="Flat / House / Plot No *"
            style={styles.input}
          />
          <TextInput
            value={street}
            onChangeText={setStreet}
            placeholder="Street / Landmark"
            style={styles.input}
          />
          <TextInput
            value={area}
            onChangeText={setArea}
            placeholder="Area / Locality *"
            style={styles.input}
          />
          <TextInput
            value={city}
            onChangeText={setCity}
            placeholder="City"
            style={styles.input}
          />
          <TextInput
            value={pincode}
            onChangeText={setPincode}
            placeholder="Pincode *"
            keyboardType="number-pad"
            style={styles.input}
          />
          <TouchableOpacity onPress={saveAddress} style={styles.saveBtn}>
            <Text style={styles.saveText}>Save Address</Text>
          </TouchableOpacity>
        </View>
      )}
        </ScrollView>
      </KeyboardAvoidingView>
    </ScreenBackground>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "transparent" },
  scroll: { padding: 16, paddingBottom: 60, gap: 12 },
  card: {
    backgroundColor: COLORS.white,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  activeCard: { borderColor: COLORS.primaryGreen, backgroundColor: COLORS.lightGreen },
  rowHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  label: { fontSize: 13, fontWeight: "800", color: COLORS.darkGreen },
  pill: {
    backgroundColor: COLORS.primaryGreen,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  pillText: { color: COLORS.white, fontSize: 10, fontWeight: "700" },
  name: { fontSize: 14, fontWeight: "700", color: COLORS.foreground, marginTop: 4 },
  addr: { fontSize: 13, color: COLORS.muted, marginTop: 3, lineHeight: 18 },
  phone: { fontSize: 12, color: COLORS.muted, marginTop: 4 },
  addToggleBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.primaryGreen,
    backgroundColor: COLORS.white,
  },
  addToggleText: { fontSize: 14, fontWeight: "800", color: COLORS.primaryGreen },
  input: {
    backgroundColor: COLORS.background,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 12,
    height: 42,
    fontSize: 13,
    color: COLORS.foreground,
  },
  saveBtn: {
    backgroundColor: COLORS.primaryGreen,
    height: 44,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 4,
  },
  saveText: { color: COLORS.white, fontSize: 14, fontWeight: "800" },
  gpsBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: COLORS.lightGreen,
    borderWidth: 1,
    borderColor: COLORS.primaryGreen,
    borderRadius: 10,
    paddingVertical: 10,
  },
  gpsBtnText: { fontSize: 13, fontWeight: "700", color: COLORS.darkGreen },
});
