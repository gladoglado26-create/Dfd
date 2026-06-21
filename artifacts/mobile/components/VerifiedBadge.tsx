import { Ionicons } from "@expo/vector-icons";
import React from "react";
import { StyleSheet, Text, View } from "react-native";

import { useColors } from "@/hooks/useColors";

type Props = {
  size?: "sm" | "md";
  showLabel?: boolean;
};

export function VerifiedBadge({ size = "sm", showLabel }: Props) {
  const colors = useColors();
  const iconSize = size === "md" ? 18 : 14;

  return (
    <View style={styles.container}>
      <Ionicons name="checkmark-circle" size={iconSize} color={colors.verified} />
      {showLabel && (
        <Text style={[styles.label, { color: colors.verified }]}>Verified</Text>
      )}
    </View>
  );
}

export function RatingStars({ rating, count, size = "sm" }: { rating: number; count?: number; size?: "sm" | "md" }) {
  const colors = useColors();
  const iconSize = size === "md" ? 16 : 12;

  return (
    <View style={styles.ratingRow}>
      <Ionicons name="star" size={iconSize} color={colors.star} />
      <Text style={[styles.ratingText, { color: colors.foreground, fontSize: size === "md" ? 14 : 12 }]}>
        {rating.toFixed(1)}
        {count != null && (
          <Text style={{ color: colors.mutedForeground }}> ({count})</Text>
        )}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
  },
  label: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 12,
  },
  ratingRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
  },
  ratingText: {
    fontFamily: "Inter_500Medium",
  },
});
