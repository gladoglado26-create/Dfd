import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import React from "react";
import {
  FlatList,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useColors } from "@/hooks/useColors";
import { CATEGORIES } from "@/lib/supabase";

const COLORS = [
  "#FF6B00", "#3B82F6", "#10B981", "#8B5CF6",
  "#F59E0B", "#EF4444", "#06B6D4", "#EC4899",
  "#84CC16", "#F97316", "#6366F1", "#14B8A6",
  "#E11D48", "#7C3AED", "#059669", "#0EA5E9",
  "#D97706", "#DC2626", "#7C3AED",
];

export default function CategoriesScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View
        style={[
          styles.header,
          {
            backgroundColor: colors.card,
            borderBottomColor: colors.border,
            paddingTop: insets.top + (Platform.OS === "web" ? 67 : 0) + 16,
          },
        ]}
      >
        <Text style={[styles.headerTitle, { color: colors.foreground }]}>Categories</Text>
        <Text style={[styles.headerSub, { color: colors.mutedForeground }]}>
          {CATEGORIES.length} categories available
        </Text>
      </View>

      <FlatList
        data={CATEGORIES}
        keyExtractor={(c) => c.id}
        numColumns={2}
        contentContainerStyle={[styles.list, { paddingBottom: insets.bottom + 100 }]}
        columnWrapperStyle={styles.row}
        renderItem={({ item, index }) => {
          const accent = COLORS[index % COLORS.length];
          return (
            <Pressable
              style={({ pressed }) => [
                styles.card,
                { backgroundColor: colors.card, borderColor: colors.border, opacity: pressed ? 0.88 : 1 },
              ]}
              onPress={() => router.push({ pathname: "/search", params: { category: item.id, categoryName: item.name } })}
            >
              <View style={[styles.iconBox, { backgroundColor: `${accent}18` }]}>
                <Ionicons name={item.icon as any} size={28} color={accent} />
              </View>
              <Text style={[styles.catName, { color: colors.foreground }]}>{item.name}</Text>
              <View style={[styles.arrow, { backgroundColor: colors.muted }]}>
                <Ionicons name="chevron-forward" size={14} color={colors.mutedForeground} />
              </View>
            </Pressable>
          );
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    paddingHorizontal: 20,
    paddingBottom: 16,
    borderBottomWidth: 1,
  },
  headerTitle: { fontFamily: "Inter_700Bold", fontSize: 24, marginBottom: 4 },
  headerSub: { fontFamily: "Inter_400Regular", fontSize: 13 },
  list: { padding: 16 },
  row: { gap: 12, marginBottom: 12 },
  card: {
    flex: 1,
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
    alignItems: "flex-start",
    gap: 10,
  },
  iconBox: {
    width: 52,
    height: 52,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  catName: { fontFamily: "Inter_600SemiBold", fontSize: 14, flex: 1 },
  arrow: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    alignSelf: "flex-end",
  },
});
