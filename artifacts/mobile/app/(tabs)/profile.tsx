import { Ionicons } from "@expo/vector-icons";
import { Image } from "expo-image";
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
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { RatingStars, VerifiedBadge } from "@/components/VerifiedBadge";
import { useAuth } from "@/contexts/AuthContext";
import { useColors } from "@/hooks/useColors";
import { formatPrice } from "@/lib/supabase";

const MENU_ITEMS = [
  { icon: "storefront-outline", label: "My Listings", route: "/dashboard" },
  { icon: "analytics-outline", label: "Seller Dashboard", route: "/dashboard" },
  { icon: "chatbubbles-outline", label: "Inbox", route: "/chat/index" },
  { icon: "heart-outline", label: "Saved Items", route: "/saved" },
  { icon: "notifications-outline", label: "Notifications", route: "/notifications" },
  { icon: "shield-checkmark-outline", label: "Get Verified", route: "/verify" },
  { icon: "rocket-outline", label: "Boost Listings", route: "/boost" },
  { icon: "settings-outline", label: "Settings", route: "/settings" },
];

export default function ProfileScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { user, profile, signOut } = useAuth();

  if (!user || !profile) {
    return (
      <View style={[styles.container, styles.centered, { backgroundColor: colors.background }]}>
        <Ionicons name="person-circle-outline" size={64} color={colors.mutedForeground} />
        <Text style={[styles.guestTitle, { color: colors.foreground }]}>Join Sellora</Text>
        <Text style={[styles.guestSub, { color: colors.mutedForeground }]}>Sign in to manage your listings, chat with sellers, and save your favorites.</Text>
        <Pressable style={[styles.authBtn, { backgroundColor: colors.primary }]} onPress={() => router.push("/(auth)/login")}>
          <Text style={styles.authBtnText}>Sign In</Text>
        </Pressable>
        <Pressable onPress={() => router.push("/(auth)/register")}>
          <Text style={[styles.registerLink, { color: colors.primary }]}>Create Account</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + 100 }}>
        {/* Header */}
        <View style={[styles.headerBg, { paddingTop: insets.top + (Platform.OS === "web" ? 67 : 0) + 16, backgroundColor: colors.card, borderBottomColor: colors.border }]}>
          <View style={styles.headerRow}>
            <View style={styles.avatarWrap}>
              {profile.avatar_url ? (
                <Image source={{ uri: profile.avatar_url }} style={styles.avatar} contentFit="cover" />
              ) : (
                <View style={[styles.avatarPlaceholder, { backgroundColor: colors.primary }]}>
                  <Text style={styles.avatarLetter}>{profile.display_name.charAt(0).toUpperCase()}</Text>
                </View>
              )}
              {profile.is_verified && (
                <View style={styles.verifiedOverlay}>
                  <VerifiedBadge />
                </View>
              )}
            </View>
            <Pressable style={[styles.editBtn, { backgroundColor: colors.muted }]} onPress={() => router.push("/edit-profile")}>
              <Ionicons name="pencil-outline" size={16} color={colors.foreground} />
              <Text style={[styles.editBtnText, { color: colors.foreground }]}>Edit</Text>
            </Pressable>
          </View>

          <Text style={[styles.displayName, { color: colors.foreground }]}>{profile.display_name}</Text>
          {profile.username && <Text style={[styles.username, { color: colors.mutedForeground }]}>@{profile.username}</Text>}
          {profile.bio && <Text style={[styles.bio, { color: colors.mutedForeground }]}>{profile.bio}</Text>}

          <View style={styles.statsRow}>
            {[
              { label: "Rating", value: profile.review_count > 0 ? profile.rating.toFixed(1) : "—" },
              { label: "Reviews", value: String(profile.review_count) },
              { label: "Balance", value: formatPrice(profile.wallet_balance, "USD") },
            ].map((s) => (
              <View key={s.label} style={[styles.statBox, { backgroundColor: colors.muted }]}>
                <Text style={[styles.statValue, { color: colors.foreground }]}>{s.value}</Text>
                <Text style={[styles.statLabel, { color: colors.mutedForeground }]}>{s.label}</Text>
              </View>
            ))}
          </View>
        </View>

        {/* Verification banner */}
        {profile.verification_status !== "approved" && (
          <Pressable
            style={[styles.verifyBanner, { backgroundColor: colors.accent, borderColor: colors.primary }]}
            onPress={() => router.push("/verify")}
          >
            <Ionicons name="shield-outline" size={20} color={colors.primary} />
            <View style={{ flex: 1 }}>
              <Text style={[styles.verifyTitle, { color: colors.primary }]}>
                {profile.verification_status === "pending" ? "Verification Pending" : "Get Verified"}
              </Text>
              <Text style={[styles.verifySub, { color: colors.mutedForeground }]}>
                {profile.verification_status === "pending" ? "Under review — usually 2 days" : "Upload your ID for a verified badge"}
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={colors.primary} />
          </Pressable>
        )}

        {/* Menu */}
        <View style={[styles.menu, { backgroundColor: colors.card, borderColor: colors.border }]}>
          {MENU_ITEMS.map((item, i) => (
            <Pressable
              key={item.route + i}
              style={({ pressed }) => [
                styles.menuItem,
                {
                  borderBottomColor: colors.border,
                  borderBottomWidth: i < MENU_ITEMS.length - 1 ? 1 : 0,
                  backgroundColor: pressed ? colors.muted : "transparent",
                },
              ]}
              onPress={() => router.push(item.route as any)}
            >
              <View style={[styles.menuIcon, { backgroundColor: colors.accent }]}>
                <Ionicons name={item.icon as any} size={20} color={colors.primary} />
              </View>
              <Text style={[styles.menuLabel, { color: colors.foreground }]}>{item.label}</Text>
              <Ionicons name="chevron-forward" size={18} color={colors.mutedForeground} />
            </Pressable>
          ))}
        </View>

        {/* Sign out */}
        <Pressable
          style={({ pressed }) => [styles.signOutBtn, { backgroundColor: colors.card, borderColor: colors.border, opacity: pressed ? 0.8 : 1 }]}
          onPress={() => signOut()}
        >
          <Ionicons name="log-out-outline" size={20} color={colors.destructive} />
          <Text style={[styles.signOutText, { color: colors.destructive }]}>Sign Out</Text>
        </Pressable>

        <Text style={[styles.version, { color: colors.mutedForeground }]}>Sellora v1.0.0</Text>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  centered: { flex: 1, alignItems: "center", justifyContent: "center", gap: 16, paddingHorizontal: 32 },
  guestTitle: { fontFamily: "Inter_700Bold", fontSize: 24, textAlign: "center" },
  guestSub: { fontFamily: "Inter_400Regular", fontSize: 15, textAlign: "center", lineHeight: 22 },
  authBtn: { paddingHorizontal: 40, paddingVertical: 15, borderRadius: 14 },
  authBtnText: { color: "#fff", fontFamily: "Inter_700Bold", fontSize: 16 },
  registerLink: { fontFamily: "Inter_600SemiBold", fontSize: 15 },
  headerBg: { padding: 20, borderBottomWidth: 1 },
  headerRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 12 },
  avatarWrap: { position: "relative" },
  avatar: { width: 72, height: 72, borderRadius: 36 },
  avatarPlaceholder: { width: 72, height: 72, borderRadius: 36, alignItems: "center", justifyContent: "center" },
  avatarLetter: { color: "#fff", fontFamily: "Inter_700Bold", fontSize: 30 },
  verifiedOverlay: { position: "absolute", bottom: 0, right: 0, backgroundColor: "#fff", borderRadius: 10 },
  editBtn: { flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20 },
  editBtnText: { fontFamily: "Inter_500Medium", fontSize: 14 },
  displayName: { fontFamily: "Inter_700Bold", fontSize: 22, marginBottom: 2 },
  username: { fontFamily: "Inter_400Regular", fontSize: 14, marginBottom: 6 },
  bio: { fontFamily: "Inter_400Regular", fontSize: 14, lineHeight: 20, marginBottom: 16 },
  statsRow: { flexDirection: "row", gap: 10 },
  statBox: { flex: 1, padding: 12, borderRadius: 12, alignItems: "center" },
  statValue: { fontFamily: "Inter_700Bold", fontSize: 16, marginBottom: 2 },
  statLabel: { fontFamily: "Inter_400Regular", fontSize: 12 },
  verifyBanner: { flexDirection: "row", alignItems: "center", gap: 12, margin: 16, padding: 14, borderRadius: 14, borderWidth: 1 },
  verifyTitle: { fontFamily: "Inter_600SemiBold", fontSize: 14 },
  verifySub: { fontFamily: "Inter_400Regular", fontSize: 12, marginTop: 2 },
  menu: { marginHorizontal: 16, borderRadius: 16, borderWidth: 1, overflow: "hidden", marginTop: 8 },
  menuItem: { flexDirection: "row", alignItems: "center", paddingHorizontal: 16, paddingVertical: 14, gap: 14 },
  menuIcon: { width: 36, height: 36, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  menuLabel: { flex: 1, fontFamily: "Inter_500Medium", fontSize: 15 },
  signOutBtn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 10, marginHorizontal: 16, marginTop: 12, borderRadius: 14, borderWidth: 1, paddingVertical: 14 },
  signOutText: { fontFamily: "Inter_600SemiBold", fontSize: 16 },
  version: { textAlign: "center", fontFamily: "Inter_400Regular", fontSize: 12, marginTop: 16 },
});
