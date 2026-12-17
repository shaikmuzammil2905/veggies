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
      setError("Please enter your Partner ID/Email/Mobile and Password.");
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
        <View style={styles.brandBlock}>
          <View style={[styles.logoWrap, SHADOW]}>
            <Image
              source={require("../../assets/logo.png")}
              style={styles.logo}
              resizeMode="contain"
            />
          </View>
          <Text style={styles.brandTitle}>THE VEGGIES PARTNER</Text>
          <Text style={styles.brandSub}>Delivery Partner &amp; Fleet Portal</Text>
        </View>

        <View style={[styles.card, SHADOW]}>
          <Text style={styles.cardTitle}>Partner Sign In</Text>
          <Text style={styles.cardSub}>
            Sign in with the credentials created by THE VEGGIES Admin
          </Text>

          {!!error && (
            <View style={styles.errBox}>
              <Ionicons name="alert-circle" size={16} color={COLORS.danger} />
              <Text style={styles.errText}>{error}</Text>
            </View>
          )}

          <Text style={styles.label}>Rider Code, Email or Mobile</Text>
          <TextInput
            value={identifier}
            onChangeText={setIdentifier}
            autoCapitalize="none"
            placeholder="e.g. RDR-101 or 9876511111"
            placeholderTextColor={COLORS.muted}
            style={styles.input}
          />

          <Text style={styles.label}>Password</Text>
          <View style={styles.passWrap}>
            <TextInput
              value={password}
              onChangeText={setPassword}
              secureTextEntry={!showPass}
              placeholder="Enter password"
              placeholderTextColor={COLORS.muted}
              style={styles.passInput}
            />
            <TouchableOpacity onPress={() => setShowPass((v) => !v)} style={styles.eyeBtn}>
              <Ionicons
                name={showPass ? "eye-off-outline" : "eye-outline"}
                size={20}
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
              <Text style={styles.btnText}>Sign In as Partner</Text>
            )}
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.softBg },
  scroll: { flexGrow: 1, justifyContent: "center", padding: 20 },
  brandBlock: { alignItems: "center", marginBottom: 24 },
  logoWrap: {
    width: 84,
    height: 84,
    borderRadius: 42,
    backgroundColor: COLORS.white,
    padding: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 12,
  },
  logo: { width: "100%", height: "100%" },
  brandTitle: { fontSize: 21, fontWeight: "900", color: COLORS.darkGreen },
  brandSub: { fontSize: 13, color: COLORS.muted, marginTop: 2, fontWeight: "600" },
  card: {
    backgroundColor: COLORS.white,
    borderRadius: 24,
    padding: 22,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  cardTitle: { fontSize: 20, fontWeight: "900", color: COLORS.foreground },
  cardSub: { fontSize: 12, color: COLORS.muted, marginTop: 4, marginBottom: 16 },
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
  label: { fontSize: 12, fontWeight: "800", color: COLORS.foreground, marginBottom: 6, marginTop: 8 },
  input: {
    height: 46,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: "#FAFCF7",
    paddingHorizontal: 14,
    fontSize: 14,
    color: COLORS.foreground,
  },
  passWrap: {
    flexDirection: "row",
    alignItems: "center",
    height: 46,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: "#FAFCF7",
  },
  passInput: { flex: 1, paddingHorizontal: 14, fontSize: 14, color: COLORS.foreground },
  eyeBtn: { paddingHorizontal: 12 },
  btn: {
    marginTop: 20,
    height: 48,
    borderRadius: 14,
    backgroundColor: COLORS.primaryGreen,
    alignItems: "center",
    justifyContent: "center",
  },
  btnText: { color: COLORS.white, fontSize: 15, fontWeight: "800" },
});
