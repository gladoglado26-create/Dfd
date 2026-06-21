import { Ionicons } from "@expo/vector-icons";
import { Image } from "expo-image";
import { router, useLocalSearchParams } from "expo-router";
import React, { useEffect, useState } from "react";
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
import { Product, formatPrice, supabase } from "@/lib/supabase";
import { initiatePayPalOrder } from "@/lib/payments";

export default function OrderScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const { productId } = useLocalSearchParams<{ productId: string }>();

  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [paying, setPaying] = useState(false);

  useEffect(() => {
    if (!productId) return;
    supabase
      .from("products")
      .select("*, seller:profiles(*)")
      .eq("id", productId)
      .single()
      .then(({ data }) => {
        if (data) setProduct(data as Product);
        setLoading(false);
      });
  }, [productId]);

  const handlePay = async () => {
    if (!user || !product) return;
    if (product.seller_id === user.id) {
      Alert.alert("You cannot buy your own listing.");
      return;
    }

    setPaying(true);
    const result = await initiatePayPalOrder({
      productId: product.id,
      buyerId: user.id,
      amount: product.price,
      currency: product.currency ?? "USD",
    });
    setPaying(false);

    if (result.success) {
      Alert.alert(
        "✅ Payment Successful!",
        "Your purchase is confirmed! Contact the seller to arrange delivery or pickup.",
        [
          { text: "Message Seller", onPress: () => router.push({ pathname: "/chat/[id]" as any, params: { productId: product.id } }) },
          { text: "OK", onPress: () => router.replace("/(tabs)" as any) },
        ]
      );
    } else {
      Alert.alert("Payment Failed", result.error);
    }
  };

  if (!user) {
    return (
      <View style={[styles.container, styles.centered, { backgroundColor: colors.background }]}>
        <Pressable style={[styles.btn, { backgroundColor: colors.primary }]} onPress={() => router.push("/(auth)/login")}>
          <Text style={styles.btnText}>Sign in to purchase</Text>
        </Pressable>
      </View>
    );
  }

  if (loading) {
    return (
      <View style={[styles.container, styles.centered, { backgroundColor: colors.background }]}>
        <ActivityIndicator color={colors.primary} size="large" />
      </View>
    );
  }

  if (!product) {
    return (
      <View style={[styles.container, styles.centered, { backgroundColor: colors.background }]}>
        <Text style={{ color: colors.foreground }}>Product not found</Text>
      </View>
    );
  }

  const commission = product.price * 0.15;
  const sellerReceives = product.price - commission;

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { backgroundColor: colors.card, borderBottomColor: colors.border, paddingTop: insets.top + (Platform.OS === "web" ? 67 : 0) + 16 }]}>
        <Pressable onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={24} color={colors.foreground} />
        </Pressable>
        <Text style={[styles.headerTitle, { color: colors.foreground }]}>Complete Purchase</Text>
      </View>

      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 100 }]}>
        <View style={[styles.productCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
          {product.images?.[0] ? (
            <Image source={{ uri: product.images[0] }} style={styles.productImg} contentFit="cover" />
          ) : (
            <View style={[styles.productImgPlaceholder, { backgroundColor: colors.muted }]}>
              <Ionicons name="image-outline" size={32} color={colors.mutedForeground} />
            </View>
          )}
          <View style={{ flex: 1 }}>
            <Text style={[styles.productTitle, { color: colors.foreground }]} numberOfLines={2}>{product.title}</Text>
            <Text style={[styles.productPrice, { color: colors.primary }]}>{formatPrice(product.price, product.currency)}</Text>
            <Text style={[styles.productCondition, { color: colors.mutedForeground }]}>Condition: {product.condition?.replace("_", " ")}</Text>
          </View>
        </View>

        <View style={[styles.section, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Order Summary</Text>
          {[
            { label: "Item price", value: formatPrice(product.price, product.currency) },
            { label: "Platform fee (0%)", value: "Free for buyers" },
          ].map((row) => (
            <View key={row.label} style={styles.row}>
              <Text style={[styles.rowLabel, { color: colors.mutedForeground }]}>{row.label}</Text>
              <Text style={[styles.rowValue, { color: colors.foreground }]}>{row.value}</Text>
            </View>
          ))}
          <View style={[styles.row, styles.totalRow, { borderTopColor: colors.border }]}>
            <Text style={[styles.totalLabel, { color: colors.foreground }]}>You pay</Text>
            <Text style={[styles.totalValue, { color: colors.primary }]}>{formatPrice(product.price, product.currency)}</Text>
          </View>
        </View>

        <View style={[styles.section, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Payment Method</Text>
          <View style={[styles.paypalRow, { backgroundColor: colors.muted }]}>
            <Text style={[styles.paypalText, { color: colors.foreground }]}>🅿 PayPal Checkout</Text>
            <Text style={[styles.paypalSub, { color: colors.mutedForeground }]}>Secure, buyer-protected payment</Text>
          </View>
        </View>

        <View style={[styles.infoBox, { backgroundColor: "#3B82F615", borderColor: "#3B82F6" }]}>
          <Ionicons name="information-circle-outline" size={18} color="#3B82F6" />
          <Text style={[styles.infoText, { color: "#3B82F6" }]}>
            After payment, the item will be marked as sold and the seller will be notified. Arrange delivery/pickup directly with the seller.
          </Text>
        </View>
      </ScrollView>

      <View style={[styles.footer, { backgroundColor: colors.card, borderTopColor: colors.border, paddingBottom: insets.bottom + (Platform.OS === "web" ? 34 : 0) + 16 }]}>
        <Pressable
          style={[styles.payBtn, { backgroundColor: paying ? colors.muted : "#0070BA" }]}
          onPress={handlePay}
          disabled={paying}
        >
          {paying ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <>
              <Text style={styles.payBtnText}>Pay with PayPal</Text>
              <Text style={styles.payBtnAmount}>{formatPrice(product.price, product.currency)}</Text>
            </>
          )}
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  centered: { flex: 1, alignItems: "center", justifyContent: "center" },
  header: { flexDirection: "row", alignItems: "center", paddingHorizontal: 16, paddingBottom: 16, gap: 12, borderBottomWidth: 1 },
  headerTitle: { fontFamily: "Inter_700Bold", fontSize: 20 },
  content: { padding: 16, gap: 14 },
  productCard: { flexDirection: "row", gap: 12, borderRadius: 14, borderWidth: 1, padding: 12, alignItems: "center" },
  productImg: { width: 72, height: 72, borderRadius: 10 },
  productImgPlaceholder: { width: 72, height: 72, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  productTitle: { fontFamily: "Inter_600SemiBold", fontSize: 15, marginBottom: 4, lineHeight: 20 },
  productPrice: { fontFamily: "Inter_700Bold", fontSize: 18, marginBottom: 2 },
  productCondition: { fontFamily: "Inter_400Regular", fontSize: 12 },
  section: { borderRadius: 14, borderWidth: 1, padding: 16, gap: 10 },
  sectionTitle: { fontFamily: "Inter_700Bold", fontSize: 15, marginBottom: 4 },
  row: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  rowLabel: { fontFamily: "Inter_400Regular", fontSize: 14 },
  rowValue: { fontFamily: "Inter_500Medium", fontSize: 14 },
  totalRow: { borderTopWidth: 1, paddingTop: 10, marginTop: 4 },
  totalLabel: { fontFamily: "Inter_700Bold", fontSize: 16 },
  totalValue: { fontFamily: "Inter_700Bold", fontSize: 20 },
  paypalRow: { borderRadius: 10, padding: 14, gap: 4 },
  paypalText: { fontFamily: "Inter_600SemiBold", fontSize: 15 },
  paypalSub: { fontFamily: "Inter_400Regular", fontSize: 12 },
  infoBox: { flexDirection: "row", gap: 10, padding: 14, borderRadius: 12, borderWidth: 1 },
  infoText: { fontFamily: "Inter_400Regular", fontSize: 13, flex: 1, lineHeight: 19 },
  footer: { padding: 16, paddingTop: 12, borderTopWidth: 1 },
  payBtn: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", height: 56, borderRadius: 16, paddingHorizontal: 20 },
  payBtnText: { color: "#fff", fontFamily: "Inter_700Bold", fontSize: 16 },
  payBtnAmount: { color: "rgba(255,255,255,0.9)", fontFamily: "Inter_600SemiBold", fontSize: 15 },
  btn: { paddingHorizontal: 32, paddingVertical: 14, borderRadius: 14 },
  btnText: { color: "#fff", fontFamily: "Inter_700Bold", fontSize: 16 },
});
