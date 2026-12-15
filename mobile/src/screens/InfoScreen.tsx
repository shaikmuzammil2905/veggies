import React from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useRoute } from "@react-navigation/native";
import { ScreenBackground } from "../components/ScreenBackground";
import { COLORS, SHADOW } from "../theme";

export function InfoScreen() {
  const route = useRoute<any>();
  const topic = (route.params?.topic as string) || "contact";

  const content =
    topic === "privacy"
      ? {
          icon: "shield-checkmark" as const,
          title: "Privacy Policy",
          subtitle: "How THE VEGGIES protects your account & order data",
          body: "THE VEGGIES collects only the information needed to fulfill your orders and deliveries (name, email, delivery address, and order history).\n\nLocation permission is used solely to detect your delivery address when requested. Payment credentials are handled securely by Razorpay and never stored on your device.\n\nWe never sell or share your personal data with third-party advertisers.",
        }
      : topic === "terms"
      ? {
          icon: "document-text" as const,
          title: "Terms & Conditions",
          subtitle: "Ordering, delivery slots & quality guarantee",
          body: "Orders placed before the daily cutoff are scheduled for next-day morning delivery in your selected slot.\n\nB2B wholesale rates apply to approved business accounts. For cancellations, missing items, or freshness quality issues, contact support within 24 hours of delivery for an instant replacement or refund.",
        }
      : {
          icon: "headset" as const,
          title: "Contact & Support",
          subtitle: "We're here to help 7 days a week",
          body: "Need help with an order, B2B bulk account, or delivery slot?\n\nEmail: support@theveggies.in\nService Area: Hyderabad, Telangana\nDelivery Hours: 6:00 AM – 9:00 PM\nSupport Desk: 7:00 AM – 10:00 PM",
        };

  return (
    <ScreenBackground>
      <ScrollView style={styles.container} contentContainerStyle={styles.scroll}>
        <View style={[styles.card, SHADOW]}>
          <View style={styles.iconCircle}>
            <Ionicons name={content.icon} size={28} color={COLORS.primaryGreen} />
          </View>
          <Text style={styles.title}>{content.title}</Text>
          <Text style={styles.subtitle}>{content.subtitle}</Text>
          <View style={styles.divider} />
          <Text style={styles.body}>{content.body}</Text>
        </View>
      </ScrollView>
    </ScreenBackground>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "transparent" },
  scroll: { padding: 16, paddingBottom: 32 },
  card: {
    backgroundColor: COLORS.white,
    borderRadius: 20,
    padding: 20,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  iconCircle: {
    width: 54,
    height: 54,
    borderRadius: 16,
    backgroundColor: COLORS.lightGreen,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 12,
  },
  title: { fontSize: 20, fontWeight: "900", color: COLORS.darkGreen },
  subtitle: { fontSize: 12, color: COLORS.muted, marginTop: 3 },
  divider: { height: 1, backgroundColor: COLORS.border, marginVertical: 14 },
  body: { fontSize: 14, color: COLORS.foreground, lineHeight: 22 },
});
