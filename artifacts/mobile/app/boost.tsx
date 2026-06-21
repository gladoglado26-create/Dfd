import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { LinearGradient } from "expo-linear-gradient";
import { router, useLocalSearchParams } from "expo-router";
import React, { useState } from "react";
import {
  ActivityIndicator,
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
import { useColors } from "@/hooks/useColors";
import { BOOST_TIERS, supabase } from "@/lib/supabase";

export default function BoostScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { user, profile } = useAuth();
  const { id: productId } = useLocalSearchParams<{ id?: string }>();

  const [selected, setSelected] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const selectedTier = BOOST_TIERS.find((t) => t.id === selected);

  const handleBoost = async () => {
    if (!user || !selected || !selectedTier) return;
    if (!productId) {
      Alert.alert("Error", "No product selected");
      return;
    }

    const walletBalance = profile?.wallet_balance ?? 0;
    if (walletBalance < selectedTier.price) {
      Alert.alert(
        "Insufficient Balance",
        `You need $${selectedTier.price.toFixed(2)} but your wallet has $${walletBalance.toFixed(2)}. Please add funds first.`,
        [{ text: "OK" }]
      );
      return;
    }

    setLoading(true);
    try {
      const expiresAt = new Date();
      expiresAt.setDate(expiresAt.getDate() + selectedTier.days);

      await supabase.from("boosts").insert({
        product_id: productId,
        user_id: user.id,
        tier: selected,
        price: selectedTier.price,
        days: selectedTier.days,
        expires_at: expiresAt.toISOString(),
        status: "active",
      });

      await supabase.from("products").update({
        is_boosted: true,
        boost_expires_at: expiresAt.toISOString(),
      }).eq("id", productId);

      await supabase.from("profiles").update({
        wallet_balance: walletBalance - selectedTier.price,
      }).eq("id", user.id);

      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      Alert.alert("Boost Activated!", `Your listing is now boosted for ${selectedTier.days} day${selectedTier.days > 1 ? "s" : ""} and will reach ${selectedTier.reach}.`, [
        { text: "View Dashboard", onPress: () => router.push("/dashboard") },
        { text: "OK", onPress: () => router.back() },
      ]);
    } catch (e: any) {
      Alert.alert("Error", e.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { backgroundColor: colors.card, borderBottomColor: colors.border, paddingTop: insets.top + (Platform.OS === "web" ? 67 : 0) + 16 }]}>
        <Pressable onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={24} color={colors.foreground} />
        </Pressable>
        <Text style={[styles.headerTitle, { color: colors.foreground }]}>Boost Listing</Text>
      </View>

      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 100 }]}>
        <View style={[styles.heroBanner, { backgroundColor: colors.primary }]}>
          <Ionicons name="rocket-outline" size={36} color="rgba(255,255,255,0.9)" />
          <View>
            <Text style={styles.heroTitle}>Reach more buyers</Text>
            <Text style={styles.heroSub}>Boosted listings get priority placement</Text>
          </View>
        </View>

        <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Choose a Boost Tier</Text>

        {BOOST_TIERS.map((tier) => (
          <Pressable
            key={tier.id}
            style={[
              styles.tierCard,
              {
                backgroundColor: colors.card,
                borderColor: selected === tier.id ? tier.color : colors.border,
                borderWidth: selected === tier.id ? 2 : 1,
              },
            ]}
            onPress={() => { setSelected(tier.id); Haptics.selectionAsync(); }}
          >
            <View style={[styles.tierBadge, { backgroundColor: `${tier.color}20` }]}>
              <Text style={[styles.tierName, { color: tier.color }]}>{tier.name}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <View style={styles.tierRow}>
                <Text style={[styles.tierPrice, { color: colors.foreground }]}>${tier.price.toFixed(2)}</Text>
                <Text style={[styles.tierDays, { color: colors.mutedForeground }]}>{tier.days} day{tier.days > 1 ? "s" : ""}</Text>
              </View>
              <View style={styles.tierReachRow}>
                <Ionicons name="people-outline" size={14} color={tier.color} />
                <Text style={[styles.tierReach, { color: tier.color }]}>{tier.reach} estimated reach</Text>
              </View>
            </View>
            {selected === tier.id && (
              <Ionicons name="checkmark-circle" size={24} color={tier.color} />
            )}
          </Pressable>
        ))}

        <View style={[styles.featureList, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.featureTitle, { color: colors.foreground }]}>All boosts include:</Text>
          {[
            "Priority placement in search results",
            "Featured in home feed",
            "Highlighted in category browsing",
            "Boost badge on your listing",
          ].map((f) => (
            <View key={f} style={styles.featureItem}>
              <Ionicons name="checkmark-circle-outline" size={16} color={colors.primary} />
              <Text style={[styles.featureText, { color: colors.mutedForeground }]}>{f}</Text>
            </View>
          ))}
        </View>

        <View style={[styles.walletInfo, { backgroundColor: colors.muted }]}>
          <Ionicons name="wallet-outline" size={18} color={colors.mutedForeground} />
          <Text style={[styles.walletText, { color: colors.mutedForeground }]}>
            Wallet balance: <Text style={{ color: colors.foreground, fontFamily: "Inter_600SemiBold" }}>${(profile?.wallet_balance ?? 0).toFixed(2)}</Text>
          </Text>
        </View>
      </ScrollView>

      <View style={[styles.footer, { backgroundColor: colors.card, borderTopColor: colors.border, paddingBottom: insets.bottom + (Platform.OS === "web" ? 34 : 0) + 16 }]}>
        <Pressable
          style={[styles.boostBtn, { backgroundColor: selected ? colors.primary : colors.muted }]}
          onPress={handleBoost}
          disabled={!selected || loading}
        >
          {loading ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <>
              <Ionicons name="rocket-outline" size={20} color={selected ? "#fff" : colors.mutedForeground} />
              <Text style={[styles.boostBtnText, { color: selected ? "#fff" : colors.mutedForeground }]}>
                {selected ? `Boost for $${selectedTier?.price.toFixed(2)}` : "Select a tier to continue"}
              </Text>
            </>
          )}
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { flexDirection: "row", alignItems: "center", paddingHorizontal: 16, paddingBottom: 16, gap: 12, borderBottomWidth: 1 },
  headerTitle: { fontFamily: "Inter_700Bold", fontSize: 20 },
  content: { padding: 16, gap: 12 },
  heroBanner: { flexDirection: "row", alignItems: "center", gap: 16, padding: 20, borderRadius: 16, marginBottom: 8 },
  heroTitle: { color: "#fff", fontFamily: "Inter_700Bold", fontSize: 18 },
  heroSub: { color: "rgba(255,255,255,0.8)", fontFamily: "Inter_400Regular", fontSize: 13 },
  sectionTitle: { fontFamily: "Inter_700Bold", fontSize: 18, marginVertical: 8 },
  tierCard: { flexDirection: "row", alignItems: "center", borderRadius: 14, padding: 16, gap: 12 },
  tierBadge: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20 },
  tierName: { fontFamily: "Inter_700Bold", fontSize: 14 },
  tierRow: { flexDirection: "row", alignItems: "baseline", gap: 8, marginBottom: 4 },
  tierPrice: { fontFamily: "Inter_700Bold", fontSize: 20 },
  tierDays: { fontFamily: "Inter_400Regular", fontSize: 13 },
  tierReachRow: { flexDirection: "row", alignItems: "center", gap: 4 },
  tierReach: { fontFamily: "Inter_500Medium", fontSize: 12 },
  featureList: { borderRadius: 14, borderWidth: 1, padding: 16, gap: 10, marginTop: 4 },
  featureTitle: { fontFamily: "Inter_600SemiBold", fontSize: 15, marginBottom: 4 },
  featureItem: { flexDirection: "row", alignItems: "center", gap: 8 },
  featureText: { fontFamily: "Inter_400Regular", fontSize: 13 },
  walletInfo: { flexDirection: "row", alignItems: "center", gap: 8, padding: 12, borderRadius: 10 },
  walletText: { fontFamily: "Inter_400Regular", fontSize: 13 },
  footer: { padding: 16, paddingTop: 12, borderTopWidth: 1 },
  boostBtn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, height: 56, borderRadius: 16 },
  boostBtnText: { fontFamily: "Inter_700Bold", fontSize: 16 },
});
