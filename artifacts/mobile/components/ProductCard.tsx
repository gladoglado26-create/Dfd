import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { Image } from "expo-image";
import { router } from "expo-router";
import React from "react";
import {
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";

import { useColors } from "@/hooks/useColors";
import { formatPrice, Product } from "@/lib/supabase";

type Props = {
  product: Product;
  onSave?: (id: string) => void;
  isSaved?: boolean;
  horizontal?: boolean;
};

export function ProductCard({ product, onSave, isSaved, horizontal }: Props) {
  const colors = useColors();

  const handlePress = () => {
    router.push(`/product/${product.id}`);
  };

  const handleSave = (e: any) => {
    e.stopPropagation?.();
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    onSave?.(product.id);
  };

  const mainImage = product.images?.[0];

  if (horizontal) {
    return (
      <Pressable
        onPress={handlePress}
        style={({ pressed }) => [
          styles.hCard,
          {
            backgroundColor: colors.card,
            opacity: pressed ? 0.92 : 1,
            borderColor: colors.border,
          },
        ]}
      >
        <View
          style={[
            styles.hImageWrap,
            { backgroundColor: colors.muted },
          ]}
        >
          {mainImage ? (
            <Image
              source={{ uri: mainImage }}
              style={styles.hImage}
              contentFit="cover"
            />
          ) : (
            <Ionicons name="image-outline" size={32} color={colors.mutedForeground} />
          )}
          {product.is_boosted && (
            <View style={[styles.boostBadge, { backgroundColor: colors.primary }]}>
              <Text style={styles.boostText}>Boosted</Text>
            </View>
          )}
        </View>
        <View style={styles.hInfo}>
          <Text
            style={[styles.hTitle, { color: colors.foreground }]}
            numberOfLines={2}
          >
            {product.title}
          </Text>
          <Text style={[styles.price, { color: colors.primary }]}>
            {formatPrice(product.price, product.currency)}
            {product.negotiable && (
              <Text style={[styles.negotiable, { color: colors.mutedForeground }]}>
                {" "}· Negotiable
              </Text>
            )}
          </Text>
          <Text style={[styles.location, { color: colors.mutedForeground }]} numberOfLines={1}>
            <Ionicons name="location-outline" size={11} color={colors.mutedForeground} />
            {" "}{[product.city, product.region, product.country].filter(Boolean).join(", ") || "Worldwide"}
          </Text>
        </View>
        <Pressable onPress={handleSave} style={styles.saveBtn}>
          <Ionicons
            name={isSaved ? "heart" : "heart-outline"}
            size={20}
            color={isSaved ? "#EF4444" : colors.mutedForeground}
          />
        </Pressable>
      </Pressable>
    );
  }

  return (
    <Pressable
      onPress={handlePress}
      style={({ pressed }) => [
        styles.card,
        {
          backgroundColor: colors.card,
          opacity: pressed ? 0.92 : 1,
          borderColor: colors.border,
        },
      ]}
    >
      <View style={[styles.imageWrap, { backgroundColor: colors.muted }]}>
        {mainImage ? (
          <Image
            source={{ uri: mainImage }}
            style={styles.image}
            contentFit="cover"
          />
        ) : (
          <View style={styles.imagePlaceholder}>
            <Ionicons name="image-outline" size={36} color={colors.mutedForeground} />
          </View>
        )}
        {product.status === "sold" && (
          <View style={styles.soldOverlay}>
            <Text style={styles.soldText}>SOLD</Text>
          </View>
        )}
        {product.is_boosted && (
          <View style={[styles.boostBadge, { backgroundColor: colors.primary }]}>
            <Text style={styles.boostText}>Boosted</Text>
          </View>
        )}
        <Pressable onPress={handleSave} style={styles.heartBtn}>
          <Ionicons
            name={isSaved ? "heart" : "heart-outline"}
            size={22}
            color={isSaved ? "#EF4444" : "#FFFFFF"}
          />
        </Pressable>
      </View>
      <View style={styles.info}>
        <Text
          style={[styles.title, { color: colors.foreground }]}
          numberOfLines={2}
        >
          {product.title}
        </Text>
        <Text style={[styles.price, { color: colors.primary }]}>
          {formatPrice(product.price, product.currency)}
          {product.negotiable && (
            <Text style={[styles.negotiable, { color: colors.mutedForeground }]}>
              {" "}· Nego
            </Text>
          )}
        </Text>
        <Text style={[styles.location, { color: colors.mutedForeground }]} numberOfLines={1}>
          <Ionicons name="location-outline" size={11} color={colors.mutedForeground} />
          {" "}{[product.city, product.country].filter(Boolean).join(", ") || "Worldwide"}
        </Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 12,
    overflow: "hidden",
    borderWidth: 1,
    flex: 1,
  },
  imageWrap: {
    aspectRatio: 1,
    position: "relative",
  },
  image: { width: "100%", height: "100%" },
  imagePlaceholder: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  soldOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0,0,0,0.5)",
    alignItems: "center",
    justifyContent: "center",
  },
  soldText: {
    color: "#FFFFFF",
    fontFamily: "Inter_700Bold",
    fontSize: 18,
    letterSpacing: 2,
  },
  boostBadge: {
    position: "absolute",
    top: 8,
    left: 8,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  boostText: {
    color: "#FFFFFF",
    fontSize: 10,
    fontFamily: "Inter_600SemiBold",
  },
  heartBtn: {
    position: "absolute",
    top: 8,
    right: 8,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: "rgba(0,0,0,0.35)",
    alignItems: "center",
    justifyContent: "center",
  },
  info: { padding: 10 },
  title: {
    fontFamily: "Inter_500Medium",
    fontSize: 13,
    lineHeight: 18,
    marginBottom: 4,
  },
  price: {
    fontFamily: "Inter_700Bold",
    fontSize: 15,
    marginBottom: 4,
  },
  negotiable: {
    fontFamily: "Inter_400Regular",
    fontSize: 12,
  },
  location: {
    fontFamily: "Inter_400Regular",
    fontSize: 11,
  },
  // Horizontal
  hCard: {
    flexDirection: "row",
    borderRadius: 12,
    overflow: "hidden",
    borderWidth: 1,
    marginBottom: 10,
    alignItems: "center",
  },
  hImageWrap: {
    width: 90,
    height: 90,
    alignItems: "center",
    justifyContent: "center",
    position: "relative",
  },
  hImage: { width: 90, height: 90 },
  hInfo: { flex: 1, paddingHorizontal: 12, paddingVertical: 8 },
  hTitle: {
    fontFamily: "Inter_500Medium",
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 4,
  },
  saveBtn: { paddingHorizontal: 12 },
});
