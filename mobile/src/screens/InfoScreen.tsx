import React from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { useRoute } from "@react-navigation/native";
import { COLORS, SHADOW } from "../theme";

export function InfoScreen() {
  const route = useRoute<any>();
  const topic = (route.params?.topic as string) || "contact";

  const content =
    topic === "privacy"
      ? {
          title: "Privacy Policy",
          body: "THE VEGGIES collects only the information needed to fulfill your orders and deliveries (name, email, delivery address, and order history). Location permission is used solely to detect your delivery address when requested. We never sell your personal data.",
        }
      : topic === "terms"
      ? {
          title: "Terms & Conditions",
          body: "Orders placed before the daily cutoff are scheduled for next-day morning delivery in your selected slot. B2B wholesale rates apply to approved business accounts. For cancellations or quality issues, contact support within 24 hours of delivery.",
        }
      : {
          title: "Contact & Support",
          body: "Need help with an order, B2B bulk account, or delivery slot?\n\nEmail: support@theveggies.in\nService Area: Hyderabad, Telangana\nDelivery Hours: 6:00 AM – 9:00 PM",
        };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.scroll}>
      <View style={[styles.card, SHADOW]}>
        <Text style={styles.title}>{content.title}</Text>
        <Text style={styles.body}>{content.body}</Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  scroll: { padding: 16 },
  card: {
    backgroundColor: COLORS.white,
    borderRadius: 18,
    padding: 20,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  title: { fontSize: 18, fontWeight: "900", color: COLORS.darkGreen, marginBottom: 10 },
  body: { fontSize: 14, color: COLORS.foreground, lineHeight: 22 },
});
