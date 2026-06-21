import { Ionicons } from "@expo/vector-icons";
import { FlashList } from "@shopify/flash-list";
import { Image } from "expo-image";
import { router } from "expo-router";
import React, { useCallback, useEffect, useState } from "react";
import {
  Dimensions,
  FlatList,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { SkeletonCard } from "@/components/SkeletonCard";
import { ProductCard } from "@/components/ProductCard";
import { SearchBar } from "@/components/SearchBar";
import { useAuth } from "@/contexts/AuthContext";
import { useColors } from "@/hooks/useColors";
import { CATEGORIES, Product, supabase } from "@/lib/supabase";

const { width } = Dimensions.get("window");
const CARD_WIDTH = (width - 48) / 2;

const FEATURED_CATEGORIES = CATEGORIES.slice(0, 8);

export default function HomeScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { user, profile } = useAuth();

  const [products, setProducts] = useState<Product[]>([]);
  const [boostedProducts, setBoostedProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [savedIds, setSavedIds] = useState<Set<string>>(new Set());
  const [searchQuery, setSearchQuery] = useState("");

  const fetchProducts = useCallback(async () => {
    try {
      const { data: boosted } = await supabase
        .from("products")
        .select("*, seller:profiles(*)")
        .eq("status", "active")
        .eq("is_boosted", true)
        .order("created_at", { ascending: false })
        .limit(8);

      const { data: latest } = await supabase
        .from("products")
        .select("*, seller:profiles(*)")
        .eq("status", "active")
        .order("created_at", { ascending: false })
        .limit(30);

      if (boosted) setBoostedProducts(boosted as Product[]);
      if (latest) setProducts(latest as Product[]);
    } catch {
      // show cached
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  useEffect(() => {
    if (!user) return;
    supabase
      .from("favorites")
      .select("product_id")
      .eq("user_id", user.id)
      .then(({ data }) => {
        if (data) setSavedIds(new Set(data.map((f: any) => f.product_id)));
      });
  }, [user]);

  const handleSave = async (productId: string) => {
    if (!user) { router.push("/(auth)/login"); return; }
    const isSaved = savedIds.has(productId);
    if (isSaved) {
      setSavedIds((prev) => { const s = new Set(prev); s.delete(productId); return s; });
      await supabase.from("favorites").delete().eq("user_id", user.id).eq("product_id", productId);
    } else {
      setSavedIds((prev) => new Set(prev).add(productId));
      await supabase.from("favorites").insert({ user_id: user.id, product_id: productId });
    }
  };

  const handleRefresh = () => {
    setRefreshing(true);
    fetchProducts();
  };

  const topPad = insets.top + (Platform.OS === "web" ? 67 : 0);

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Header */}
      <View style={[styles.header, { paddingTop: topPad + 12, backgroundColor: colors.card, borderBottomColor: colors.border }]}>
        <View style={styles.headerTop}>
          <View>
            <Text style={[styles.greeting, { color: colors.mutedForeground }]}>
              {profile ? `Hi, ${profile.display_name.split(" ")[0]}` : "Good day"}
            </Text>
            <Text style={[styles.tagline, { color: colors.foreground }]}>Find deals near you</Text>
          </View>
          <View style={styles.headerActions}>
            <Pressable style={[styles.iconBtn, { backgroundColor: colors.muted }]} onPress={() => router.push("/near-me")}>
              <Ionicons name="location-outline" size={22} color={colors.primary} />
            </Pressable>
            <Pressable style={[styles.iconBtn, { backgroundColor: colors.muted }]} onPress={() => router.push("/notifications")}>
              <Ionicons name="notifications-outline" size={22} color={colors.foreground} />
            </Pressable>
          </View>
        </View>
        <Pressable onPress={() => router.push("/search")}>
          <SearchBar
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder="Search anything..."
            editable={false}
            onPress={() => router.push("/search")}
          />
        </Pressable>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={handleRefresh} tintColor={colors.primary} />}
        contentContainerStyle={{ paddingBottom: 100 }}
      >
        {/* Categories */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Categories</Text>
            <Pressable onPress={() => router.push("/categories" as any)}>
              <Text style={[styles.seeAll, { color: colors.primary }]}>See all</Text>
            </Pressable>
          </View>
          <FlatList
            horizontal
            data={FEATURED_CATEGORIES}
            keyExtractor={(c) => c.id}
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ paddingHorizontal: 16, gap: 12 }}
            renderItem={({ item }) => (
              <Pressable
                style={({ pressed }) => [
                  styles.catChip,
                  { backgroundColor: colors.card, borderColor: colors.border, opacity: pressed ? 0.8 : 1 },
                ]}
                onPress={() => router.push({ pathname: "/search", params: { category: item.id } })}
              >
                <Ionicons name={item.icon as any} size={20} color={colors.primary} />
                <Text style={[styles.catName, { color: colors.foreground }]}>{item.name}</Text>
              </Pressable>
            )}
          />
        </View>

        {/* Boosted */}
        {boostedProducts.length > 0 && (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <View style={styles.sectionTitleRow}>
                <Ionicons name="rocket-outline" size={16} color={colors.primary} />
                <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Sponsored</Text>
              </View>
            </View>
            <FlatList
              horizontal
              data={boostedProducts}
              keyExtractor={(p) => p.id}
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ paddingHorizontal: 16, gap: 12 }}
              renderItem={({ item }) => (
                <View style={{ width: CARD_WIDTH }}>
                  <ProductCard
                    product={item}
                    isSaved={savedIds.has(item.id)}
                    onSave={handleSave}
                  />
                </View>
              )}
            />
          </View>
        )}

        {/* Near Me */}
        <View style={styles.section}>
          <Pressable
            style={({ pressed }) => [
              styles.nearMeBanner,
              { backgroundColor: colors.primary, opacity: pressed ? 0.9 : 1 },
            ]}
            onPress={() => router.push("/near-me")}
          >
            <View>
              <Text style={styles.nearMeTitle}>Near Me</Text>
              <Text style={styles.nearMeSub}>Discover listings close to you</Text>
            </View>
            <Ionicons name="navigate-outline" size={32} color="rgba(255,255,255,0.8)" />
          </Pressable>
        </View>

        {/* Latest */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Latest Listings</Text>
            <Pressable onPress={() => router.push("/search")}>
              <Text style={[styles.seeAll, { color: colors.primary }]}>See all</Text>
            </Pressable>
          </View>

          {loading ? (
            <View style={styles.grid}>
              {[1, 2, 3, 4].map((i) => (
                <View key={i} style={[styles.gridItem, { width: CARD_WIDTH }]}>
                  <SkeletonCard />
                </View>
              ))}
            </View>
          ) : products.length === 0 ? (
            <View style={styles.empty}>
              <Ionicons name="storefront-outline" size={48} color={colors.mutedForeground} />
              <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>No listings yet. Be the first to sell!</Text>
            </View>
          ) : (
            <View style={styles.grid}>
              {products.map((p) => (
                <View key={p.id} style={[styles.gridItem, { width: CARD_WIDTH }]}>
                  <ProductCard
                    product={p}
                    isSaved={savedIds.has(p.id)}
                    onSave={handleSave}
                  />
                </View>
              ))}
            </View>
          )}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    paddingHorizontal: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
  },
  headerTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 12,
  },
  greeting: { fontFamily: "Inter_400Regular", fontSize: 13, marginBottom: 2 },
  tagline: { fontFamily: "Inter_700Bold", fontSize: 20 },
  headerActions: { flexDirection: "row", gap: 10 },
  iconBtn: { width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center" },
  section: { marginTop: 20 },
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 16,
    marginBottom: 12,
  },
  sectionTitleRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  sectionTitle: { fontFamily: "Inter_700Bold", fontSize: 17 },
  seeAll: { fontFamily: "Inter_500Medium", fontSize: 13 },
  catChip: {
    alignItems: "center",
    padding: 12,
    borderRadius: 14,
    borderWidth: 1,
    gap: 6,
    minWidth: 72,
  },
  catName: { fontFamily: "Inter_500Medium", fontSize: 11 },
  nearMeBanner: {
    marginHorizontal: 16,
    borderRadius: 16,
    padding: 20,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  nearMeTitle: { color: "#fff", fontFamily: "Inter_700Bold", fontSize: 18, marginBottom: 4 },
  nearMeSub: { color: "rgba(255,255,255,0.8)", fontFamily: "Inter_400Regular", fontSize: 13 },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    paddingHorizontal: 16,
    gap: 14,
  },
  gridItem: {},
  empty: { alignItems: "center", padding: 40, gap: 12 },
  emptyText: { fontFamily: "Inter_400Regular", fontSize: 14, textAlign: "center" },
});
