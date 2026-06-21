import { Ionicons } from "@expo/vector-icons";
import { Image } from "expo-image";
import { router } from "expo-router";
import React, { useCallback, useEffect, useState } from "react";
import {
  Alert,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useAuth } from "@/contexts/AuthContext";
import { useColors } from "@/hooks/useColors";
import { Product, formatPrice, supabase } from "@/lib/supabase";

const STATUS_COLORS: Record<string, string> = {
  active: "#10B981",
  sold: "#6B7280",
  archived: "#F59E0B",
  pending_review: "#3B82F6",
  rejected: "#EF4444",
};

export default function DashboardScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { user, profile, refreshProfile } = useAuth();

  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [stats, setStats] = useState({ total: 0, active: 0, views: 0, saves: 0 });

  const fetchData = useCallback(async () => {
    if (!user) return;
    const { data } = await supabase
      .from("products")
      .select("*")
      .eq("seller_id", user.id)
      .order("created_at", { ascending: false });
    if (data) {
      const prods = data as Product[];
      setProducts(prods);
      setStats({
        total: prods.length,
        active: prods.filter((p) => p.status === "active").length,
        views: prods.reduce((sum, p) => sum + (p.view_count ?? 0), 0),
        saves: prods.reduce((sum, p) => sum + (p.save_count ?? 0), 0),
      });
    }
    setLoading(false);
    setRefreshing(false);
  }, [user]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const handleAction = (product: Product, action: "delete" | "archive" | "sold" | "active") => {
    const labels: Record<string, string> = {
      delete: "Delete", archive: "Archive", sold: "Mark as Sold", active: "Relist as Active",
    };
    Alert.alert(
      `${labels[action]} Listing`,
      `${labels[action]} "${product.title}"?`,
      [
        {
          text: "Confirm",
          style: action === "delete" ? "destructive" : "default",
          onPress: async () => {
            if (action === "delete") {
              await supabase.from("products").delete().eq("id", product.id);
            } else {
              const statusMap: Record<string, string> = { archive: "archived", sold: "sold", active: "active" };
              await supabase.from("products").update({ status: statusMap[action] }).eq("id", product.id);
            }
            fetchData();
          },
        },
        { text: "Cancel", style: "cancel" },
      ]
    );
  };

  if (!user) {
    return (
      <View style={[styles.container, styles.centered, { backgroundColor: colors.background }]}>
        <Pressable style={[styles.authBtn, { backgroundColor: colors.primary }]} onPress={() => router.push("/(auth)/login")}>
          <Text style={styles.authBtnText}>Sign In to Access Dashboard</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { backgroundColor: colors.card, borderBottomColor: colors.border, paddingTop: insets.top + (Platform.OS === "web" ? 67 : 0) + 16 }]}>
        <Pressable onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={24} color={colors.foreground} />
        </Pressable>
        <Text style={[styles.headerTitle, { color: colors.foreground }]}>Seller Dashboard</Text>
        <Pressable style={[styles.addBtn, { backgroundColor: colors.primary }]} onPress={() => router.push("/(tabs)/sell")}>
          <Ionicons name="add" size={22} color="#fff" />
        </Pressable>
      </View>

      <ScrollView
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); fetchData(); refreshProfile(); }} tintColor={colors.primary} />}
        contentContainerStyle={{ paddingBottom: insets.bottom + 100 }}
      >
        <View style={styles.statsGrid}>
          {[
            { label: "Total Listings", value: stats.total, icon: "storefront-outline" },
            { label: "Active", value: stats.active, icon: "checkmark-circle-outline" },
            { label: "Total Views", value: stats.views, icon: "eye-outline" },
            { label: "Total Saves", value: stats.saves, icon: "heart-outline" },
          ].map((s) => (
            <View key={s.label} style={[styles.statCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <Ionicons name={s.icon as any} size={22} color={colors.primary} />
              <Text style={[styles.statValue, { color: colors.foreground }]}>{s.value}</Text>
              <Text style={[styles.statLabel, { color: colors.mutedForeground }]}>{s.label}</Text>
            </View>
          ))}
        </View>

        <View style={[styles.walletCard, { backgroundColor: colors.primary }]}>
          <View>
            <Text style={styles.walletLabel}>Wallet Balance</Text>
            <Text style={styles.walletAmount}>{formatPrice(profile?.wallet_balance ?? 0, "USD")}</Text>
            <Text style={styles.walletSub}>15% commission deducted from sales</Text>
          </View>
          <Ionicons name="wallet-outline" size={36} color="rgba(255,255,255,0.5)" />
        </View>

        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.foreground }]}>My Listings</Text>
          {loading ? (
            <Text style={[styles.loading, { color: colors.mutedForeground }]}>Loading...</Text>
          ) : products.length === 0 ? (
            <View style={styles.empty}>
              <Ionicons name="storefront-outline" size={48} color={colors.mutedForeground} />
              <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>No listings yet</Text>
              <Pressable style={[styles.emptyBtn, { backgroundColor: colors.primary }]} onPress={() => router.push("/(tabs)/sell")}>
                <Text style={styles.emptyBtnText}>Create First Listing</Text>
              </Pressable>
            </View>
          ) : (
            products.map((p) => (
              <View key={p.id} style={[styles.productRow, { backgroundColor: colors.card, borderColor: colors.border }]}>
                <View style={[styles.productThumb, { backgroundColor: colors.muted }]}>
                  {p.images?.[0] ? (
                    <Image source={{ uri: p.images[0] }} style={{ width: 60, height: 60 }} contentFit="cover" />
                  ) : (
                    <Ionicons name="image-outline" size={24} color={colors.mutedForeground} />
                  )}
                </View>
                <View style={{ flex: 1, paddingVertical: 8 }}>
                  <Text style={[styles.productTitle, { color: colors.foreground }]} numberOfLines={1}>{p.title}</Text>
                  <Text style={[styles.productPrice, { color: colors.primary }]}>{formatPrice(p.price, p.currency)}</Text>
                  <View style={styles.productMeta}>
                    <View style={[styles.statusBadge, { backgroundColor: `${STATUS_COLORS[p.status] ?? "#6B7280"}20` }]}>
                      <Text style={[styles.statusText, { color: STATUS_COLORS[p.status] ?? "#6B7280" }]}>{p.status.replace("_", " ")}</Text>
                    </View>
                    <Text style={[styles.productViews, { color: colors.mutedForeground }]}>
                      {p.view_count ?? 0} views
                    </Text>
                  </View>
                </View>
                <View style={styles.productActions}>
                  <Pressable
                    onPress={() => router.push({ pathname: "/product/edit", params: { id: p.id } })}
                    style={[styles.actionBtn, { backgroundColor: `${colors.primary}20` }]}
                  >
                    <Ionicons name="pencil-outline" size={15} color={colors.primary} />
                  </Pressable>
                  <Pressable onPress={() => router.push({ pathname: "/boost", params: { id: p.id } })} style={[styles.actionBtn, { backgroundColor: colors.accent }]}>
                    <Ionicons name="rocket-outline" size={15} color={colors.primary} />
                  </Pressable>
                  {p.status === "active" && (
                    <Pressable onPress={() => handleAction(p, "sold")} style={[styles.actionBtn, { backgroundColor: "#10B98120" }]}>
                      <Ionicons name="checkmark-outline" size={15} color="#10B981" />
                    </Pressable>
                  )}
                  {p.status !== "archived" && p.status !== "sold" && (
                    <Pressable onPress={() => handleAction(p, "archive")} style={[styles.actionBtn, { backgroundColor: "#F59E0B20" }]}>
                      <Ionicons name="archive-outline" size={15} color="#F59E0B" />
                    </Pressable>
                  )}
                  {(p.status === "archived" || p.status === "sold" || p.status === "rejected") && (
                    <Pressable onPress={() => handleAction(p, "active")} style={[styles.actionBtn, { backgroundColor: "#10B98120" }]}>
                      <Ionicons name="refresh-outline" size={15} color="#10B981" />
                    </Pressable>
                  )}
                  <Pressable onPress={() => handleAction(p, "delete")} style={[styles.actionBtn, { backgroundColor: "#EF444420" }]}>
                    <Ionicons name="trash-outline" size={15} color="#EF4444" />
                  </Pressable>
                </View>
              </View>
            ))
          )}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  centered: { flex: 1, alignItems: "center", justifyContent: "center" },
  header: { flexDirection: "row", alignItems: "center", paddingHorizontal: 16, paddingBottom: 16, gap: 12, borderBottomWidth: 1 },
  headerTitle: { flex: 1, fontFamily: "Inter_700Bold", fontSize: 20 },
  addBtn: { width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center" },
  statsGrid: { flexDirection: "row", flexWrap: "wrap", padding: 16, gap: 12 },
  statCard: { width: "47%", padding: 16, borderRadius: 14, borderWidth: 1, alignItems: "flex-start", gap: 6 },
  statValue: { fontFamily: "Inter_700Bold", fontSize: 22 },
  statLabel: { fontFamily: "Inter_400Regular", fontSize: 12 },
  walletCard: { marginHorizontal: 16, borderRadius: 16, padding: 20, flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 20 },
  walletLabel: { color: "rgba(255,255,255,0.8)", fontFamily: "Inter_400Regular", fontSize: 13, marginBottom: 4 },
  walletAmount: { color: "#fff", fontFamily: "Inter_700Bold", fontSize: 28, marginBottom: 2 },
  walletSub: { color: "rgba(255,255,255,0.6)", fontFamily: "Inter_400Regular", fontSize: 11 },
  section: { paddingHorizontal: 16 },
  sectionTitle: { fontFamily: "Inter_700Bold", fontSize: 18, marginBottom: 12 },
  loading: { fontFamily: "Inter_400Regular", fontSize: 14, padding: 20 },
  empty: { alignItems: "center", padding: 32, gap: 12 },
  emptyText: { fontFamily: "Inter_400Regular", fontSize: 14 },
  emptyBtn: { paddingHorizontal: 24, paddingVertical: 12, borderRadius: 12 },
  emptyBtnText: { color: "#fff", fontFamily: "Inter_600SemiBold", fontSize: 14 },
  productRow: { flexDirection: "row", alignItems: "center", borderRadius: 12, borderWidth: 1, marginBottom: 10, overflow: "hidden", gap: 10 },
  productThumb: { width: 60, height: 60, alignItems: "center", justifyContent: "center" },
  productTitle: { fontFamily: "Inter_500Medium", fontSize: 14, marginBottom: 2 },
  productPrice: { fontFamily: "Inter_700Bold", fontSize: 14, marginBottom: 4 },
  productMeta: { flexDirection: "row", alignItems: "center", gap: 8 },
  statusBadge: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 10 },
  statusText: { fontFamily: "Inter_500Medium", fontSize: 11 },
  productViews: { fontFamily: "Inter_400Regular", fontSize: 12 },
  productActions: { flexDirection: "row", flexWrap: "wrap", gap: 5, paddingRight: 10, paddingVertical: 8, maxWidth: 120 },
  actionBtn: { width: 30, height: 30, borderRadius: 8, alignItems: "center", justifyContent: "center" },
  authBtn: { paddingHorizontal: 32, paddingVertical: 14, borderRadius: 14 },
  authBtnText: { color: "#fff", fontFamily: "Inter_700Bold", fontSize: 16 },
});
