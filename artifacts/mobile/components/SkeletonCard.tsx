import React, { useEffect } from "react";
import { StyleSheet, View } from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from "react-native-reanimated";

import { useColors } from "@/hooks/useColors";

function SkeletonBox({ style }: { style: any }) {
  const colors = useColors();
  const opacity = useSharedValue(0.4);

  useEffect(() => {
    opacity.value = withRepeat(
      withTiming(1, { duration: 800 }),
      -1,
      true
    );
  }, [opacity]);

  const animStyle = useAnimatedStyle(() => ({ opacity: opacity.value }));

  return (
    <Animated.View
      style={[style, { backgroundColor: colors.muted }, animStyle]}
    />
  );
}

export function SkeletonCard() {
  return (
    <View style={styles.card}>
      <SkeletonBox style={styles.image} />
      <View style={styles.info}>
        <SkeletonBox style={styles.titleLine} />
        <SkeletonBox style={styles.titleLineShort} />
        <SkeletonBox style={styles.priceLine} />
        <SkeletonBox style={styles.locationLine} />
      </View>
    </View>
  );
}

export function SkeletonRow() {
  return (
    <View style={styles.row}>
      <SkeletonBox style={styles.rowImage} />
      <View style={styles.rowInfo}>
        <SkeletonBox style={styles.rowTitle} />
        <SkeletonBox style={styles.rowSubtitle} />
        <SkeletonBox style={styles.rowPrice} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    borderRadius: 12,
    overflow: "hidden",
  },
  image: {
    aspectRatio: 1,
    borderRadius: 12,
  },
  info: { padding: 10, gap: 6 },
  titleLine: { height: 13, borderRadius: 6, width: "90%" },
  titleLineShort: { height: 13, borderRadius: 6, width: "65%" },
  priceLine: { height: 16, borderRadius: 6, width: "50%" },
  locationLine: { height: 11, borderRadius: 6, width: "70%" },
  // Row
  row: {
    flexDirection: "row",
    borderRadius: 12,
    overflow: "hidden",
    marginBottom: 10,
    alignItems: "center",
    gap: 12,
  },
  rowImage: {
    width: 90,
    height: 90,
    borderRadius: 10,
  },
  rowInfo: { flex: 1, gap: 8 },
  rowTitle: { height: 14, borderRadius: 6, width: "80%" },
  rowSubtitle: { height: 12, borderRadius: 6, width: "60%" },
  rowPrice: { height: 16, borderRadius: 6, width: "40%" },
});
