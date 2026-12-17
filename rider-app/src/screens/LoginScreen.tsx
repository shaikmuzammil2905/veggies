import React, { useState } from "react";
import {
  ActivityIndicator,
  Alert,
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
import { useRider } from "../context/RiderContext";
import { COLORS, SHADOW } from "../theme";

export function LoginScreen() {
  const { login } = useRider();
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const handleLogin = async () => {
    if (!identifier.trim() || !password) {
      setError("Please enter partner username/mobile and password.");
      return;
    }
    setError("");
    setSubmitting(true);
    try {
      await login(identifier, password);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Partner login failed.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        <View style={[styles.card, SHADOW]}>
          {/* Green Header Block matching image copy 23.png */}
          <View style={styles.greenHeader}>
            <View style={styles.logoRing}>
              <Image
                source={require("../../assets/logo.png")}
                style={styles.logo}
                resizeMode="contain"
              />
            </View>
            <View style={styles.portalBadge}>
              <Ionicons name="bicycle-outline" size={14} color={COLORS.white} />
              <Text style={styles.portalBadgeText}>THE VEGGIES Partner Portal</Text>
            </View>
            <Text style={styles.headerTitle}>Partner Login</Text>
            <Text style={styles.headerSub}>
              Sign in with credentials provided by THE VEGGIES Admin
            </Text>
          </View>

          {/* Form Body */}
          <View style={styles.body}>
            {!!error && (
              <View style={styles.errBox}>
                <Ionicons name="alert-circle" size={16} color={COLORS.danger} />
                <Text style={styles.errText}>{error}</Text>
              </View>
            )}

            <Text style={styles.label}>Username / Mobile / Email</Text>
            <View style={styles.inputWrap}>
              <Ionicons name="person-outline" size={18} color={COLORS.primaryGreen} />
              <TextInput
                value={identifier}
                onChangeText={setIdentifier}
                autoCapitalize="none"
                placeholder="Enter partner username or mobile"
                placeholderTextColor={COLORS.muted}
                style={styles.input}
              />
            </View>

            <View style={styles.passLabelRow}>
              <Text style={styles.label}>Password</Text>
              <TouchableOpacity
                onPress={() =>
                  Alert.alert(
                    "Forgot Password",
                    "Please contact THE VEGGIES Admin to reset your Partner password."
                  )
                }
              >
                <Text style={styles.forgotText}>Forgot Password?</Text>
              </TouchableOpacity>
            </View>
            <View style={styles.inputWrap}>
              <Ionicons name="lock-closed-outline" size={18} color={COLORS.primaryGreen} />
              <TextInput
                value={password}
                onChangeText={setPassword}
                secureTextEntry={!showPass}
                placeholder="Enter your password"
                placeholderTextColor={COLORS.muted}
                style={styles.input}
              />
              <TouchableOpacity onPress={() => setShowPass((v) => !v)}>
                <Ionicons
                  name={showPass ? "eye-off-outline" : "eye-outline"}
                  size={19}
                  color={COLORS.muted}
                />
              </TouchableOpacity>
            </View>

            <TouchableOpacity
              disabled={submitting}
              onPress={handleLogin}
              style={[styles.btn, submitting && { opacity: 0.7 }]}
            >
              {submitting ? (
                <ActivityIndicator color={COLORS.white} />
              ) : (
                <>
                  <Text style={styles.btnText}>Login to Partner Panel</Text>
                  <Ionicons name="arrow-forward" size={18} color={COLORS.white} />
                </>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F2F8EC" },
  scroll: { flexGrow: 1, justifyContent: "center", padding: 18 },
  card: {
    backgroundColor: COLORS.white,
    borderRadius: 26,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  greenHeader: {
    backgroundColor: "#147221",
    paddingVertical: 26,
    paddingHorizontal: 20,
    alignItems: "center",
  },
  logoRing: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: COLORS.white,
    padding: 6,
    marginBottom: 12,
  },
  logo: { width: "100%", height: "100%" },
  portalBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "rgba(255,255,255,0.16)",
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 999,
    marginBottom: 10,
  },
  portalBadgeText: { color: COLORS.white, fontSize: 12, fontWeight: "700" },
  headerTitle: { color: COLORS.white, fontSize: 24, fontWeight: "900" },
  headerSub: {
    color: "#DCFCE7",
    fontSize: 12,
    textAlign: "center",
    marginTop: 4,
  },
  body: { padding: 20 },
  errBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: COLORS.dangerBg,
    borderRadius: 12,
    padding: 10,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: "#FECACA",
  },
  errText: { flex: 1, fontSize: 12, color: COLORS.danger, fontWeight: "600" },
  label: { fontSize: 13, fontWeight: "800", color: COLORS.foreground, marginBottom: 6, marginTop: 8 },
  passLabelRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 10,
  },
  forgotText: { fontSize: 12, fontWeight: "700", color: "#147221" },
  inputWrap: {
    flexDirection: "row",
    alignItems: "center",
    height: 48,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.white,
    paddingHorizontal: 12,
    gap: 10,
  },
  input: { flex: 1, fontSize: 14, color: COLORS.foreground },
  btn: {
    marginTop: 22,
    height: 50,
    borderRadius: 14,
    backgroundColor: "#147221",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  btnText: { color: COLORS.white, fontSize: 15, fontWeight: "800" },
});
