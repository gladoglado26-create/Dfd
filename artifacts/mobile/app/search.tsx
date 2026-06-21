import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import React, { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Dimensions,
  FlatList,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { ProductCard } from "@/components/ProductCard";
import { SkeletonCard } from "@/components/SkeletonCard";
import { SearchBar } from "@/components/SearchBar";
import { useAuth } from "@/contexts/AuthContext";
import { useColors } from "@/hooks/useColors";
import { Product, supabase } from "@/lib/supabase";

const { width } = Dimensions.get("window");
const CARD_WIDTH = (width - 48) / 2;

const SORT_OPTIONS = [
  { key: "newest", label: "Newest" },
  { key: "price_asc", label: "Price: Low" },
  { key: "price_desc", label: "Price: High" },
  { key: "most_viewed", label: "Popular" },
];

export default function SearchScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const params = useLocalSearchParams<{ q?: string; category?: string; categoryName?: string }>();

  const [query, setQuery] = useState(params.q ?? "");
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(false);
  const [sort, setSort] = useState("newest");
  const [savedIds, setSavedIds] = useState<Set<string>>(new Set());
  const [layout, setLayout] = useState<"grid" | "list">("grid");

  const search = useCallback(async (q: string) => {
    setLoading(true);
    let qb = supabase
      .from("products")
      .select("*, seller:profiles(*)")
      .eq("status", "active");

    if (q.trim()) qb = qb.ilike("title", `%${q}%`);
    if (params.category) qb = qb.eq("category", params.category);

    if (sort === "price_asc") qb = qb.order("price", { ascending: true });
    else if (sort === "price_desc") qb = qb.order("price", { ascending: false });
    else if (sort === "most_viewed") qb = qb.order("view_count", { ascending: false });
    else qb = qb.order("is_boosted", { ascending: false }).order("created_at", { ascending: false });

    const { data } = await qb.limit(40);
    if (data) setProducts(data as Product[]);
    setLoading(false);
  }, [sort, params.category]);

  useEffect(() => { search(query); }, [sort]);
  useEffect(() => {
    if (user) {
      supabase.from("favorites").select("product_id").eq("user_id", user.id).then(({ data }) => {
        if (data) setSavedIds(new Set(data.map((f: any) => f.product_id)));
      });
    }
  }, [user]);

  useEffect(() => {
    const timer = setTimeout(() => search(query), 400);
    return () => clearTimeout(timer);
  }, [query]);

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

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { backgroundColor: colors.card, borderBottomColor: colors.border, paddingTop: insets.top + (Platform.OS === "web" ? 67 : 0) + 12 }]}>
        <View style={styles.headerRow}>
          <Pressable onPress={() => router.back()} style={styles.backBtn}>
            <Ionicons name="arrow-back" size={24} color={colors.foreground} />
          </Pressable>
          <View style={{ flex: 1 }}>
            <SearchBar
              value={query}
              onChangeText={setQuery}
              placeholder={params.categoryName ? `Search in ${params.categoryName}...` : "Search products..."}
              onSubmit={() => search(query)}
              onFilterPress={() => router.push("/filters")}
              autoFocus
            />
          </View>
          <Pressable onPress={() => setLayout((l) => l === "grid" ? "list" : "grid")} style={[styles.iconBtn, { backgroundColor: colors.muted }]}>
            <Ionicons name={layout === "grid" ? "list-outline" : "grid-outline"} size={22} color={colors.foreground} />
          </Pressable>
        </View>

        {/* Sort */}
        <FlatList
          horizontal
          data={SORT_OPTIONS}
          keyExtractor={(s) => s.key}
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: 8 }}
          renderItem={({ item }) => (
            <Pressable
              style={[styles.sortPill, { backgroundColor: sort === item.key ? colors.primary : colors.muted }]}
              onPress={() => setSort(item.key)}
            >
              <Text style={[styles.sortText, { color: sort === item.key ? "#fff" : colors.mutedForeground }]}>{item.label}</Text>
            </Pressable>
          )}
        />

        {!loading && (
          <Text style={[styles.resultCount, { color: colors.mutedForeground }]}>
            {products.length} result{products.length !== 1 ? "s" : ""}
            {params.categoryName ? ` in ${params.categoryName}` : ""}
          </Text>
        )}
      </View>

      {loading ? (
        <View style={styles.grid}>
          {[1, 2, 3, 4].map((i) => <View key={i} style={{ width: CARD_WIDTH }}><SkeletonCard /></View>)}
        </View>
      ) : products.length === 0 ? (
        <View style={styles.empty}>
          <Ionicons name="search-outline" size={56} color={colors.mutedForeground} />
          <Text style={[styles.emptyTitle, { color: colors.foreground }]}>No results found</Text>
          <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>Try different keywords or browse categories</Text>
        </View>
      ) : layout === "grid" ? (
        <FlatList
          data={products}
          keyExtractor={(p) => p.id}
          numColumns={2}
          contentContainerStyle={[styles.grid, { paddingBottom: insets.bottom + 100 }]}
          columnWrapperStyle={{ gap: 14, marginBottom: 14 }}
          renderItem={({ item }) => (
            <View style={{ width: CARD_WIDTH }}>
              <ProductCard product={item} isSaved={savedIds.has(item.id)} onSave={handleSave} />
            </View>
          )}
        />
      ) : (
        <FlatList
          data={products}
          keyExtractor={(p) => p.id}
          contentContainerStyle={{ padding: 16, paddingBottom: insets.bottom + 100 }}
          renderItem={({ item }) => (
            <ProductCard product={item} isSaved={savedIds.has(item.id)} onSave={handleSave} horizontal />
          )}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { paddingHorizontal: 12, paddingBottom: 12, borderBottomWidth: 1, gap: 10 },
  headerRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  backBtn: { padding: 4 },
  iconBtn: { width: 48, height: 48, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  sortPill: { paddingHorizontal: 14, paddingVertical: 7, borderRadius: 20 },
  sortText: { fontFamily: "Inter_500Medium", fontSize: 13 },
  resultCount: { fontFamily: "Inter_400Regular", fontSize: 13, paddingLeft: 4 },
  grid: { padding: 16, paddingTop: 20 },
  empty: { flex: 1, alignItems: "center", justifyContent: "center", gap: 12, padding: 32 },
  emptyTitle: { fontFamily: "Inter_700Bold", fontSize: 20 },
  emptyText: { fontFamily: "Inter_400Regular", fontSize: 14, textAlign: "center" },
});
