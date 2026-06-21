import { Ionicons } from "@expo/vector-icons";
import { Image } from "expo-image";
import { router, useLocalSearchParams } from "expo-router";
import React, { useEffect, useState } from "react";
import {
  Alert,
  Dimensions,
  FlatList,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { ProductCard } from "@/components/ProductCard";
import { RatingStars, VerifiedBadge } from "@/components/VerifiedBadge";
import { useAuth } from "@/contexts/AuthContext";
import { useColors } from "@/hooks/useColors";
import { Product, Profile, Review, supabase } from "@/lib/supabase";

const { width } = Dimensions.get("window");
const CARD_WIDTH = (width - 48) / 2;

export default function SellerProfileScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { user } = useAuth();

  const [seller, setSeller] = useState<Profile | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [activeTab, setActiveTab] = useState<"listings" | "reviews">("listings");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) return;
    Promise.all([
      supabase.from("profiles").select("*").eq("id", id).single(),
      supabase.from("products").select("*").eq("seller_id", id).eq("status", "active").order("is_boosted", { ascending: false }).order("created_at", { ascending: false }),
      supabase.from("reviews").select("*, reviewer:profiles!reviews_reviewer_id_fkey(*)").eq("seller_id", id).order("created_at", { ascending: false }),
    ]).then(([s, p, r]) => {
      if (s.data) setSeller(s.data as Profile);
      if (p.data) setProducts(p.data as Product[]);
      if (r.data) setReviews(r.data as Review[]);
      setLoading(false);
    });
  }, [id]);

  const handleReport = () => {
    if (!user) { router.push("/(auth)/login"); return; }
    Alert.alert("Report Seller", "Why are you reporting this seller?", [
      { text: "Fraud / Scam", onPress: () => {} },
      { text: "Fake Profile", onPress: () => {} },
      { text: "Harassment", onPress: () => {} },
      { text: "Cancel", style: "cancel" },
    ]);
  };

  if (!seller && !loading) {
    return (
      <View style={[styles.container, styles.centered, { backgroundColor: colors.background }]}>
        <Text style={[styles.notFound, { color: colors.foreground }]}>Seller not found</Text>
        <Pressable onPress={() => router.back()} style={[styles.backBtn2, { backgroundColor: colors.primary }]}>
          <Text style={styles.backBtn2Text}>Go Back</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { backgroundColor: colors.card, borderBottomColor: colors.border, paddingTop: insets.top + (Platform.OS === "web" ? 67 : 0) + 8 }]}>
        <Pressable onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={24} color={colors.foreground} />
        </Pressable>
        <Text style={[styles.headerTitle, { color: colors.foreground }]} numberOfLines={1}>{seller?.display_name ?? "Seller Profile"}</Text>
        <Pressable onPress={handleReport}>
          <Ionicons name="flag-outline" size={22} color={colors.mutedForeground} />
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + 100 }}>
        {/* Seller info */}
        <View style={[styles.sellerCard, { backgroundColor: colors.card, borderBottomColor: colors.border }]}>
          <View style={[styles.avatar, { backgroundColor: colors.primary }]}>
            {seller?.avatar_url ? (
              <Image source={{ uri: seller.avatar_url }} style={{ width: 72, height: 72 }} contentFit="cover" />
            ) : (
              <Text style={styles.avatarLetter}>{seller?.display_name?.charAt(0) ?? "?"}</Text>
            )}
          </View>
          <View style={styles.sellerNameRow}>
            <Text style={[styles.sellerName, { color: colors.foreground }]}>{seller?.display_name}</Text>
            {seller?.is_verified && <VerifiedBadge showLabel />}
          </View>
          {seller?.bio && <Text style={[styles.bio, { color: colors.mutedForeground }]}>{seller.bio}</Text>}

          <View style={styles.statsRow}>
            {[
              { label: "Listings", value: String(products.length) },
              { label: "Rating", value: (seller?.review_count ?? 0) > 0 ? seller!.rating.toFixed(1) : "—" },
              { label: "Reviews", value: String(seller?.review_count ?? 0) },
            ].map((s) => (
              <View key={s.label} style={[styles.stat, { backgroundColor: colors.muted }]}>
                <Text style={[styles.statValue, { color: colors.foreground }]}>{s.value}</Text>
                <Text style={[styles.statLabel, { color: colors.mutedForeground }]}>{s.label}</Text>
              </View>
            ))}
          </View>

          <View style={styles.locationRow}>
            {seller?.city && <><Ionicons name="location-outline" size={14} color={colors.mutedForeground} /><Text style={[styles.location, { color: colors.mutedForeground }]}>{[seller.city, seller.country].filter(Boolean).join(", ")}</Text></>}
            <Text style={[styles.joined, { color: colors.mutedForeground }]}>Joined {new Date(seller?.created_at ?? "").getFullYear()}</Text>
          </View>
        </View>

        {/* Tabs */}
        <View style={[styles.tabBar, { backgroundColor: colors.card, borderBottomColor: colors.border }]}>
          {(["listings", "reviews"] as const).map((tab) => (
            <Pressable key={tab} style={[styles.tab, { borderBottomColor: activeTab === tab ? colors.primary : "transparent" }]} onPress={() => setActiveTab(tab)}>
              <Text style={[styles.tabText, { color: activeTab === tab ? colors.primary : colors.mutedForeground }]}>
                {tab.charAt(0).toUpperCase() + tab.slice(1)}
                {tab === "listings" ? ` (${products.length})` : ` (${reviews.length})`}
              </Text>
            </Pressable>
          ))}
        </View>

        {activeTab === "listings" ? (
          <View style={styles.grid}>
            {products.map((p) => (
              <View key={p.id} style={{ width: CARD_WIDTH }}>
                <ProductCard product={p} />
              </View>
            ))}
          </View>
        ) : (
          <View style={styles.reviewsList}>
            {reviews.length === 0 ? (
              <View style={styles.empty}>
                <Ionicons name="star-outline" size={40} color={colors.mutedForeground} />
                <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>No reviews yet</Text>
              </View>
            ) : reviews.map((r) => (
              <View key={r.id} style={[styles.reviewCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
                <View style={styles.reviewHeader}>
                  <View style={[styles.reviewerAvatar, { backgroundColor: colors.primary }]}>
                    <Text style={styles.reviewerLetter}>{(r.reviewer as any)?.display_name?.charAt(0) ?? "?"}</Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.reviewerName, { color: colors.foreground }]}>{(r.reviewer as any)?.display_name ?? "User"}</Text>
                    <RatingStars rating={r.rating} />
                  </View>
                  <Text style={[styles.reviewDate, { color: colors.mutedForeground }]}>{new Date(r.created_at).toLocaleDateString()}</Text>
                </View>
                {r.comment && <Text style={[styles.reviewComment, { color: colors.mutedForeground }]}>{r.comment}</Text>}
              </View>
            ))}
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  centered: { flex: 1, alignItems: "center", justifyContent: "center", gap: 12 },
  notFound: { fontFamily: "Inter_700Bold", fontSize: 18 },
  backBtn2: { paddingHorizontal: 24, paddingVertical: 12, borderRadius: 12 },
  backBtn2Text: { color: "#fff", fontFamily: "Inter_600SemiBold" },
  header: { flexDirection: "row", alignItems: "center", paddingHorizontal: 16, paddingBottom: 12, gap: 12, borderBottomWidth: 1 },
  headerTitle: { flex: 1, fontFamily: "Inter_700Bold", fontSize: 18 },
  sellerCard: { padding: 20, borderBottomWidth: 1, alignItems: "flex-start", gap: 10 },
  avatar: { width: 72, height: 72, borderRadius: 36, alignItems: "center", justifyContent: "center", overflow: "hidden" },
  avatarLetter: { color: "#fff", fontFamily: "Inter_700Bold", fontSize: 28 },
  sellerNameRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  sellerName: { fontFamily: "Inter_700Bold", fontSize: 20 },
  bio: { fontFamily: "Inter_400Regular", fontSize: 14, lineHeight: 20 },
  statsRow: { flexDirection: "row", gap: 10, width: "100%" },
  stat: { flex: 1, padding: 12, borderRadius: 12, alignItems: "center" },
  statValue: { fontFamily: "Inter_700Bold", fontSize: 16, marginBottom: 2 },
  statLabel: { fontFamily: "Inter_400Regular", fontSize: 12 },
  locationRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  location: { fontFamily: "Inter_400Regular", fontSize: 13 },
  joined: { fontFamily: "Inter_400Regular", fontSize: 13 },
  tabBar: { flexDirection: "row", borderBottomWidth: 1 },
  tab: { flex: 1, alignItems: "center", paddingVertical: 14, borderBottomWidth: 2 },
  tabText: { fontFamily: "Inter_600SemiBold", fontSize: 14 },
  grid: { flexDirection: "row", flexWrap: "wrap", padding: 16, gap: 14 },
  reviewsList: { padding: 16, gap: 12 },
  empty: { alignItems: "center", padding: 40, gap: 10 },
  emptyText: { fontFamily: "Inter_400Regular", fontSize: 14 },
  reviewCard: { borderRadius: 14, borderWidth: 1, padding: 14, gap: 10 },
  reviewHeader: { flexDirection: "row", alignItems: "center", gap: 10 },
  reviewerAvatar: { width: 36, height: 36, borderRadius: 18, alignItems: "center", justifyContent: "center" },
  reviewerLetter: { color: "#fff", fontFamily: "Inter_700Bold", fontSize: 14 },
  reviewerName: { fontFamily: "Inter_600SemiBold", fontSize: 14 },
  reviewDate: { fontFamily: "Inter_400Regular", fontSize: 12 },
  reviewComment: { fontFamily: "Inter_400Regular", fontSize: 14, lineHeight: 20 },
});
