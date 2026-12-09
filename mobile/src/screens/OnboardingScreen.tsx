import React, { useState } from "react";
import { Image, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { COLORS } from "../theme";

const SLIDES = [
  {
    titleTop: "Farm Fresh",
    titleBottom: "Vegetables",
    subtitle: "Fresh, hygienic and quality vegetables delivered to your doorstep, next day.",
  },
  {
    titleTop: "B2B Wholesale",
    titleBottom: "& B2C Retail",
    subtitle: "Special bulk pricing tiers for restaurants, hotels, caterers, and homes.",
  },
  {
    titleTop: "Morning Slots",
    titleBottom: "6 AM Onwards",
    subtitle: "Triple-sorted produce packed fresh every evening for early morning arrival.",
  },
];

interface Props {
  onDone: () => void;
}

export function OnboardingScreen({ onDone }: Props) {
  const insets = useSafeAreaInsets();
  const [idx, setIdx] = useState(0);

  const finish = async () => {
    await AsyncStorage.setItem("veggies_onboarded", "1").catch(() => {});
    onDone();
  };

  const slide = SLIDES[idx];

  return (
    <View
      style={[
        styles.container,
        {
          paddingTop: Math.max(insets.top + 16, 28),
          paddingBottom: Math.max(insets.bottom + 20, 28),
        },
      ]}
    >
      <View style={styles.artWrap}>
        <Image
          source={require("../../assets/onboarding-crate.jpg")}
          style={styles.crateImg}
          resizeMode="cover"
        />
      </View>

      <View style={styles.textBlock}>
        <Text style={styles.titleTop}>{slide.titleTop}</Text>
        <Text style={styles.titleBottom}>{slide.titleBottom}</Text>
        <Text style={styles.subtitle}>{slide.subtitle}</Text>

        <View style={styles.dots}>
          {SLIDES.map((_, i) => (
            <View key={i} style={[styles.dot, i === idx && styles.dotActive]} />
          ))}
        </View>
      </View>

      <View style={styles.actions}>
        <TouchableOpacity
          activeOpacity={0.9}
          onPress={() => {
            if (idx < SLIDES.length - 1) setIdx(idx + 1);
            else finish();
          }}
          style={styles.ctaBtn}
        >
          <Text style={styles.ctaText}>
            {idx < SLIDES.length - 1 ? "Next" : "Get Started"}
          </Text>
          <Ionicons name="arrow-forward" size={18} color={COLORS.white} />
        </TouchableOpacity>

        <TouchableOpacity onPress={finish} style={styles.skipBtn}>
          <Text style={styles.skipText}>Skip</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f6fbef",
    paddingHorizontal: 24,
    justifyContent: "space-between",
    alignItems: "center",
  },
  artWrap: {
    width: "100%",
    height: 290,
    borderRadius: 28,
    overflow: "hidden",
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  crateImg: {
    width: "100%",
    height: "100%",
  },
  textBlock: {
    alignItems: "center",
    paddingHorizontal: 8,
  },
  titleTop: {
    fontSize: 32,
    fontWeight: "900",
    color: COLORS.darkGreen,
    textAlign: "center",
  },
  titleBottom: {
    fontSize: 32,
    fontWeight: "900",
    color: COLORS.brandOrange,
    textAlign: "center",
    marginTop: -4,
  },
  subtitle: {
    marginTop: 12,
    fontSize: 15,
    color: COLORS.muted,
    textAlign: "center",
    lineHeight: 22,
  },
  dots: {
    flexDirection: "row",
    gap: 8,
    marginTop: 18,
  },
  dot: {
    width: 9,
    height: 9,
    borderRadius: 5,
    backgroundColor: "#cfd9c5",
  },
  dotActive: {
    width: 24,
    backgroundColor: COLORS.primaryGreen,
  },
  actions: {
    width: "100%",
    alignItems: "center",
    gap: 12,
  },
  ctaBtn: {
    width: "100%",
    height: 52,
    borderRadius: 26,
    backgroundColor: COLORS.primaryGreen,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  ctaText: {
    color: COLORS.white,
    fontSize: 16,
    fontWeight: "800",
  },
  skipBtn: {
    paddingVertical: 6,
    paddingHorizontal: 16,
  },
  skipText: {
    fontSize: 15,
    fontWeight: "700",
    color: COLORS.foreground,
  },
});
