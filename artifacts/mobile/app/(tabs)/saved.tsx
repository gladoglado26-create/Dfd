import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import React, { useCallback, useEffect, useState } from "react";
import {
  Dimensions,
  FlatList,
  Platform,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { ProductCard } from "@/components/ProductCard";
import { SkeletonCard } from "@/components/SkeletonCard";
import { useAuth } from "@/contexts/AuthContext";
import { useColors } from "@/hooks/useColors";
import { Product, supabase } from "@/lib/supabase";

const { width } = Dimensions.get("window");
const CARD_WIDTH = (width - 48) / 2;

export default function SavedScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { user } = useAuth();

  const [saved, setSaved] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchSaved = useCallback(async () => {
    if (!user) { setLoading(false); return; }
    try {
      const { data } = await supabase
        .from("favorites")
        .select("product:products(*, seller:profiles(*))")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false });
      if (data) setSaved(data.map((d: any) => d.product).filter(Boolean) as Product[]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [user]);

  useEffect(() => { fetchSaved(); }, [fetchSaved]);

  const handleUnsave = async (productId: string) => {
    if (!user) return;
    setSaved((prev) => prev.filter((p) => p.id !== productId));
    await supabase.from("favorites").delete().eq("user_id", user.id).eq("product_id", productId);
  };

  if (!user) {
    return (
      <View style={[styles.container, styles.centered, { backgroundColor: colors.background }]}>
        <Ionicons name="heart-outline" size={56} color={colors.mutedForeground} />
        <Text style={[styles.emptyTitle, { color: colors.foreground }]}>Save your favorites</Text>
        <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>Sign in to save and sync items across devices</Text>
        <Pressable style={[styles.btn, { backgroundColor: colors.primary }]} onPress={() => router.push("/(auth)/login")}>
          <Text style={styles.btnText}>Sign In</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { backgroundColor: colors.card, borderBottomColor: colors.border, paddingTop: insets.top + (Platform.OS === "web" ? 67 : 0) + 16 }]}>
        <Text style={[styles.headerTitle, { color: colors.foreground }]}>Saved Items</Text>
        <Text style={[styles.headerSub, { color: colors.mutedForeground }]}>{saved.length} item{saved.length !== 1 ? "s" : ""}</Text>
      </View>

      {loading ? (
        <View style={styles.grid}>
          {[1, 2, 3, 4].map((i) => (
            <View key={i} style={{ width: CARD_WIDTH }}>
              <SkeletonCard />
            </View>
          ))}
        </View>
      ) : saved.length === 0 ? (
        <View style={styles.centered}>
          <Ionicons name="heart-outline" size={56} color={colors.mutedForeground} />
          <Text style={[styles.emptyTitle, { color: colors.foreground }]}>No saved items yet</Text>
          <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>Tap the heart on any listing to save it here</Text>
          <Pressable style={[styles.btn, { backgroundColor: colors.primary }]} onPress={() => router.push("/search")}>
            <Text style={styles.btnText}>Browse Listings</Text>
          </Pressable>
        </View>
      ) : (
        <FlatList
          data={saved}
          keyExtractor={(p) => p.id}
          numColumns={2}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); fetchSaved(); }} tintColor={colors.primary} />}
          contentContainerStyle={[styles.grid, { paddingBottom: insets.bottom + 100 }]}
          columnWrapperStyle={{ gap: 14, marginBottom: 14 }}
          renderItem={({ item }) => (
            <View style={{ width: CARD_WIDTH }}>
              <ProductCard
                product={item}
                isSaved
                onSave={handleUnsave}
              />
            </View>
          )}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  centered: { flex: 1, alignItems: "center", justifyContent: "center", gap: 12, padding: 32 },
  header: { paddingHorizontal: 20, paddingBottom: 16, borderBottomWidth: 1 },
  headerTitle: { fontFamily: "Inter_700Bold", fontSize: 24 },
  headerSub: { fontFamily: "Inter_400Regular", fontSize: 13, marginTop: 2 },
  grid: { padding: 16, paddingTop: 20 },
  emptyTitle: { fontFamily: "Inter_700Bold", fontSize: 20, textAlign: "center" },
  emptyText: { fontFamily: "Inter_400Regular", fontSize: 14, textAlign: "center", lineHeight: 20 },
  btn: { paddingHorizontal: 28, paddingVertical: 13, borderRadius: 14, marginTop: 8 },
  btnText: { color: "#fff", fontFamily: "Inter_700Bold", fontSize: 15 },
});
