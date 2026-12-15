import React, { useEffect, useRef } from "react";
import { Animated, Image, StyleSheet } from "react-native";
import * as ExpoSplashScreen from "expo-splash-screen";

interface Props {
  onFinish: () => void;
}

export function SplashScreen({ onFinish }: Props) {
  const opacity = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    const fadeTimer = setTimeout(() => {
      Animated.timing(opacity, {
        toValue: 0,
        duration: 280,
        useNativeDriver: true,
      }).start(() => onFinish());
    }, 1350);

    return () => clearTimeout(fadeTimer);
  }, [onFinish, opacity]);

  return (
    <Animated.View
      onLayout={() => {
        ExpoSplashScreen.hideAsync().catch(() => {});
      }}
      style={[styles.container, { opacity }]}
    >
      <Image
        source={require("../../assets/splash.png")}
        style={styles.image}
        resizeMode="cover"
      />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    ...StyleSheet.absoluteFill,
    zIndex: 100,
    backgroundColor: "#f3f9ec",
  },
  image: {
    width: "100%",
    height: "100%",
  },
});
