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
import { useNavigation } from "@react-navigation/native";
import { apiFetch } from "../api/client";
import { useApp } from "../context/AppContext";
import { useGoogleAuth } from "../hooks/useGoogleAuth";
import { ScreenBackground } from "../components/ScreenBackground";
import { UserSession } from "../types";
import { COLORS, SHADOW } from "../theme";

export function LoginScreen() {
  const navigation = useNavigation<any>();
  const { completeAuth, showInAppBanner } = useApp();
  const { googleRequest, signInWithGoogle } = useGoogleAuth();

  const [mode, setMode] = useState<"OTP" | "PASSWORD" | "FORGOT">("OTP");
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [otpToken, setOtpToken] = useState("");
  const [otpSent, setOtpSent] = useState(false);

  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const handleGoogleLogin = async () => {
    setLoading(true);
    try {
      const data = await signInWithGoogle();
      if (data?.user) {
        await completeAuth(data.token || null, data.user);
        navigation.goBack();
      }
    } catch (err) {
      showInAppBanner({
        title: "Google Sign-In Failed",
        message: err instanceof Error ? err.message : "Could not sign in with Google",
        type: "ERROR",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSendOtp = async () => {
    const cleanEmail = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      showInAppBanner({
        title: "Invalid Email",
        message: "Please enter a valid email address.",
        type: "ERROR",
      });
      return;
    }

    setLoading(true);
    try {
      const res = await apiFetch<{ otpToken?: string }>("/api/auth/send-otp", {
        method: "POST",
        body: JSON.stringify({ email: cleanEmail }),
      });
      if (res.otpToken) setOtpToken(res.otpToken);
      setOtpSent(true);
      showInAppBanner({
        title: "OTP Sent",
        message: `6-digit OTP sent to ${cleanEmail}`,
        type: "INFO",
      });
    } catch (err) {
      showInAppBanner({
        title: "OTP Error",
        message: err instanceof Error ? err.message : "Could not send OTP email",
        type: "ERROR",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async () => {
    const cleanEmail = email.trim().toLowerCase();
    if (!/^\d{6}$/.test(otp.trim())) {
      showInAppBanner({
        title: "Invalid OTP",
        message: "Enter the 6-digit OTP from your email inbox.",
        type: "ERROR",
      });
      return;
    }

    setLoading(true);
    try {
      const res = await apiFetch<{ ok: boolean; token?: string; user?: UserSession }>(
        "/api/auth/verify-otp",
        {
          method: "POST",
          body: JSON.stringify({ email: cleanEmail, otp: otp.trim(), otpToken }),
        }
      );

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
        message: "Enter email/mobile and password.",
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

  const handleForgotPassword = async () => {
    const cleanEmail = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      showInAppBanner({
        title: "Invalid Email",
        message: "Enter your registered email address.",
        type: "ERROR",
      });
      return;
    }

    setLoading(true);
    try {
      await apiFetch("/api/auth/forgot-password", {
        method: "POST",
        body: JSON.stringify({ email: cleanEmail }),
      });
      showInAppBanner({
        title: "Reset Link Sent",
        message: `Password reset link sent to ${cleanEmail}. Check your inbox.`,
        type: "INFO",
      });
      setMode("PASSWORD");
    } catch (err) {
      showInAppBanner({
        title: "Reset Failed",
        message: err instanceof Error ? err.message : "Could not send reset email",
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
          showsVerticalScrollIndicator={false}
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
            <Text style={styles.title}>Login to Your Account</Text>

            <TouchableOpacity
              disabled={!googleRequest || loading}
              onPress={handleGoogleLogin}
              style={styles.googleBtn}
            >
              <Text style={styles.googleBtnText}>Continue with Google</Text>
            </TouchableOpacity>

            <View style={styles.toggleRow}>
              <TouchableOpacity
                onPress={() => setMode("OTP")}
                style={[styles.toggleBtn, mode === "OTP" && styles.toggleActive]}
              >
                <Text style={[styles.toggleText, mode === "OTP" && styles.toggleTextActive]}>
                  Email OTP
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => setMode("PASSWORD")}
                style={[styles.toggleBtn, mode === "PASSWORD" && styles.toggleActive]}
              >
                <Text style={[styles.toggleText, mode === "PASSWORD" && styles.toggleTextActive]}>
                  Password
                </Text>
              </TouchableOpacity>
            </View>

            {mode === "OTP" && (
              <>
                <TextInput
                  value={email}
                  onChangeText={setEmail}
                  placeholder="Enter your email address"
                  placeholderTextColor={COLORS.muted}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  style={styles.input}
                />

                {otpSent && (
                  <TextInput
                    value={otp}
                    onChangeText={setOtp}
                    placeholder="Enter 6-digit OTP from inbox"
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
                      {otpSent ? "Verify & Sign In" : "Send OTP to Email"}
                    </Text>
                  )}
                </TouchableOpacity>
              </>
            )}

            {mode === "PASSWORD" && (
              <>
                <TextInput
                  value={identifier}
                  onChangeText={setIdentifier}
                  placeholder="Email or Mobile number"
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
                  onPress={() => {
                    setEmail(identifier.includes("@") ? identifier : "");
                    setMode("FORGOT");
                  }}
                  style={{ alignSelf: "flex-end" }}
                >
                  <Text style={styles.forgotLink}>Forgot Password?</Text>
                </TouchableOpacity>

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
              </>
            )}

            {mode === "FORGOT" && (
              <>
                <TextInput
                  value={email}
                  onChangeText={setEmail}
                  placeholder="Enter registered email"
                  placeholderTextColor={COLORS.muted}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  style={styles.input}
                />
                <TouchableOpacity
                  disabled={loading}
                  onPress={handleForgotPassword}
                  style={styles.submitBtn}
                >
                  {loading ? (
                    <ActivityIndicator color={COLORS.white} />
                  ) : (
                    <Text style={styles.submitText}>Send Reset Link to Inbox</Text>
                  )}
                </TouchableOpacity>
                <TouchableOpacity onPress={() => setMode("PASSWORD")} style={styles.switchBtn}>
                  <Text style={styles.switchText}>Back to Password Login</Text>
                </TouchableOpacity>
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
      </KeyboardAvoidingView>
    </ScreenBackground>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "transparent" },
  scroll: { padding: 20, paddingBottom: 60, justifyContent: "flex-start" },
  brandBlock: { alignItems: "center", marginBottom: 14, marginTop: 6 },
  logoRing: {
    width: 84,
    height: 84,
    borderRadius: 42,
    backgroundColor: COLORS.white,
    padding: 5,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  logo: { width: "100%", height: "100%", borderRadius: 38 },
  wordmarkRow: { flexDirection: "row", marginTop: 6 },
  wordmark: { fontSize: 20, fontWeight: "900", letterSpacing: 0.8 },
  card: {
    backgroundColor: "rgba(255,255,255,0.96)",
    borderRadius: 20,
    padding: 18,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 11,
  },
  title: { fontSize: 18, fontWeight: "900", color: COLORS.foreground, textAlign: "center" },
  googleBtn: {
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.white,
    alignItems: "center",
    justifyContent: "center",
  },
  googleBtnText: { fontSize: 14, fontWeight: "800", color: COLORS.foreground },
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
  input: {
    backgroundColor: COLORS.white,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 14,
    height: 46,
    fontSize: 14,
    color: COLORS.foreground,
  },
  forgotLink: { fontSize: 12, fontWeight: "700", color: COLORS.primaryGreen },
  submitBtn: {
    height: 46,
    borderRadius: 12,
    backgroundColor: COLORS.primaryGreen,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 2,
  },
  submitText: { color: COLORS.white, fontSize: 15, fontWeight: "800" },
  switchBtn: { alignItems: "center", marginTop: 4 },
  switchMuted: { fontSize: 13, color: COLORS.muted },
  switchText: { fontSize: 13, fontWeight: "800", color: COLORS.primaryGreen },
});
