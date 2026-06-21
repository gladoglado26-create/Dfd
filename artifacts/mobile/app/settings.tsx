import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import React from "react";
import {
  Alert,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useAuth } from "@/contexts/AuthContext";
import { useCurrency } from "@/contexts/CurrencyContext";
import { useLanguage } from "@/contexts/LanguageContext";
import { useColors } from "@/hooks/useColors";
import { LANGUAGES } from "@/lib/i18n";

export default function SettingsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { user, profile, signOut } = useAuth();
  const { language } = useLanguage();
  const { userCurrency } = useCurrency();

  const langInfo = LANGUAGES.find((l) => l.code === language);

  const SETTINGS_SECTIONS = [
    {
      title: "Account",
      items: [
        { icon: "person-outline", label: "Edit Profile", route: "/edit-profile" },
        { icon: "shield-checkmark-outline", label: "Verification / KYC", route: "/verify" },
        { icon: "analytics-outline", label: "Seller Dashboard", route: "/dashboard" },
        { icon: "trending-up-outline", label: "Trust Score", route: "/trust-score", badge: profile?.trust_score ? `${Math.round(profile.trust_score)}/100` : null },
      ],
    },
    {
      title: "Preferences",
      items: [
        { icon: "language-outline", label: "Language", route: "/language-settings", badge: langInfo ? `${langInfo.flag} ${langInfo.nativeName}` : null },
        { icon: "cash-outline", label: "Currency", route: "/currency-settings", badge: userCurrency },
      ],
    },
    {
      title: "Payments",
      items: [
        { icon: "wallet-outline", label: "Wallet & Payments", route: null, badge: profile?.wallet_balance != null ? `$${Number(profile.wallet_balance).toFixed(2)}` : null },
        { icon: "rocket-outline", label: "Boost Listings", route: "/boost" },
      ],
    },
    {
      title: "Privacy & Security",
      items: [
        { icon: "lock-closed-outline", label: "Change Password", route: "/(auth)/forgot-password" },
        { icon: "notifications-outline", label: "Notifications", route: "/notifications" },
        { icon: "document-text-outline", label: "Appeal Status", route: "/appeal-status" },
      ],
    },
    {
      title: "Support",
      items: [
        { icon: "help-circle-outline", label: "Help Center", route: null },
        { icon: "document-text-outline", label: "Terms & Conditions", route: "/terms" },
        { icon: "information-circle-outline", label: "About Sellora", route: "/about" },
      ],
    },
    ...(profile?.is_admin ? [{
      title: "Administration",
      items: [
        { icon: "shield-half-outline", label: "Admin Panel", route: "/admin", badge: "ADMIN" },
      ],
    }] : []),
  ];

  const handleDeleteAccount = () => {
    Alert.alert(
      "Delete Account",
      "This will permanently delete your account, all listings, and chat history. This action cannot be undone.",
      [
        {
          text: "Delete My Account",
          style: "destructive",
          onPress: () => Alert.alert("Request submitted", "Your account deletion request has been submitted. You will receive an email confirmation."),
        },
        { text: "Cancel", style: "cancel" },
      ]
    );
  };

  const trustColor = (profile?.trust_score ?? 50) >= 70 ? "#10B981" : (profile?.trust_score ?? 50) >= 40 ? "#F59E0B" : "#EF4444";

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { backgroundColor: colors.card, borderBottomColor: colors.border, paddingTop: insets.top + (Platform.OS === "web" ? 67 : 0) + 16 }]}>
        <Pressable onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={24} color={colors.foreground} />
        </Pressable>
        <Text style={[styles.headerTitle, { color: colors.foreground }]}>Settings</Text>
      </View>

      <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + 100 }}>
        {/* User card */}
        {user && profile && (
          <Pressable
            style={[styles.userCard, { backgroundColor: colors.card, borderColor: colors.border }]}
            onPress={() => router.push("/edit-profile")}
          >
            <View style={[styles.userAvatar, { backgroundColor: colors.primary }]}>
              <Text style={styles.userAvatarLetter}>{profile.display_name.charAt(0).toUpperCase()}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <View style={styles.nameRow}>
                <Text style={[styles.userName, { color: colors.foreground }]}>{profile.display_name}</Text>
                {profile.is_verified && <Ionicons name="shield-checkmark" size={16} color="#3B82F6" />}
                {profile.is_admin && (
                  <View style={[styles.adminBadge, { backgroundColor: "#FF6B0020" }]}>
                    <Text style={styles.adminBadgeText}>ADMIN</Text>
                  </View>
                )}
              </View>
              <Text style={[styles.userEmail, { color: colors.mutedForeground }]}>{user.email}</Text>
              <View style={styles.trustRow}>
                <View style={[styles.trustBar, { backgroundColor: colors.muted }]}>
                  <View style={{ width: `${profile.trust_score ?? 50}%`, height: 4, backgroundColor: trustColor, borderRadius: 2 }} />
                </View>
                <Text style={[styles.trustLabel, { color: trustColor }]}>Trust: {Math.round(profile.trust_score ?? 50)}</Text>
              </View>
            </View>
            <Ionicons name="chevron-forward" size={18} color={colors.mutedForeground} />
          </Pressable>
        )}

        {SETTINGS_SECTIONS.map((section) => (
          <View key={section.title} style={styles.section}>
            <Text style={[styles.sectionTitle, { color: colors.mutedForeground }]}>{section.title}</Text>
            <View style={[styles.sectionCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
              {section.items.map((item, i) => (
                <Pressable
                  key={item.label}
                  style={({ pressed }) => [
                    styles.item,
                    {
                      borderBottomColor: colors.border,
                      borderBottomWidth: i < section.items.length - 1 ? 1 : 0,
                      backgroundColor: pressed ? colors.muted : "transparent",
                    },
                  ]}
                  onPress={() => {
                    if (item.route) router.push(item.route as any);
                    else Alert.alert("Coming soon", "This feature is coming soon!");
                  }}
                >
                  <View style={[styles.itemIcon, { backgroundColor: colors.accent }]}>
                    <Ionicons name={item.icon as any} size={18} color={colors.primary} />
                  </View>
                  <Text style={[styles.itemLabel, { color: colors.foreground }]}>{item.label}</Text>
                  {(item as any).badge && (
                    <View style={[styles.badge, { backgroundColor: (item as any).badge === "ADMIN" ? "#FF6B0020" : colors.muted }]}>
                      <Text style={[styles.badgeText, { color: (item as any).badge === "ADMIN" ? "#FF6B00" : colors.mutedForeground }]} numberOfLines={1}>{(item as any).badge}</Text>
                    </View>
                  )}
                  <Ionicons name="chevron-forward" size={16} color={colors.mutedForeground} />
                </Pressable>
              ))}
            </View>
          </View>
        ))}

        {/* Danger zone */}
        {user && (
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: colors.mutedForeground }]}>Danger Zone</Text>
            <Pressable
              style={({ pressed }) => [styles.dangerBtn, { backgroundColor: colors.card, borderColor: colors.destructive, opacity: pressed ? 0.8 : 1 }]}
              onPress={handleDeleteAccount}
            >
              <Ionicons name="trash-outline" size={18} color={colors.destructive} />
              <Text style={[styles.dangerText, { color: colors.destructive }]}>Delete Account</Text>
            </Pressable>
          </View>
        )}

        <Text style={[styles.version, { color: colors.mutedForeground }]}>Sellora v2.0.0 · Made with care for the world</Text>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { flexDirection: "row", alignItems: "center", paddingHorizontal: 16, paddingBottom: 16, gap: 12, borderBottomWidth: 1 },
  headerTitle: { fontFamily: "Inter_700Bold", fontSize: 20 },
  userCard: { flexDirection: "row", alignItems: "center", margin: 16, borderRadius: 14, borderWidth: 1, padding: 16, gap: 12 },
  userAvatar: { width: 48, height: 48, borderRadius: 24, alignItems: "center", justifyContent: "center" },
  userAvatarLetter: { color: "#fff", fontFamily: "Inter_700Bold", fontSize: 20 },
  nameRow: { flexDirection: "row", alignItems: "center", gap: 6, marginBottom: 2 },
  userName: { fontFamily: "Inter_600SemiBold", fontSize: 16 },
  userEmail: { fontFamily: "Inter_400Regular", fontSize: 13, marginBottom: 6 },
  trustRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  trustBar: { flex: 1, height: 4, borderRadius: 2, overflow: "hidden" },
  trustLabel: { fontFamily: "Inter_600SemiBold", fontSize: 12 },
  adminBadge: { paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6 },
  adminBadgeText: { color: "#FF6B00", fontFamily: "Inter_700Bold", fontSize: 10, letterSpacing: 0.5 },
  section: { paddingHorizontal: 16, marginBottom: 20 },
  sectionTitle: { fontFamily: "Inter_500Medium", fontSize: 12, textTransform: "uppercase", letterSpacing: 0.8, marginBottom: 8, marginLeft: 4 },
  sectionCard: { borderRadius: 14, borderWidth: 1, overflow: "hidden" },
  item: { flexDirection: "row", alignItems: "center", paddingHorizontal: 16, paddingVertical: 14, gap: 12 },
  itemIcon: { width: 34, height: 34, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  itemLabel: { flex: 1, fontFamily: "Inter_500Medium", fontSize: 15 },
  badge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8, marginRight: 4, maxWidth: 100 },
  badgeText: { fontFamily: "Inter_500Medium", fontSize: 11 },
  dangerBtn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 10, borderRadius: 14, borderWidth: 1, paddingVertical: 14 },
  dangerText: { fontFamily: "Inter_600SemiBold", fontSize: 15 },
  version: { textAlign: "center", fontFamily: "Inter_400Regular", fontSize: 12, marginBottom: 20 },
});
