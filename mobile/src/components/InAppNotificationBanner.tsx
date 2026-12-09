import React, { useEffect, useRef } from "react";
import { Animated, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { COLORS, SHADOW } from "../theme";

export interface BannerPayload {
  title: string;
  message: string;
  type?: "ORDER" | "BUSINESS" | "PAYMENT" | "INFO" | "ERROR";
  link?: string | null;
}

interface Props {
  banner: BannerPayload | null;
  onPress?: (banner: BannerPayload) => void;
  onDismiss: () => void;
}

export function InAppNotificationBanner({ banner, onPress, onDismiss }: Props) {
  const insets = useSafeAreaInsets();
  const translateY = useRef(new Animated.Value(-140)).current;

  useEffect(() => {
    if (banner) {
      Animated.spring(translateY, {
        toValue: 0,
        useNativeDriver: true,
        tension: 65,
        friction: 10,
      }).start();
    } else {
      Animated.timing(translateY, {
        toValue: -140,
        duration: 200,
        useNativeDriver: true,
      }).start();
    }
  }, [banner, translateY]);

  if (!banner) return null;

  const isError = banner.type === "ERROR";

  return (
    <Animated.View
      style={[
        styles.wrapper,
        { top: Math.max(insets.top + 8, 16), transform: [{ translateY }] },
      ]}
    >
      <TouchableOpacity
        activeOpacity={0.92}
        onPress={() => onPress?.(banner)}
        style={[
          styles.card,
          SHADOW,
          isError ? styles.errorCard : styles.successCard,
        ]}
      >
        <View style={[styles.iconBox, isError ? styles.errorIcon : styles.greenIcon]}>
          <Ionicons
            name={isError ? "alert-circle" : "notifications"}
            size={20}
            color={isError ? COLORS.danger : COLORS.primaryGreen}
          />
        </View>
        <View style={styles.textCol}>
          <Text style={styles.title} numberOfLines={1}>
            {banner.title}
          </Text>
          <Text style={styles.message} numberOfLines={2}>
            {banner.message}
          </Text>
        </View>
        <TouchableOpacity onPress={onDismiss} hitSlop={10} style={styles.closeBtn}>
          <Ionicons name="close" size={18} color={COLORS.muted} />
        </TouchableOpacity>
      </TouchableOpacity>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    position: "absolute",
    left: 14,
    right: 14,
    zIndex: 999,
  },
  card: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.white,
    borderRadius: 16,
    padding: 12,
    borderWidth: 1,
  },
  successCard: {
    borderColor: COLORS.border,
  },
  errorCard: {
    borderColor: "#fecaca",
  },
  iconBox: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 10,
  },
  greenIcon: {
    backgroundColor: COLORS.lightGreen,
  },
  errorIcon: {
    backgroundColor: COLORS.dangerBg,
  },
  textCol: {
    flex: 1,
  },
  title: {
    fontSize: 13,
    fontWeight: "700",
    color: COLORS.foreground,
  },
  message: {
    fontSize: 12,
    color: COLORS.muted,
    marginTop: 2,
  },
  closeBtn: {
    padding: 4,
    marginLeft: 6,
  },
});
