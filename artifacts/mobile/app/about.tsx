import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import React from "react";
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useColors } from "@/hooks/useColors";

const FEATURES = [
  { icon: "storefront-outline", title: "19+ Categories", desc: "Electronics, Fashion, Vehicles, Property & more" },
  { icon: "chatbubbles-outline", title: "Real-Time Chat", desc: "Instant messaging with read receipts & typing indicators" },
  { icon: "shield-checkmark-outline", title: "Verified Sellers", desc: "KYC verification with document & selfie checks" },
  { icon: "location-outline", title: "Near Me", desc: "GPS-powered local search with distance display" },
  { icon: "card-outline", title: "Secure Payments", desc: "Paystack & PayPal with seller wallet system" },
  { icon: "analytics-outline", title: "Seller Analytics", desc: "Track views, saves, messages, and revenue" },
  { icon: "rocket-outline", title: "Boost Listings", desc: "5 boost tiers to reach up to 50,000 buyers" },
  { icon: "shield-outline", title: "AI Moderation", desc: "Groq AI monitors messages and listings for safety" },
];

export default function AboutScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <ScrollView showsVerticalScrollIndicator={false}>
        <LinearGradient
          colors={[colors.primary, "#FF3300"]}
          style={[styles.hero, { paddingTop: insets.top + (Platform.OS === "web" ? 67 : 0) + 24 }]}
        >
          <Animated.View entering={FadeInDown.delay(100)}>
            <Text style={styles.heroTitle}>About Sellora</Text>
            <Text style={styles.heroSubtitle}>
              Africa's fastest-growing peer-to-peer marketplace. Buy and sell anything, anywhere.
            </Text>
          </Animated.View>
        </LinearGradient>

        <View style={[styles.content, { paddingBottom: insets.bottom + 100 }]}>
          <Text style={[styles.sectionTitle, { color: colors.foreground }]}>
            Why Sellora?
          </Text>
          <Text style={[styles.bodyText, { color: colors.mutedForeground }]}>
            Sellora is a production-ready marketplace built for the modern buyer and seller. Whether you're decluttering your home, growing a small business, or hunting for a deal — Sellora makes it seamless, safe, and social.
          </Text>

          <Text style={[styles.sectionTitle, { color: colors.foreground, marginTop: 24 }]}>
            Key Features
          </Text>

          <View style={styles.grid}>
            {FEATURES.map((f, i) => (
              <Animated.View
                key={f.icon}
                entering={FadeInDown.delay(200 + i * 60)}
                style={[styles.featureCard, { backgroundColor: colors.card, borderColor: colors.border }]}
              >
                <View style={[styles.iconCircle, { backgroundColor: colors.accent }]}>
                  <Ionicons name={f.icon as any} size={22} color={colors.primary} />
                </View>
                <Text style={[styles.featureTitle, { color: colors.foreground }]}>{f.title}</Text>
                <Text style={[styles.featureDesc, { color: colors.mutedForeground }]}>{f.desc}</Text>
              </Animated.View>
            ))}
          </View>

          <View style={[styles.versionCard, { backgroundColor: colors.muted }]}>
            <Text style={[styles.versionText, { color: colors.mutedForeground }]}>
              Version 1.0.0 · Made with ❤️ for Africa & beyond
            </Text>
          </View>
        </View>
      </ScrollView>

      <View style={[styles.footer, { backgroundColor: colors.background, paddingBottom: insets.bottom + (Platform.OS === "web" ? 34 : 0) + 16 }]}>
        <Pressable
          style={({ pressed }) => [styles.nextBtn, { backgroundColor: colors.primary, opacity: pressed ? 0.85 : 1 }]}
          onPress={() => router.push("/terms")}
        >
          <Text style={styles.nextText}>Continue</Text>
          <Ionicons name="arrow-forward" size={20} color="#fff" />
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  hero: {
    paddingHorizontal: 24,
    paddingBottom: 40,
  },
  heroTitle: {
    color: "#fff",
    fontSize: 32,
    fontFamily: "Inter_700Bold",
    marginBottom: 12,
  },
  heroSubtitle: {
    color: "rgba(255,255,255,0.85)",
    fontSize: 16,
    fontFamily: "Inter_400Regular",
    lineHeight: 24,
  },
  content: { padding: 20 },
  sectionTitle: {
    fontSize: 20,
    fontFamily: "Inter_700Bold",
    marginBottom: 12,
  },
  bodyText: {
    fontSize: 15,
    fontFamily: "Inter_400Regular",
    lineHeight: 24,
  },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 12, marginTop: 8 },
  featureCard: {
    width: "47%",
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
    gap: 8,
  },
  iconCircle: {
    width: 42,
    height: 42,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  featureTitle: { fontFamily: "Inter_600SemiBold", fontSize: 13 },
  featureDesc: { fontFamily: "Inter_400Regular", fontSize: 12, lineHeight: 16 },
  versionCard: {
    marginTop: 24,
    padding: 16,
    borderRadius: 12,
    alignItems: "center",
  },
  versionText: { fontFamily: "Inter_400Regular", fontSize: 13 },
  footer: {
    padding: 16,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: "transparent",
  },
  nextBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    height: 56,
    borderRadius: 16,
  },
  nextText: { color: "#fff", fontFamily: "Inter_700Bold", fontSize: 17 },
});
