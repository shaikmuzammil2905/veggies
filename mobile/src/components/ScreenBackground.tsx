import React from "react";
import { ImageBackground, StyleSheet, ViewStyle } from "react-native";
import { COLORS } from "../theme";

export function ScreenBackground({
  children,
  style,
}: {
  children: React.ReactNode;
  style?: ViewStyle;
}) {
  return (
    <ImageBackground
      source={require("../../assets/site-bg.png")}
      resizeMode="cover"
      style={[styles.bg, style]}
    >
      {children}
    </ImageBackground>
  );
}

const styles = StyleSheet.create({
  bg: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
});
