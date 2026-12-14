import React, { useEffect, useRef } from "react";
import { Animated, Image, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import * as ExpoSplashScreen from "expo-splash-screen";
import { COLORS } from "../theme";

interface Props {
  onFinish: () => void;
}

export function SplashScreen({ onFinish }: Props) {
  const insets = useSafeAreaInsets();
  const opacity = useRef(new Animated.Value(1)).current;
  const scale = useRef(new Animated.Value(0.96)).current;

  useEffect(() => {
    Animated.spring(scale, {
      toValue: 1,
      useNativeDriver: true,
      tension: 60,
      friction: 8,
    }).start();

    const fadeTimer = setTimeout(() => {
      Animated.timing(opacity, {
        toValue: 0,
        duration: 300,
        useNativeDriver: true,
      }).start(() => onFinish());
    }, 1450);

    return () => clearTimeout(fadeTimer);
  }, [onFinish, opacity, scale]);

  return (
    <Animated.View
      onLayout={() => {
        ExpoSplashScreen.hideAsync().catch(() => {});
      }}
      style={[
        styles.container,
        {
          opacity,
          paddingTop: Math.max(insets.top + 12, 28),
          paddingBottom: Math.max(insets.bottom, 0),
        },
      ]}
    >
      <View style={styles.topBrand}>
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

      <Animated.View style={[styles.crateWrap, { transform: [{ scale }] }]}>
        <Image
          source={require("../../assets/onboarding-crate.jpg")}
          style={styles.crateImg}
          resizeMode="cover"
        />
      </Animated.View>

      <View style={styles.copyBlock}>
        <Text style={styles.titleTop}>Farm Fresh</Text>
        <Text style={styles.titleBottom}>Vegetables</Text>
        <Text style={styles.tagline}>
          Fresh, hygienic and quality produce delivered to your doorstep, next day.
        </Text>
        <Text style={styles.subTag}>Hyderabad • Next-Day Morning Delivery</Text>

        <View style={styles.progressTrack}>
          <View style={styles.progressFill} />
        </View>
      </View>

      <Image
        source={require("../../assets/splash-bottom.png")}
        style={styles.bottomWave}
        resizeMode="cover"
      />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    ...StyleSheet.absoluteFill,
    zIndex: 100,
    backgroundColor: "#f6fbef",
    justifyContent: "space-between",
    alignItems: "center",
  },
  topBrand: {
    alignItems: "center",
    paddingHorizontal: 20,
  },
  logoRing: {
    width: 82,
    height: 82,
    borderRadius: 41,
    backgroundColor: COLORS.white,
    padding: 5,
    borderWidth: 1,
    borderColor: COLORS.border,
    shadowColor: "#1b2418",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 10,
    elevation: 4,
  },
  logo: {
    width: "100%",
    height: "100%",
    borderRadius: 36,
  },
  wordmarkRow: {
    flexDirection: "row",
    marginTop: 8,
  },
  wordmark: {
    fontSize: 22,
    fontWeight: "900",
    letterSpacing: 1,
  },
  crateWrap: {
    width: "86%",
    height: 230,
    borderRadius: 28,
    overflow: "hidden",
    backgroundColor: COLORS.white,
    borderWidth: 2,
    borderColor: COLORS.border,
    shadowColor: "#1b2418",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.1,
    shadowRadius: 14,
    elevation: 5,
  },
  crateImg: {
    width: "100%",
    height: "100%",
  },
  copyBlock: {
    alignItems: "center",
    paddingHorizontal: 28,
  },
  titleTop: {
    fontSize: 30,
    fontWeight: "900",
    color: COLORS.darkGreen,
    textAlign: "center",
  },
  titleBottom: {
    fontSize: 30,
    fontWeight: "900",
    color: COLORS.brandOrange,
    textAlign: "center",
    marginTop: -4,
  },
  tagline: {
    marginTop: 8,
    fontSize: 13,
    fontWeight: "600",
    color: COLORS.muted,
    textAlign: "center",
    lineHeight: 19,
  },
  subTag: {
    marginTop: 6,
    fontSize: 12,
    fontWeight: "800",
    color: COLORS.primaryGreen,
  },
  progressTrack: {
    marginTop: 14,
    width: 130,
    height: 5,
    borderRadius: 3,
    backgroundColor: "#dce8cf",
    overflow: "hidden",
  },
  progressFill: {
    width: "72%",
    height: "100%",
    borderRadius: 3,
    backgroundColor: COLORS.primaryGreen,
  },
  bottomWave: {
    width: "100%",
    height: 74,
  },
});
