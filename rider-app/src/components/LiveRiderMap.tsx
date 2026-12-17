import React from "react";
import { StyleSheet, View } from "react-native";
import { WebView } from "react-native-webview";
import { getApiBaseUrl } from "../api/client";
import { COLORS } from "../theme";

interface Props {
  lat: number;
  lng: number;
  height?: number;
}

export function LiveRiderMap({ lat, lng, height = 220 }: Props) {
  const uri = `${getApiBaseUrl()}/api/rider/map-embed?lat=${encodeURIComponent(
    String(lat)
  )}&lng=${encodeURIComponent(String(lng))}`;

  return (
    <View style={[styles.wrap, { height }]}>
      <WebView
        source={{ uri }}
        style={styles.webview}
        scrollEnabled={false}
        nestedScrollEnabled
        javaScriptEnabled
        domStorageEnabled
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    width: "100%",
    borderRadius: 16,
    overflow: "hidden",
    backgroundColor: "#EAF7E9",
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  webview: {
    flex: 1,
    backgroundColor: "transparent",
  },
});
