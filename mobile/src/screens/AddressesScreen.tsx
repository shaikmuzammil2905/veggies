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
import { useNavigation } from "@react-navigation/native";
import { apiFetch } from "../api/client";
import { useApp } from "../context/AppContext";
import { useExpoLocation } from "../hooks/useExpoLocation";
import { ScreenBackground } from "../components/ScreenBackground";
import { Address } from "../types";
import { COLORS, SHADOW } from "../theme";

export function AddressesScreen() {
  const navigation = useNavigation<any>();
  const {
    user,
    addresses,
    selectedAddress,
    setSelectedAddressId,
    addLocalAddress,
    showInAppBanner,
  } = useApp();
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
  const [pincode, setPincode] = useState("");

  if (!user) {
    return (
      <ScreenBackground>
        <View style={styles.authGate}>
          <Ionicons name="location-outline" size={46} color={COLORS.primaryGreen} />
          <Text style={styles.authTitle}>Sign in to manage delivery addresses</Text>
          <TouchableOpacity
            onPress={() => navigation.navigate("Login")}
            style={styles.loginBtn}
          >
            <Text style={styles.loginBtnText}>Sign In</Text>
          </TouchableOpacity>
        </View>
      </ScreenBackground>
    );
  }

  const saveAddress = async () => {
    if (!houseNo.trim() || !area.trim() || !pincode.trim()) {
      showInAppBanner({
        title: "Missing Details",
        message: "Please fill Flat / House No, Area, and Pincode.",
        type: "ERROR",
      });
      return;
    }

    try {
      const res = await apiFetch<{ address?: Address }>("/api/addresses", {
        method: "POST",
        body: JSON.stringify({
          label: label.trim() || "Home",
          fullName: fullName.trim() || user.name,
          mobile: mobile.trim() || user.mobile || "9999999999",
          houseNo: houseNo.trim(),
          street: street.trim() || area.trim(),
          area: area.trim(),
          city: city.trim() || "Hyderabad",
          state: state.trim() || "Telangana",
          pincode: pincode.trim(),
          isDefault: true,
        }),
      });
      if (res.address) {
        await addLocalAddress(res.address);
      }
      setShowForm(false);
      showInAppBanner({
        title: "Address Saved",
        message: "Your delivery address has been saved.",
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
          {addresses.map((addr) => {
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
            <Ionicons
              name={showForm ? "close" : "add-circle"}
              size={18}
              color={COLORS.primaryGreen}
            />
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

              <View style={styles.fieldGroup}>
                <Text style={styles.fieldLabel}>Address Label (Home / Kitchen / Office) *</Text>
                <TextInput
                  value={label}
                  onChangeText={setLabel}
                  placeholder="e.g. Home, Restaurant Kitchen"
                  placeholderTextColor={COLORS.muted}
                  style={styles.input}
                />
              </View>

              <View style={styles.fieldGroup}>
                <Text style={styles.fieldLabel}>Recipient Full Name *</Text>
                <TextInput
                  value={fullName}
                  onChangeText={setFullName}
                  placeholder="Enter full name"
                  placeholderTextColor={COLORS.muted}
                  style={styles.input}
                />
              </View>

              <View style={styles.fieldGroup}>
                <Text style={styles.fieldLabel}>Contact Mobile Number *</Text>
                <TextInput
                  value={mobile}
                  onChangeText={setMobile}
                  placeholder="10-digit mobile number"
                  placeholderTextColor={COLORS.muted}
                  keyboardType="phone-pad"
                  maxLength={10}
                  style={styles.input}
                />
              </View>

              <View style={styles.fieldGroup}>
                <Text style={styles.fieldLabel}>Flat / House / Plot No *</Text>
                <TextInput
                  value={houseNo}
                  onChangeText={setHouseNo}
                  placeholder="e.g. Flat 302, Sai Residency"
                  placeholderTextColor={COLORS.muted}
                  style={styles.input}
                />
              </View>

              <View style={styles.fieldGroup}>
                <Text style={styles.fieldLabel}>Street / Road / Landmark</Text>
                <TextInput
                  value={street}
                  onChangeText={setStreet}
                  placeholder="e.g. Near Metro Pillar 12"
                  placeholderTextColor={COLORS.muted}
                  style={styles.input}
                />
              </View>

              <View style={styles.fieldGroup}>
                <Text style={styles.fieldLabel}>Area / Locality *</Text>
                <TextInput
                  value={area}
                  onChangeText={setArea}
                  placeholder="e.g. Miyapur, Madhapur"
                  placeholderTextColor={COLORS.muted}
                  style={styles.input}
                />
              </View>

              <View style={styles.rowTwo}>
                <View style={[styles.fieldGroup, { flex: 1 }]}>
                  <Text style={styles.fieldLabel}>City *</Text>
                  <TextInput
                    value={city}
                    onChangeText={setCity}
                    placeholder="Hyderabad"
                    placeholderTextColor={COLORS.muted}
                    style={styles.input}
                  />
                </View>
                <View style={[styles.fieldGroup, { flex: 1 }]}>
                  <Text style={styles.fieldLabel}>Pincode *</Text>
                  <TextInput
                    value={pincode}
                    onChangeText={setPincode}
                    placeholder="500049"
                    placeholderTextColor={COLORS.muted}
                    keyboardType="number-pad"
                    maxLength={6}
                    style={styles.input}
                  />
                </View>
              </View>

              <View style={styles.fieldGroup}>
                <Text style={styles.fieldLabel}>State</Text>
                <TextInput
                  value={state}
                  onChangeText={setState}
                  placeholder="Telangana"
                  placeholderTextColor={COLORS.muted}
                  style={styles.input}
                />
              </View>

              <TouchableOpacity onPress={saveAddress} style={styles.saveBtn}>
                <Text style={styles.saveText}>Save Delivery Address</Text>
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
  authGate: { flex: 1, alignItems: "center", justifyContent: "center", padding: 32 },
  authTitle: { fontSize: 16, fontWeight: "800", color: COLORS.foreground, marginTop: 12 },
  loginBtn: {
    marginTop: 14,
    backgroundColor: COLORS.primaryGreen,
    paddingHorizontal: 22,
    paddingVertical: 11,
    borderRadius: 12,
  },
  loginBtnText: { color: COLORS.white, fontSize: 14, fontWeight: "800" },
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
  fieldGroup: { gap: 4 },
  fieldLabel: { fontSize: 12, fontWeight: "700", color: COLORS.darkGreen, marginLeft: 2 },
  rowTwo: { flexDirection: "row", gap: 10 },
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
    marginTop: 6,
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
