import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { Image } from "expo-image";
import { router, useLocalSearchParams } from "expo-router";
import React, { useEffect, useRef, useState } from "react";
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

import { RatingStars, VerifiedBadge } from "@/components/VerifiedBadge";
import { useAuth } from "@/contexts/AuthContext";
import { useColors } from "@/hooks/useColors";
import { Product, formatPrice, supabase } from "@/lib/supabase";

const { width } = Dimensions.get("window");

export default function ProductDetailScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { user } = useAuth();

  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [isSaved, setIsSaved] = useState(false);
  const [currentImage, setCurrentImage] = useState(0);
  const listRef = useRef<FlatList>(null);

  useEffect(() => {
    if (!id) return;
    supabase
      .from("products")
      .select("*, seller:profiles(*)")
      .eq("id", id)
      .single()
      .then(({ data }) => {
        if (data) {
          setProduct(data as Product);
          // Track view (exclude seller)
          if (user && user.id !== (data as any).seller_id) {
            supabase.from("product_views").insert({ product_id: id, viewer_id: user.id }).then(() => {});
            supabase.from("products").update({ view_count: (data.view_count ?? 0) + 1 }).eq("id", id).then(() => {});
          }
        }
        setLoading(false);
      });
    if (user) {
      supabase.from("favorites").select("id").eq("user_id", user.id).eq("product_id", id).single().then(({ data }) => setIsSaved(!!data));
    }
  }, [id, user]);

  const handleSave = async () => {
    if (!user) { router.push("/(auth)/login"); return; }
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    if (isSaved) {
      setIsSaved(false);
      await supabase.from("favorites").delete().eq("user_id", user.id).eq("product_id", id!);
    } else {
      setIsSaved(true);
      await supabase.from("favorites").insert({ user_id: user.id, product_id: id });
    }
  };

  const handleChat = async () => {
    if (!user) { router.push("/(auth)/login"); return; }
    if (product?.seller_id === user.id) { Alert.alert("That's your listing!"); return; }
    // Find or create chat
    const { data: existing } = await supabase
      .from("chats")
      .select("id")
      .eq("buyer_id", user.id)
      .eq("seller_id", product!.seller_id)
      .eq("product_id", id!)
      .single();
    if (existing) {
      router.push({ pathname: "/chat/[id]", params: { id: existing.id, productId: id } });
    } else {
      const { data: chat } = await supabase
        .from("chats")
        .insert({ buyer_id: user.id, seller_id: product!.seller_id, product_id: id })
        .select()
        .single();
      if (chat) router.push({ pathname: "/chat/[id]", params: { id: chat.id, productId: id } });
    }
  };

  const handleReport = () => {
    if (!user) { router.push("/(auth)/login"); return; }
    Alert.alert("Report Listing", "Why are you reporting this?", [
      { text: "Fake or fraudulent", onPress: () => submitReport("fraud") },
      { text: "Prohibited item", onPress: () => submitReport("prohibited") },
      { text: "Spam", onPress: () => submitReport("spam") },
      { text: "Cancel", style: "cancel" },
    ]);
  };

  const submitReport = async (reason: string) => {
    await supabase.from("reports").insert({ reporter_id: user!.id, product_id: id, reason, status: "pending" });
    Alert.alert("Report submitted", "Our team will review this listing. Thank you.");
  };

  if (loading) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <View style={[styles.imgSkeleton, { backgroundColor: colors.muted }]} />
      </View>
    );
  }

  if (!product) {
    return (
      <View style={[styles.container, styles.centered, { backgroundColor: colors.background }]}>
        <Ionicons name="alert-circle-outline" size={48} color={colors.mutedForeground} />
        <Text style={[styles.notFound, { color: colors.foreground }]}>Listing not found</Text>
        <Pressable onPress={() => router.back()} style={[styles.backBtn2, { backgroundColor: colors.primary }]}>
          <Text style={styles.backBtn2Text}>Go Back</Text>
        </Pressable>
      </View>
    );
  }

  const seller = product.seller as any;

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Floating back/actions */}
      <View style={[styles.floatingHeader, { top: insets.top + (Platform.OS === "web" ? 67 : 0) + 8 }]}>
        <Pressable style={[styles.fab, { backgroundColor: "rgba(0,0,0,0.5)" }]} onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={22} color="#fff" />
        </Pressable>
        <View style={styles.fabRow}>
          <Pressable style={[styles.fab, { backgroundColor: "rgba(0,0,0,0.5)" }]} onPress={handleSave}>
            <Ionicons name={isSaved ? "heart" : "heart-outline"} size={22} color={isSaved ? "#EF4444" : "#fff"} />
          </Pressable>
          <Pressable style={[styles.fab, { backgroundColor: "rgba(0,0,0,0.5)" }]} onPress={handleReport}>
            <Ionicons name="flag-outline" size={22} color="#fff" />
          </Pressable>
        </View>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 120 }}>
        {/* Images */}
        <View>
          <FlatList
            ref={listRef}
            data={product.images?.length ? product.images : ["placeholder"]}
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            keyExtractor={(_, i) => String(i)}
            onMomentumScrollEnd={(e) => setCurrentImage(Math.round(e.nativeEvent.contentOffset.x / width))}
            renderItem={({ item }) => (
              <View style={{ width, height: 300, backgroundColor: colors.muted }}>
                {item !== "placeholder" ? (
                  <Image source={{ uri: item }} style={{ width, height: 300 }} contentFit="cover" />
                ) : (
                  <View style={styles.imgPlaceholder}>
                    <Ionicons name="image-outline" size={56} color={colors.mutedForeground} />
                  </View>
                )}
              </View>
            )}
          />
          {(product.images?.length ?? 0) > 1 && (
            <View style={styles.imgDots}>
              {product.images.map((_, i) => (
                <View key={i} style={[styles.imgDot, { backgroundColor: i === currentImage ? "#fff" : "rgba(255,255,255,0.4)" }]} />
              ))}
            </View>
          )}
          {product.status === "sold" && (
            <View style={styles.soldOverlay}>
              <Text style={styles.soldText}>SOLD</Text>
            </View>
          )}
        </View>

        <View style={styles.content}>
          {/* Price & title */}
          <View style={styles.priceRow}>
            <Text style={[styles.price, { color: colors.primary }]}>
              {formatPrice(product.price, product.currency)}
            </Text>
            {product.negotiable && (
              <View style={[styles.negoBadge, { backgroundColor: colors.accent }]}>
                <Text style={[styles.negoText, { color: colors.primary }]}>Negotiable</Text>
              </View>
            )}
          </View>
          <Text style={[styles.title, { color: colors.foreground }]}>{product.title}</Text>

          {/* Meta */}
          <View style={styles.metaRow}>
            <View style={[styles.metaChip, { backgroundColor: colors.muted }]}>
              <Ionicons name="layers-outline" size={13} color={colors.mutedForeground} />
              <Text style={[styles.metaText, { color: colors.mutedForeground }]}>{product.condition?.replace("_", " ")}</Text>
            </View>
            <View style={[styles.metaChip, { backgroundColor: colors.muted }]}>
              <Ionicons name="grid-outline" size={13} color={colors.mutedForeground} />
              <Text style={[styles.metaText, { color: colors.mutedForeground }]}>{product.category}</Text>
            </View>
            {product.delivery_available && (
              <View style={[styles.metaChip, { backgroundColor: colors.muted }]}>
                <Ionicons name="car-outline" size={13} color={colors.mutedForeground} />
                <Text style={[styles.metaText, { color: colors.mutedForeground }]}>Delivery</Text>
              </View>
            )}
          </View>

          {/* Location */}
          <View style={styles.locationRow}>
            <Ionicons name="location-outline" size={16} color={colors.mutedForeground} />
            <Text style={[styles.location, { color: colors.mutedForeground }]}>
              {[product.city, product.region, product.country].filter(Boolean).join(", ") || "Worldwide"}
            </Text>
          </View>

          {/* Stats */}
          <View style={[styles.statsRow, { backgroundColor: colors.muted }]}>
            {[
              { icon: "eye-outline", val: product.view_count ?? 0, label: "views" },
              { icon: "heart-outline", val: product.save_count ?? 0, label: "saves" },
            ].map((s) => (
              <View key={s.label} style={styles.stat}>
                <Ionicons name={s.icon as any} size={16} color={colors.mutedForeground} />
                <Text style={[styles.statVal, { color: colors.foreground }]}>{s.val}</Text>
                <Text style={[styles.statLabel, { color: colors.mutedForeground }]}>{s.label}</Text>
              </View>
            ))}
          </View>

          {/* Description */}
          <View style={[styles.section, { borderTopColor: colors.border }]}>
            <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Description</Text>
            <Text style={[styles.desc, { color: colors.mutedForeground }]}>{product.description}</Text>
          </View>

          {/* Seller */}
          {seller && (
            <Pressable
              style={[styles.sellerCard, { backgroundColor: colors.card, borderColor: colors.border }]}
              onPress={() => router.push({ pathname: "/seller/[id]", params: { id: seller.id } })}
            >
              <View style={[styles.sellerAvatar, { backgroundColor: colors.primary }]}>
                {seller.avatar_url ? (
                  <Image source={{ uri: seller.avatar_url }} style={styles.sellerAvatarImg} contentFit="cover" />
                ) : (
                  <Text style={styles.sellerAvatarLetter}>{seller.display_name?.charAt(0) ?? "S"}</Text>
                )}
              </View>
              <View style={{ flex: 1 }}>
                <View style={styles.sellerNameRow}>
                  <Text style={[styles.sellerName, { color: colors.foreground }]}>{seller.display_name}</Text>
                  {seller.is_verified && <VerifiedBadge />}
                </View>
                {seller.review_count > 0 && (
                  <RatingStars rating={seller.rating} count={seller.review_count} />
                )}
                <Text style={[styles.sellerJoined, { color: colors.mutedForeground }]}>
                  Member since {new Date(seller.created_at).getFullYear()}
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color={colors.mutedForeground} />
            </Pressable>
          )}
        </View>
      </ScrollView>

      {/* Bottom CTA */}
      {product.status !== "sold" && product.seller_id !== user?.id && (
        <View style={[styles.bottomBar, { backgroundColor: colors.card, borderTopColor: colors.border, paddingBottom: insets.bottom + (Platform.OS === "web" ? 34 : 0) + 12 }]}>
          <Pressable
            style={[styles.saveBtn, { backgroundColor: colors.secondary }]}
            onPress={handleSave}
          >
            <Ionicons name={isSaved ? "heart" : "heart-outline"} size={22} color="#fff" />
          </Pressable>
          <Pressable
            style={({ pressed }) => [styles.chatBtn, { backgroundColor: colors.primary, opacity: pressed ? 0.85 : 1 }]}
            onPress={handleChat}
          >
            <Ionicons name="chatbubble-outline" size={20} color="#fff" />
            <Text style={styles.chatBtnText}>Chat</Text>
          </Pressable>
          <Pressable
            style={({ pressed }) => [styles.buyBtn, { backgroundColor: "#0070BA", opacity: pressed ? 0.85 : 1 }]}
            onPress={() => router.push({ pathname: "/order", params: { productId: id } })}
          >
            <Ionicons name="bag-outline" size={20} color="#fff" />
            <Text style={styles.buyBtnText}>Buy Now</Text>
          </Pressable>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  centered: { flex: 1, alignItems: "center", justifyContent: "center", gap: 12 },
  notFound: { fontFamily: "Inter_700Bold", fontSize: 18 },
  backBtn2: { paddingHorizontal: 24, paddingVertical: 12, borderRadius: 12 },
  backBtn2Text: { color: "#fff", fontFamily: "Inter_600SemiBold" },
  imgSkeleton: { width: "100%", height: 300 },
  imgPlaceholder: { flex: 1, alignItems: "center", justifyContent: "center" },
  floatingHeader: {
    position: "absolute",
    left: 16,
    right: 16,
    flexDirection: "row",
    justifyContent: "space-between",
    zIndex: 10,
  },
  fab: { width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center" },
  fabRow: { flexDirection: "row", gap: 8 },
  imgDots: { position: "absolute", bottom: 12, left: 0, right: 0, flexDirection: "row", justifyContent: "center", gap: 6 },
  imgDot: { width: 6, height: 6, borderRadius: 3 },
  soldOverlay: { ...StyleSheet.absoluteFillObject, backgroundColor: "rgba(0,0,0,0.5)", alignItems: "center", justifyContent: "center" },
  soldText: { color: "#fff", fontFamily: "Inter_700Bold", fontSize: 32, letterSpacing: 4 },
  content: { padding: 16 },
  priceRow: { flexDirection: "row", alignItems: "center", gap: 10, marginBottom: 6 },
  price: { fontFamily: "Inter_700Bold", fontSize: 26 },
  negoBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20 },
  negoText: { fontFamily: "Inter_500Medium", fontSize: 12 },
  title: { fontFamily: "Inter_700Bold", fontSize: 18, lineHeight: 26, marginBottom: 12 },
  metaRow: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 10 },
  metaChip: { flexDirection: "row", alignItems: "center", gap: 4, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 20 },
  metaText: { fontFamily: "Inter_500Medium", fontSize: 12 },
  locationRow: { flexDirection: "row", alignItems: "center", gap: 6, marginBottom: 14 },
  location: { fontFamily: "Inter_400Regular", fontSize: 13 },
  statsRow: { flexDirection: "row", borderRadius: 12, padding: 12, marginBottom: 16, gap: 24 },
  stat: { flexDirection: "row", alignItems: "center", gap: 5 },
  statVal: { fontFamily: "Inter_700Bold", fontSize: 14 },
  statLabel: { fontFamily: "Inter_400Regular", fontSize: 13 },
  section: { borderTopWidth: 1, paddingTop: 16, marginBottom: 16 },
  sectionTitle: { fontFamily: "Inter_700Bold", fontSize: 16, marginBottom: 8 },
  desc: { fontFamily: "Inter_400Regular", fontSize: 14, lineHeight: 22 },
  sellerCard: { flexDirection: "row", alignItems: "center", borderRadius: 14, borderWidth: 1, padding: 14, gap: 12, marginTop: 8 },
  sellerAvatar: { width: 48, height: 48, borderRadius: 24, alignItems: "center", justifyContent: "center", overflow: "hidden" },
  sellerAvatarImg: { width: 48, height: 48 },
  sellerAvatarLetter: { color: "#fff", fontFamily: "Inter_700Bold", fontSize: 20 },
  sellerNameRow: { flexDirection: "row", alignItems: "center", gap: 6, marginBottom: 3 },
  sellerName: { fontFamily: "Inter_600SemiBold", fontSize: 15 },
  sellerJoined: { fontFamily: "Inter_400Regular", fontSize: 12, marginTop: 2 },
  bottomBar: { position: "absolute", bottom: 0, left: 0, right: 0, flexDirection: "row", gap: 8, padding: 12, paddingTop: 12, borderTopWidth: 1 },
  saveBtn: { width: 52, height: 52, borderRadius: 14, alignItems: "center", justifyContent: "center" },
  chatBtn: { flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, height: 52, borderRadius: 14 },
  chatBtnText: { color: "#fff", fontFamily: "Inter_700Bold", fontSize: 15 },
  buyBtn: { flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, height: 52, borderRadius: 14 },
  buyBtnText: { color: "#fff", fontFamily: "Inter_700Bold", fontSize: 15 },
});
