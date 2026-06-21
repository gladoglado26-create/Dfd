import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import React, { useState } from "react";
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useColors } from "@/hooks/useColors";
import { CATEGORIES } from "@/lib/supabase";

const CONDITIONS = ["new", "like_new", "good", "fair", "poor"];
const CONDITION_LABELS: Record<string, string> = { new: "New", like_new: "Like New", good: "Good", fair: "Fair", poor: "Poor" };
const DISTANCES = [5, 10, 25, 50, 100];

export default function FiltersScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();

  const [category, setCategory] = useState("");
  const [condition, setCondition] = useState("");
  const [minPrice, setMinPrice] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [distance, setDistance] = useState<number | null>(null);
  const [country, setCountry] = useState("");
  const [city, setCity] = useState("");

  const handleApply = () => {
    router.push({
      pathname: "/search",
      params: {
        category,
        condition,
        minPrice,
        maxPrice,
        distance: distance ? String(distance) : "",
        country,
        city,
      },
    });
  };

  const handleReset = () => {
    setCategory(""); setCondition(""); setMinPrice(""); setMaxPrice(""); setDistance(null); setCountry(""); setCity("");
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { backgroundColor: colors.card, borderBottomColor: colors.border, paddingTop: insets.top + (Platform.OS === "web" ? 67 : 0) + 16 }]}>
        <Pressable onPress={() => router.back()}>
          <Ionicons name="close" size={24} color={colors.foreground} />
        </Pressable>
        <Text style={[styles.headerTitle, { color: colors.foreground }]}>Filters</Text>
        <Pressable onPress={handleReset}>
          <Text style={[styles.resetText, { color: colors.primary }]}>Reset</Text>
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 100 }]}>
        {/* Category */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Category</Text>
          <View style={styles.chips}>
            {CATEGORIES.map((c) => (
              <Pressable key={c.id} style={[styles.chip, { backgroundColor: category === c.id ? colors.primary : colors.muted }]} onPress={() => setCategory(category === c.id ? "" : c.id)}>
                <Text style={[styles.chipText, { color: category === c.id ? "#fff" : colors.mutedForeground }]}>{c.name}</Text>
              </Pressable>
            ))}
          </View>
        </View>

        {/* Condition */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Condition</Text>
          <View style={styles.chips}>
            {CONDITIONS.map((c) => (
              <Pressable key={c} style={[styles.chip, { backgroundColor: condition === c ? colors.primary : colors.muted }]} onPress={() => setCondition(condition === c ? "" : c)}>
                <Text style={[styles.chipText, { color: condition === c ? "#fff" : colors.mutedForeground }]}>{CONDITION_LABELS[c]}</Text>
              </Pressable>
            ))}
          </View>
        </View>

        {/* Price */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Price Range</Text>
          <View style={styles.priceRow}>
            <TextInput
              style={[styles.priceInput, { backgroundColor: colors.input, borderColor: colors.border, color: colors.foreground, flex: 1 }]}
              value={minPrice}
              onChangeText={setMinPrice}
              placeholder="Min"
              placeholderTextColor={colors.mutedForeground}
              keyboardType="decimal-pad"
            />
            <Text style={[styles.priceDash, { color: colors.mutedForeground }]}>—</Text>
            <TextInput
              style={[styles.priceInput, { backgroundColor: colors.input, borderColor: colors.border, color: colors.foreground, flex: 1 }]}
              value={maxPrice}
              onChangeText={setMaxPrice}
              placeholder="Max"
              placeholderTextColor={colors.mutedForeground}
              keyboardType="decimal-pad"
            />
          </View>
        </View>

        {/* Distance */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Distance</Text>
          <View style={styles.chips}>
            {DISTANCES.map((d) => (
              <Pressable key={d} style={[styles.chip, { backgroundColor: distance === d ? colors.primary : colors.muted }]} onPress={() => setDistance(distance === d ? null : d)}>
                <Text style={[styles.chipText, { color: distance === d ? "#fff" : colors.mutedForeground }]}>{d}km</Text>
              </Pressable>
            ))}
          </View>
        </View>

        {/* Location */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Location</Text>
          {[
            { key: "country", label: "Country", value: country, setter: setCountry },
            { key: "city", label: "City", value: city, setter: setCity },
          ].map((f) => (
            <View key={f.key} style={styles.field}>
              <Text style={[styles.fieldLabel, { color: colors.mutedForeground }]}>{f.label}</Text>
              <TextInput
                style={[styles.fieldInput, { backgroundColor: colors.input, borderColor: colors.border, color: colors.foreground }]}
                value={f.value}
                onChangeText={f.setter}
                placeholder={f.label}
                placeholderTextColor={colors.mutedForeground}
              />
            </View>
          ))}
        </View>
      </ScrollView>

      <View style={[styles.footer, { backgroundColor: colors.card, borderTopColor: colors.border, paddingBottom: insets.bottom + (Platform.OS === "web" ? 34 : 0) + 16 }]}>
        <Pressable
          style={[styles.applyBtn, { backgroundColor: colors.primary }]}
          onPress={handleApply}
        >
          <Text style={styles.applyText}>Apply Filters</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { flexDirection: "row", alignItems: "center", paddingHorizontal: 16, paddingBottom: 16, gap: 12, borderBottomWidth: 1 },
  headerTitle: { flex: 1, fontFamily: "Inter_700Bold", fontSize: 20, textAlign: "center" },
  resetText: { fontFamily: "Inter_500Medium", fontSize: 14 },
  content: { padding: 20, gap: 24 },
  section: { gap: 12 },
  sectionTitle: { fontFamily: "Inter_700Bold", fontSize: 16 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20 },
  chipText: { fontFamily: "Inter_500Medium", fontSize: 13 },
  priceRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  priceInput: { height: 48, borderRadius: 10, borderWidth: 1, paddingHorizontal: 14, fontFamily: "Inter_400Regular", fontSize: 15 },
  priceDash: { fontFamily: "Inter_400Regular", fontSize: 18 },
  field: { gap: 6 },
  fieldLabel: { fontFamily: "Inter_500Medium", fontSize: 13 },
  fieldInput: { height: 48, borderRadius: 10, borderWidth: 1, paddingHorizontal: 14, fontFamily: "Inter_400Regular", fontSize: 15 },
  footer: { padding: 16, paddingTop: 12, borderTopWidth: 1 },
  applyBtn: { height: 56, borderRadius: 16, alignItems: "center", justifyContent: "center" },
  applyText: { color: "#fff", fontFamily: "Inter_700Bold", fontSize: 17 },
});
