import React, { useState } from "react";
import {
  ActivityIndicator,
  Image,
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
import { useNavigation, useRoute } from "@react-navigation/native";
import { apiFetch } from "../api/client";
import { useApp } from "../context/AppContext";
import { ScreenBackground } from "../components/ScreenBackground";
import { UserSession } from "../types";
import { COLORS, SHADOW } from "../theme";

export function RegisterScreen() {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const initialType = (route.params?.initialType as "B2C" | "B2B") || "B2C";
  const initialMobile = (route.params?.mobile as string) || "";
  const { completeAuth, showInAppBanner } = useApp();

  const [accountType, setAccountType] = useState<"B2C" | "B2B">(initialType);
  const [fullName, setFullName] = useState("");
  const [mobile, setMobile] = useState(initialMobile);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [businessName, setBusinessName] = useState("");
  const [businessAddress, setBusinessAddress] = useState("");
  const [gstNumber, setGstNumber] = useState("");
  const [loading, setLoading] = useState(false);

  const handleRegister = async () => {
    if (!fullName.trim() || !mobile.trim() || !password) {
      showInAppBanner({
        title: "Missing Fields",
        message: "Name, mobile number, and password are required.",
        type: "ERROR",
      });
      return;
    }

    setLoading(true);
    try {
      const res = await apiFetch<{ ok: boolean; token?: string; user: UserSession }>(
        "/api/auth/register",
        {
          method: "POST",
          body: JSON.stringify({
            accountType,
            fullName: fullName.trim(),
            mobile: mobile.trim(),
            email: email.trim() || undefined,
            password,
            businessName: accountType === "B2B" ? businessName.trim() : undefined,
            businessAddress: accountType === "B2B" ? businessAddress.trim() : undefined,
            gstNumber: accountType === "B2B" && gstNumber.trim() ? gstNumber.trim() : undefined,
          }),
        }
      );
      await completeAuth(res.token || null, res.user);
      navigation.goBack();
    } catch (err) {
      showInAppBanner({
        title: "Registration Failed",
        message: err instanceof Error ? err.message : "Could not register",
        type: "ERROR",
      });
    } finally {
      setLoading(false);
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
      <View style={styles.brandBlock}>
        <View style={styles.logoRing}>
          <Image
            source={require("../../assets/logo.png")}
            style={styles.logo}
            resizeMode="contain"
          />
        </View>
        <View style={styles.wordmarkRow}>
          <Text style={[styles.wordmark, { color: COLORS.primaryGreen }]}>THE </Text>
          <Text style={[styles.wordmark, { color: COLORS.brandOrange }]}>VEG</Text>
          <Text style={[styles.wordmark, { color: COLORS.brandPurple }]}>GI</Text>
          <Text style={[styles.wordmark, { color: COLORS.brandOrange }]}>ES</Text>
        </View>
      </View>

      <View style={[styles.card, SHADOW]}>
        <Text style={styles.title}>Create Account</Text>
        <Text style={styles.sub}>Choose your account type</Text>

        <View style={styles.typeCol}>
          <TouchableOpacity
            onPress={() => setAccountType("B2C")}
            style={[styles.typeCard, accountType === "B2C" && styles.typeCardActive]}
          >
            <Ionicons
              name="person-outline"
              size={24}
              color={accountType === "B2C" ? COLORS.primaryGreen : COLORS.foreground}
            />
            <View style={{ flex: 1 }}>
              <Text style={styles.typeTitle}>Individual (B2C)</Text>
              <Text style={styles.typeSub}>For households & personal orders</Text>
            </View>
            {accountType === "B2C" && (
              <Ionicons name="checkmark-circle" size={22} color={COLORS.primaryGreen} />
            )}
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => setAccountType("B2B")}
            style={[styles.typeCard, accountType === "B2B" && styles.typeCardB2B]}
          >
            <Ionicons
              name="storefront-outline"
              size={24}
              color={accountType === "B2B" ? COLORS.brandPurple : COLORS.foreground}
            />
            <View style={{ flex: 1 }}>
              <Text style={styles.typeTitle}>Business (B2B)</Text>
              <Text style={styles.typeSub}>
                For Restaurants, Hotels & Caterers (Bulk pricing)
              </Text>
            </View>
            {accountType === "B2B" && (
              <Ionicons name="checkmark-circle" size={22} color={COLORS.brandPurple} />
            )}
          </TouchableOpacity>
        </View>

        <TextInput
          value={fullName}
          onChangeText={setFullName}
          placeholder="Full Name *"
          placeholderTextColor={COLORS.muted}
          style={styles.input}
        />
        <TextInput
          value={mobile}
          onChangeText={setMobile}
          placeholder="10-digit Mobile Number *"
          placeholderTextColor={COLORS.muted}
          keyboardType="phone-pad"
          style={styles.input}
        />
        <TextInput
          value={email}
          onChangeText={setEmail}
          placeholder="Email (Optional)"
          placeholderTextColor={COLORS.muted}
          autoCapitalize="none"
          style={styles.input}
        />
        <TextInput
          value={password}
          onChangeText={setPassword}
          placeholder="Password *"
          placeholderTextColor={COLORS.muted}
          secureTextEntry
          style={styles.input}
        />

        {accountType === "B2B" && (
          <>
            <TextInput
              value={businessName}
              onChangeText={setBusinessName}
              placeholder="Restaurant / Hotel / Business Name *"
              placeholderTextColor={COLORS.muted}
              style={styles.input}
            />
            <TextInput
              value={businessAddress}
              onChangeText={setBusinessAddress}
              placeholder="Business Address *"
              placeholderTextColor={COLORS.muted}
              style={styles.input}
            />
            <TextInput
              value={gstNumber}
              onChangeText={setGstNumber}
              placeholder="GST Number (Optional)"
              placeholderTextColor={COLORS.muted}
              autoCapitalize="characters"
              style={styles.input}
            />
          </>
        )}

        <TouchableOpacity
          disabled={loading}
          onPress={handleRegister}
          style={styles.submitBtn}
        >
          {loading ? (
            <ActivityIndicator color={COLORS.white} />
          ) : (
            <Text style={styles.submitText}>Create {accountType} Account</Text>
          )}
        </TouchableOpacity>
      </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </ScreenBackground>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "transparent" },
  scroll: { padding: 20, paddingBottom: 60 },
  brandBlock: { alignItems: "center", marginBottom: 14 },
  logoRing: {
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: COLORS.white,
    padding: 5,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  logo: { width: "100%", height: "100%", borderRadius: 40 },
  wordmarkRow: { flexDirection: "row", marginTop: 6 },
  wordmark: { fontSize: 20, fontWeight: "900", letterSpacing: 0.8 },
  card: {
    backgroundColor: COLORS.white,
    borderRadius: 20,
    padding: 20,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 12,
  },
  title: { fontSize: 20, fontWeight: "900", color: COLORS.foreground, textAlign: "center" },
  sub: { fontSize: 13, color: COLORS.muted, textAlign: "center", marginTop: -6 },
  typeCol: { gap: 10 },
  typeCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 12,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.white,
  },
  typeCardActive: {
    backgroundColor: COLORS.lightGreen,
    borderColor: COLORS.primaryGreen,
  },
  typeCardB2B: {
    backgroundColor: "#f7f3fb",
    borderColor: COLORS.brandPurple,
  },
  typeTitle: { fontSize: 14, fontWeight: "800", color: COLORS.foreground },
  typeSub: { fontSize: 11, color: COLORS.muted, marginTop: 2 },
  input: {
    backgroundColor: COLORS.background,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 14,
    height: 44,
    fontSize: 14,
    color: COLORS.foreground,
  },
  submitBtn: {
    height: 46,
    borderRadius: 12,
    backgroundColor: COLORS.primaryGreen,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 4,
  },
  submitText: { color: COLORS.white, fontSize: 15, fontWeight: "800" },
});
