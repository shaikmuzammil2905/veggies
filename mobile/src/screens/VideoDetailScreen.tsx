import React from "react";
import {
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import * as WebBrowser from "expo-web-browser";
import { useNavigation, useRoute } from "@react-navigation/native";
import { ScreenBackground } from "../components/ScreenBackground";
import { VideoEntry } from "./VideosScreen";
import { COLORS, SHADOW } from "../theme";

export function VideoDetailScreen() {
  const route = useRoute<any>();
  const navigation = useNavigation<any>();
  const { video, related = [] } = (route.params || {}) as {
    video?: VideoEntry;
    related?: VideoEntry[];
  };

  if (!video) {
    return (
      <ScreenBackground>
        <View style={styles.center}>
          <Ionicons name="videocam-off-outline" size={44} color={COLORS.muted} />
          <Text style={styles.emptyText}>Video is currently unavailable.</Text>
        </View>
      </ScreenBackground>
    );
  }

  const handlePlay = async () => {
    if (video.videoUrl) {
      await WebBrowser.openBrowserAsync(video.videoUrl);
    }
  };

  return (
    <ScreenBackground>
      <ScrollView style={styles.container} contentContainerStyle={styles.scroll}>
        <TouchableOpacity
          activeOpacity={0.9}
          onPress={handlePlay}
          style={[styles.playerCard, SHADOW]}
        >
          <Image
            source={{ uri: video.thumbnailUrl }}
            style={styles.playerImg}
            resizeMode="cover"
          />
          <View style={styles.playerOverlay}>
            <View style={styles.playBtn}>
              <Ionicons name="play" size={30} color={COLORS.white} />
            </View>
            <Text style={styles.watchHint}>Tap to Watch Video ({video.duration})</Text>
          </View>
        </TouchableOpacity>

        <View style={[styles.infoCard, SHADOW]}>
          <View style={styles.metaRow}>
            <View style={styles.catPill}>
              <Text style={styles.catPillText}>{video.category}</Text>
            </View>
            <Text style={styles.durationMeta}>{video.duration}</Text>
          </View>
          <Text style={styles.title}>{video.title}</Text>
          <Text style={styles.desc}>{video.description}</Text>

          <TouchableOpacity onPress={handlePlay} style={styles.watchBtn}>
            <Ionicons name="play-circle" size={20} color={COLORS.white} />
            <Text style={styles.watchBtnText}>Play Video</Text>
          </TouchableOpacity>
        </View>

        {related.length > 0 && (
          <View style={{ gap: 10 }}>
            <Text style={styles.relatedTitle}>Related Videos</Text>
            {related.map((item) => (
              <TouchableOpacity
                key={item.id}
                onPress={() =>
                  navigation.replace("VideoDetail", {
                    video: item,
                    related: related.filter((r) => r.id !== item.id).concat(video),
                  })
                }
                style={[styles.relCard, SHADOW]}
              >
                <Image
                  source={{ uri: item.thumbnailUrl }}
                  style={styles.relThumb}
                  resizeMode="cover"
                />
                <View style={{ flex: 1 }}>
                  <Text style={styles.relCat}>{item.category}</Text>
                  <Text style={styles.relName} numberOfLines={2}>
                    {item.title}
                  </Text>
                  <Text style={styles.relDur}>{item.duration}</Text>
                </View>
              </TouchableOpacity>
            ))}
          </View>
        )}
      </ScrollView>
    </ScreenBackground>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "transparent" },
  center: { flex: 1, alignItems: "center", justifyContent: "center", gap: 10 },
  emptyText: { fontSize: 15, fontWeight: "700", color: COLORS.muted },
  scroll: { padding: 14, gap: 14, paddingBottom: 32 },
  playerCard: {
    height: 220,
    borderRadius: 20,
    overflow: "hidden",
    backgroundColor: "#11220A",
  },
  playerImg: { width: "100%", height: "100%" },
  playerOverlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: "rgba(0,0,0,0.38)",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
  },
  playBtn: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: COLORS.primaryGreen,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2.5,
    borderColor: COLORS.white,
  },
  watchHint: { color: COLORS.white, fontSize: 12, fontWeight: "800" },
  infoCard: {
    backgroundColor: COLORS.white,
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  metaRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  catPill: {
    backgroundColor: COLORS.lightGreen,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  catPillText: { fontSize: 11, fontWeight: "800", color: COLORS.darkGreen },
  durationMeta: { fontSize: 12, fontWeight: "700", color: COLORS.muted },
  title: { fontSize: 18, fontWeight: "900", color: COLORS.foreground, marginTop: 10 },
  desc: { fontSize: 13, color: COLORS.muted, marginTop: 6, lineHeight: 20 },
  watchBtn: {
    marginTop: 14,
    height: 46,
    borderRadius: 12,
    backgroundColor: COLORS.primaryGreen,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  watchBtnText: { color: COLORS.white, fontSize: 15, fontWeight: "800" },
  relatedTitle: { fontSize: 15, fontWeight: "900", color: COLORS.darkGreen, marginTop: 4 },
  relCard: {
    flexDirection: "row",
    backgroundColor: COLORS.white,
    borderRadius: 14,
    padding: 10,
    gap: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: "center",
  },
  relThumb: { width: 96, height: 68, borderRadius: 10 },
  relCat: { fontSize: 11, fontWeight: "800", color: COLORS.primaryGreen },
  relName: { fontSize: 13, fontWeight: "800", color: COLORS.foreground, marginTop: 2 },
  relDur: { fontSize: 11, color: COLORS.muted, marginTop: 3 },
});
