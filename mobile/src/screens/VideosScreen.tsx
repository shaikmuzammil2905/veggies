import React, { useEffect, useMemo, useState } from "react";
import {
  FlatList,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useNavigation } from "@react-navigation/native";
import { apiFetch } from "../api/client";
import { ScreenBackground } from "../components/ScreenBackground";
import { COLORS, SHADOW } from "../theme";

export interface VideoEntry {
  id: string;
  title: string;
  description: string;
  category: string;
  duration: string;
  thumbnailUrl: string;
  videoUrl: string;
  featured?: boolean;
  views?: number;
}

const DEFAULT_VIDEOS: VideoEntry[] = [
  {
    id: "vid-1",
    title: "Inside THE VEGGIES: Triple-Sorted Farm-to-Kitchen Quality",
    description:
      "See how our Hyderabad hub hand-sorts, grades, and packs fresh vegetables before 6 AM morning dispatch.",
    category: "Sorting & Quality",
    duration: "03:20",
    thumbnailUrl: "https://veggies-five.vercel.app/images/hero-1.jpg",
    videoUrl: "https://veggies-five.vercel.app/home",
    featured: true,
    views: 1240,
  },
  {
    id: "vid-2",
    title: "Morning Harvest: Leafy Greens & Root Vegetables",
    description:
      "Direct sourcing from partner farms around Telangana for crisp, pesticide-checked daily greens.",
    category: "Farm Tour",
    duration: "02:45",
    thumbnailUrl: "https://veggies-five.vercel.app/images/hero-2.jpg",
    videoUrl: "https://veggies-five.vercel.app/home",
    views: 890,
  },
  {
    id: "vid-3",
    title: "B2B HoReCa Bulk Crate Dispatch & Cold Chain",
    description:
      "How restaurants, hotels, and caterers receive weighted crates with zero-wastage sorting.",
    category: "B2B Logistics",
    duration: "04:10",
    thumbnailUrl: "https://veggies-five.vercel.app/images/hero-3.jpg",
    videoUrl: "https://veggies-five.vercel.app/b2b",
    views: 640,
  },
  {
    id: "vid-4",
    title: "5-Minute Fresh Salad & Exotic Herbs Prep",
    description:
      "Quick kitchen tips for storing and prepping exotic vegetables and hydroponic greens.",
    category: "Kitchen & Recipes",
    duration: "03:05",
    thumbnailUrl: "https://veggies-five.vercel.app/images/hero-1.jpg",
    videoUrl: "https://veggies-five.vercel.app/home",
    views: 530,
  },
];

const CATEGORIES = [
  "All",
  "Sorting & Quality",
  "Farm Tour",
  "B2B Logistics",
  "Kitchen & Recipes",
];

export function VideosScreen() {
  const navigation = useNavigation<any>();
  const [videos, setVideos] = useState<VideoEntry[]>(DEFAULT_VIDEOS);
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [recentIds, setRecentIds] = useState<string[]>([]);

  useEffect(() => {
    AsyncStorage.getItem("veggies_recent_videos")
      .then((raw) => {
        if (raw) setRecentIds(JSON.parse(raw));
      })
      .catch(() => {});

    apiFetch<{ videos?: VideoEntry[] }>("/api/videos", { cache: "no-store" })
      .then((res) => {
        if (Array.isArray(res.videos) && res.videos.length > 0) {
          setVideos(res.videos);
        }
      })
      .catch(() => {});
  }, []);

  const featured = useMemo(
    () => videos.find((v) => v.featured) || videos[0],
    [videos]
  );

  const filtered = useMemo(() => {
    if (selectedCategory === "All") return videos;
    return videos.filter((v) => v.category === selectedCategory);
  }, [selectedCategory, videos]);

  const openVideo = async (video: VideoEntry) => {
    const nextRecent = [video.id, ...recentIds.filter((id) => id !== video.id)].slice(0, 10);
    setRecentIds(nextRecent);
    AsyncStorage.setItem("veggies_recent_videos", JSON.stringify(nextRecent)).catch(() => {});
    navigation.navigate("VideoDetail", {
      video,
      related: videos.filter((v) => v.id !== video.id),
    });
  };

  return (
    <ScreenBackground>
      <FlatList
        data={filtered}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        ListHeaderComponent={
          <View style={{ gap: 14, marginBottom: 6 }}>
            {featured && (
              <TouchableOpacity
                activeOpacity={0.9}
                onPress={() => openVideo(featured)}
                style={[styles.featuredCard, SHADOW]}
              >
                <Image
                  source={{ uri: featured.thumbnailUrl }}
                  style={styles.featuredImg}
                  resizeMode="cover"
                />
                <View style={styles.featuredOverlay}>
                  <View style={styles.featuredBadge}>
                    <Text style={styles.featuredBadgeText}>FEATURED VIDEO</Text>
                  </View>
                  <View style={styles.playCircle}>
                    <Ionicons name="play" size={24} color={COLORS.white} />
                  </View>
                  <Text style={styles.featuredTitle}>{featured.title}</Text>
                  <Text style={styles.featuredMeta}>
                    {featured.category} • {featured.duration}
                  </Text>
                </View>
              </TouchableOpacity>
            )}

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.catRow}
            >
              {CATEGORIES.map((cat) => {
                const active = selectedCategory === cat;
                return (
                  <TouchableOpacity
                    key={cat}
                    onPress={() => setSelectedCategory(cat)}
                    style={[styles.catChip, active && styles.catChipActive]}
                  >
                    <Text
                      style={[
                        styles.catChipText,
                        active && styles.catChipTextActive,
                      ]}
                    >
                      {cat}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            <Text style={styles.sectionTitle}>
              {selectedCategory === "All"
                ? "All Channels"
                : selectedCategory}
            </Text>
          </View>
        }
        renderItem={({ item }) => (
          <TouchableOpacity
            activeOpacity={0.88}
            onPress={() => openVideo(item)}
            style={[styles.card, SHADOW]}
          >
            <View style={styles.thumbWrap}>
              <Image
                source={{ uri: item.thumbnailUrl }}
                style={styles.thumb}
                resizeMode="cover"
              />
              <View style={styles.durationTag}>
                <Text style={styles.durationText}>{item.duration}</Text>
              </View>
              <View style={styles.miniPlay}>
                <Ionicons name="play" size={16} color={COLORS.white} />
              </View>
            </View>
            <View style={styles.cardBody}>
              <View style={styles.catRowSmall}>
                <Text style={styles.catLabel}>{item.category}</Text>
                {recentIds.includes(item.id) && (
                  <Text style={styles.watchedTag}>Watched</Text>
                )}
              </View>
              <Text style={styles.title} numberOfLines={2}>
                {item.title}
              </Text>
              <Text style={styles.desc} numberOfLines={2}>
                {item.description}
              </Text>
            </View>
          </TouchableOpacity>
        )}
      />
    </ScreenBackground>
  );
}

const styles = StyleSheet.create({
  list: { padding: 14, gap: 12, paddingBottom: 32 },
  featuredCard: {
    height: 210,
    borderRadius: 20,
    overflow: "hidden",
    backgroundColor: "#14290D",
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  featuredImg: { width: "100%", height: "100%" },
  featuredOverlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: "rgba(18, 40, 10, 0.56)",
    padding: 16,
    justifyContent: "flex-end",
  },
  featuredBadge: {
    position: "absolute",
    top: 14,
    left: 14,
    backgroundColor: COLORS.brandOrange,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  featuredBadgeText: { color: COLORS.white, fontSize: 10, fontWeight: "900" },
  playCircle: {
    position: "absolute",
    top: "36%",
    alignSelf: "center",
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: "rgba(71, 141, 25, 0.92)",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: COLORS.white,
  },
  featuredTitle: { color: COLORS.white, fontSize: 16, fontWeight: "900" },
  featuredMeta: { color: "#DCFCE7", fontSize: 12, fontWeight: "700", marginTop: 4 },
  catRow: { gap: 8, paddingVertical: 2 },
  catChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  catChipActive: {
    backgroundColor: COLORS.primaryGreen,
    borderColor: COLORS.primaryGreen,
  },
  catChipText: { fontSize: 12, fontWeight: "700", color: COLORS.foreground },
  catChipTextActive: { color: COLORS.white },
  sectionTitle: { fontSize: 16, fontWeight: "900", color: COLORS.darkGreen },
  card: {
    flexDirection: "row",
    backgroundColor: COLORS.white,
    borderRadius: 16,
    padding: 10,
    gap: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  thumbWrap: {
    width: 122,
    height: 90,
    borderRadius: 12,
    overflow: "hidden",
    backgroundColor: "#E5EEDB",
    justifyContent: "center",
    alignItems: "center",
  },
  thumb: { width: "100%", height: "100%" },
  miniPlay: {
    position: "absolute",
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: "rgba(0,0,0,0.55)",
    alignItems: "center",
    justifyContent: "center",
  },
  durationTag: {
    position: "absolute",
    bottom: 6,
    right: 6,
    backgroundColor: "rgba(0,0,0,0.75)",
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  durationText: { color: COLORS.white, fontSize: 10, fontWeight: "800" },
  cardBody: { flex: 1, justifyContent: "center" },
  catRowSmall: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  catLabel: { fontSize: 11, fontWeight: "800", color: COLORS.primaryGreen },
  watchedTag: { fontSize: 10, fontWeight: "700", color: COLORS.muted },
  title: { fontSize: 14, fontWeight: "800", color: COLORS.foreground, marginTop: 3 },
  desc: { fontSize: 12, color: COLORS.muted, marginTop: 3, lineHeight: 16 },
});
