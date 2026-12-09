import React, { useState } from "react";
import {
  ActivityIndicator,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useNavigation } from "@react-navigation/native";
import { apiFetch } from "../api/client";
import { useApp } from "../context/AppContext";
import { UserSession } from "../types";
import { COLORS, SHADOW } from "../theme";

export function LoginScreen() {
  const navigation = useNavigation<any>();
  const { completeAuth, showInAppBanner } = useApp();

  const [mode, setMode] = useState<"OTP" | "PASSWORD">("OTP");
  const [mobile, setMobile] = useState("");
  const [otp, setOtp] = useState("");
  const [otpToken, setOtpToken] = useState<string | null>(null);
  const [otpSent, setOtpSent] = useState(false);

  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSendOtp = async () => {
    const clean = mobile.replace(/\D/g, "").slice(-10);
    if (!/^[6-9]\d{9}$/.test(clean)) {
      showInAppBanner({
        title: "Invalid Mobile",
        message: "Please enter a valid 10-digit Indian mobile number.",
        type: "ERROR",
      });
      return;
    }

    setLoading(true);
    try {
      const res = await apiFetch<{ ok: boolean; otpToken?: string; devOtp?: string }>(
        "/api/auth/otp/send",
        {
          method: "POST",
          body: JSON.stringify({ mobile: clean }),
        }
      );
      setOtpToken(res.otpToken || null);
      setOtpSent(true);
      if (res.devOtp) setOtp(res.devOtp);
      showInAppBanner({
        title: "OTP Sent",
        message: res.devOtp
          ? `Verification OTP: ${res.devOtp}`
          : `6-digit OTP sent to +91 ${clean}`,
        type: "INFO",
      });
    } catch (err) {
      showInAppBanner({
        title: "OTP Error",
        message: err instanceof Error ? err.message : "Could not send OTP",
        type: "ERROR",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async () => {
    const clean = mobile.replace(/\D/g, "").slice(-10);
    if (!/^\d{6}$/.test(otp.trim())) {
      showInAppBanner({
        title: "Invalid OTP",
        message: "Enter the 6-digit OTP.",
        type: "ERROR",
      });
      return;
    }

    setLoading(true);
    try {
      const res = await apiFetch<{
        ok: boolean;
        token?: string;
        needsRegistration?: boolean;
        user?: UserSession;
      }>("/api/auth/otp/verify", {
        method: "POST",
        body: JSON.stringify({ mobile: clean, otp: otp.trim(), otpToken }),
      });

      if (res.needsRegistration) {
        navigation.replace("Register", { initialType: "B2C", mobile: clean });
        return;
      }

      if (res.user) {
        await completeAuth(res.token || null, res.user);
        navigation.goBack();
      }
    } catch (err) {
      showInAppBanner({
        title: "Verification Failed",
        message: err instanceof Error ? err.message : "Invalid or expired OTP",
        type: "ERROR",
      });
    } finally {
      setLoading(false);
    }
  };

  const handlePasswordLogin = async () => {
    if (!identifier.trim() || !password) {
      showInAppBanner({
        title: "Missing Credentials",
        message: "Enter mobile/email and password.",
        type: "ERROR",
      });
      return;
    }

    setLoading(true);
    try {
      const res = await apiFetch<{ ok: boolean; token?: string; user: UserSession }>(
        "/api/auth/login",
        {
          method: "POST",
          body: JSON.stringify({ identifier: identifier.trim(), password }),
        }
      );
      await completeAuth(res.token || null, res.user);
      navigation.goBack();
    } catch (err) {
      showInAppBanner({
        title: "Sign In Failed",
        message: err instanceof Error ? err.message : "Invalid credentials",
        type: "ERROR",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.scroll}>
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
        <Text style={styles.title}>Login to Your Account</Text>

        <View style={styles.toggleRow}>
          <TouchableOpacity
            onPress={() => setMode("OTP")}
            style={[styles.toggleBtn, mode === "OTP" && styles.toggleActive]}
          >
            <Text style={[styles.toggleText, mode === "OTP" && styles.toggleTextActive]}>
              Mobile (OTP)
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => setMode("PASSWORD")}
            style={[styles.toggleBtn, mode === "PASSWORD" && styles.toggleActive]}
          >
            <Text style={[styles.toggleText, mode === "PASSWORD" && styles.toggleTextActive]}>
              Email / Password
            </Text>
          </TouchableOpacity>
        </View>

        {mode === "OTP" ? (
          <>
            <View style={styles.phoneWrap}>
              <Text style={styles.prefix}>+91</Text>
              <TextInput
                value={mobile}
                onChangeText={setMobile}
                placeholder="Enter mobile number"
                placeholderTextColor={COLORS.muted}
                keyboardType="phone-pad"
                maxLength={10}
                style={styles.phoneInput}
              />
            </View>

            {otpSent && (
              <TextInput
                value={otp}
                onChangeText={setOtp}
                placeholder="Enter 6-digit OTP"
                placeholderTextColor={COLORS.muted}
                keyboardType="number-pad"
                maxLength={6}
                style={styles.input}
              />
            )}

            <TouchableOpacity
              disabled={loading}
              onPress={otpSent ? handleVerifyOtp : handleSendOtp}
              style={styles.submitBtn}
            >
              {loading ? (
                <ActivityIndicator color={COLORS.white} />
              ) : (
                <Text style={styles.submitText}>
                  {otpSent ? "Verify & Sign In" : "Send OTP"}
                </Text>
              )}
            </TouchableOpacity>
          </>
        ) : (
          <>
            <TextInput
              value={identifier}
              onChangeText={setIdentifier}
              placeholder="Mobile number or Email"
              placeholderTextColor={COLORS.muted}
              autoCapitalize="none"
              style={styles.input}
            />
            <TextInput
              value={password}
              onChangeText={setPassword}
              placeholder="Password"
              placeholderTextColor={COLORS.muted}
              secureTextEntry
              style={styles.input}
            />
            <TouchableOpacity
              disabled={loading}
              onPress={handlePasswordLogin}
              style={styles.submitBtn}
            >
              {loading ? (
                <ActivityIndicator color={COLORS.white} />
              ) : (
                <Text style={styles.submitText}>Sign In</Text>
              )}
            </TouchableOpacity>

            <View style={styles.demoBox}>
              <Text style={styles.demoTitle}>Quick Demo Accounts:</Text>
              <View style={styles.demoRow}>
                <TouchableOpacity
                  onPress={() => {
                    setIdentifier("9876543210");
                    setPassword("Veggies@123");
                  }}
                  style={styles.demoChip}
                >
                  <Text style={styles.demoText}>B2C (Ravi)</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => {
                    setIdentifier("9876500001");
                    setPassword("Veggies@123");
                  }}
                  style={[styles.demoChip, { borderColor: COLORS.brandPurple }]}
                >
                  <Text style={[styles.demoText, { color: COLORS.brandPurple }]}>
                    B2B (Spice Garden)
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          </>
        )}

        <TouchableOpacity
          onPress={() => navigation.replace("Register", { initialType: "B2C" })}
          style={styles.switchBtn}
        >
          <Text style={styles.switchMuted}>
            New to THE VEGGIES? <Text style={styles.switchText}>Create Account</Text>
          </Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  scroll: { padding: 20, justifyContent: "center", flexGrow: 1 },
  brandBlock: { alignItems: "center", marginBottom: 16 },
  logoRing: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: COLORS.white,
    padding: 5,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  logo: { width: "100%", height: "100%", borderRadius: 44 },
  wordmarkRow: { flexDirection: "row", marginTop: 8 },
  wordmark: { fontSize: 22, fontWeight: "900", letterSpacing: 0.8 },
  card: {
    backgroundColor: COLORS.white,
    borderRadius: 20,
    padding: 20,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 12,
  },
  title: { fontSize: 19, fontWeight: "900", color: COLORS.foreground, textAlign: "center" },
  toggleRow: {
    flexDirection: "row",
    backgroundColor: COLORS.background,
    borderRadius: 12,
    padding: 4,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  toggleBtn: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 9,
    alignItems: "center",
  },
  toggleActive: { backgroundColor: COLORS.primaryGreen },
  toggleText: { fontSize: 13, fontWeight: "700", color: COLORS.muted },
  toggleTextActive: { color: COLORS.white },
  phoneWrap: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.background,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 14,
    height: 46,
    gap: 10,
  },
  prefix: { fontSize: 14, fontWeight: "800", color: COLORS.darkGreen },
  phoneInput: { flex: 1, fontSize: 14, color: COLORS.foreground },
  input: {
    backgroundColor: COLORS.background,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 14,
    height: 46,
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
  demoBox: {
    backgroundColor: COLORS.lightGreen,
    borderRadius: 12,
    padding: 12,
    marginTop: 4,
  },
  demoTitle: { fontSize: 12, fontWeight: "700", color: COLORS.darkGreen, marginBottom: 8 },
  demoRow: { flexDirection: "row", gap: 8 },
  demoChip: {
    flex: 1,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.primaryGreen,
    borderRadius: 10,
    paddingVertical: 8,
    alignItems: "center",
  },
  demoText: { fontSize: 12, fontWeight: "700", color: COLORS.primaryGreen },
  switchBtn: { alignItems: "center", marginTop: 6 },
  switchMuted: { fontSize: 13, color: COLORS.muted },
  switchText: { fontSize: 13, fontWeight: "800", color: COLORS.primaryGreen },
});
