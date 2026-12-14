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
  const scale = useRef(new Animated.Value(0.95)).current;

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
    }, 1400);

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
          paddingTop: Math.max(insets.top, 20),
          paddingBottom: Math.max(insets.bottom, 0),
        },
      ]}
    >
      <Animated.View style={[styles.centerBlock, { transform: [{ scale }] }]}>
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

        <Text style={styles.tagline}>
          Fresh Vegetables for Homes,{"\n"}Restaurants & Hotels
        </Text>
        <Text style={styles.subTag}>Hyderabad • Next-Day Morning Delivery</Text>

        <View style={styles.progressTrack}>
          <View style={styles.progressFill} />
        </View>
      </Animated.View>

      <Image
        source={require("../../assets/splash-bottom.png")}
        style={styles.bottomArt}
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
  centerBlock: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 28,
  },
  logoRing: {
    width: 146,
    height: 146,
    borderRadius: 73,
    backgroundColor: COLORS.white,
    padding: 8,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#1b2418",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.1,
    shadowRadius: 14,
    elevation: 5,
  },
  logo: {
    width: "100%",
    height: "100%",
    borderRadius: 65,
  },
  wordmarkRow: {
    flexDirection: "row",
    marginTop: 18,
  },
  wordmark: {
    fontSize: 28,
    fontWeight: "900",
    letterSpacing: 1.2,
  },
  tagline: {
    marginTop: 8,
    fontSize: 15,
    fontWeight: "600",
    color: COLORS.foreground,
    textAlign: "center",
    lineHeight: 21,
  },
  subTag: {
    marginTop: 6,
    fontSize: 12,
    fontWeight: "700",
    color: COLORS.primaryGreen,
  },
  progressTrack: {
    marginTop: 18,
    width: 120,
    height: 5,
    borderRadius: 3,
    backgroundColor: "#dce8cf",
    overflow: "hidden",
  },
  progressFill: {
    width: "68%",
    height: "100%",
    borderRadius: 3,
    backgroundColor: COLORS.primaryGreen,
  },
  bottomArt: {
    width: "100%",
    height: 150,
  },
});
