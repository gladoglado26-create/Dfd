import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import React, { useMemo, useState } from "react";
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

import { useAuth } from "@/contexts/AuthContext";
import { useCurrency } from "@/contexts/CurrencyContext";
import { useColors } from "@/hooks/useColors";
import { supabase } from "@/lib/supabase";

const ALL_CURRENCIES: Record<string, { symbol: string; name: string; flag?: string }> = {
  USD: { symbol: "$", name: "US Dollar", flag: "🇺🇸" },
  EUR: { symbol: "€", name: "Euro", flag: "🇪🇺" },
  GBP: { symbol: "£", name: "British Pound", flag: "🇬🇧" },
  KES: { symbol: "KSh", name: "Kenyan Shilling", flag: "🇰🇪" },
  UGX: { symbol: "USh", name: "Ugandan Shilling", flag: "🇺🇬" },
  NGN: { symbol: "₦", name: "Nigerian Naira", flag: "🇳🇬" },
  ZAR: { symbol: "R", name: "South African Rand", flag: "🇿🇦" },
  GHS: { symbol: "GH₵", name: "Ghanaian Cedi", flag: "🇬🇭" },
  TZS: { symbol: "TSh", name: "Tanzanian Shilling", flag: "🇹🇿" },
  EGP: { symbol: "E£", name: "Egyptian Pound", flag: "🇪🇬" },
  MAD: { symbol: "MAD", name: "Moroccan Dirham", flag: "🇲🇦" },
  AED: { symbol: "د.إ", name: "UAE Dirham", flag: "🇦🇪" },
  SAR: { symbol: "SR", name: "Saudi Riyal", flag: "🇸🇦" },
  QAR: { symbol: "QR", name: "Qatari Riyal", flag: "🇶🇦" },
  KWD: { symbol: "KD", name: "Kuwaiti Dinar", flag: "🇰🇼" },
  INR: { symbol: "₹", name: "Indian Rupee", flag: "🇮🇳" },
  PKR: { symbol: "₨", name: "Pakistani Rupee", flag: "🇵🇰" },
  BDT: { symbol: "৳", name: "Bangladeshi Taka", flag: "🇧🇩" },
  CAD: { symbol: "CA$", name: "Canadian Dollar", flag: "🇨🇦" },
  AUD: { symbol: "A$", name: "Australian Dollar", flag: "🇦🇺" },
  JPY: { symbol: "¥", name: "Japanese Yen", flag: "🇯🇵" },
  CNY: { symbol: "¥", name: "Chinese Yuan", flag: "🇨🇳" },
  KRW: { symbol: "₩", name: "South Korean Won", flag: "🇰🇷" },
  SGD: { symbol: "S$", name: "Singapore Dollar", flag: "🇸🇬" },
  MYR: { symbol: "RM", name: "Malaysian Ringgit", flag: "🇲🇾" },
  IDR: { symbol: "Rp", name: "Indonesian Rupiah", flag: "🇮🇩" },
  PHP: { symbol: "₱", name: "Philippine Peso", flag: "🇵🇭" },
  THB: { symbol: "฿", name: "Thai Baht", flag: "🇹🇭" },
  VND: { symbol: "₫", name: "Vietnamese Dong", flag: "🇻🇳" },
  BRL: { symbol: "R$", name: "Brazilian Real", flag: "🇧🇷" },
  MXN: { symbol: "MX$", name: "Mexican Peso", flag: "🇲🇽" },
  ARS: { symbol: "$", name: "Argentine Peso", flag: "🇦🇷" },
  COP: { symbol: "$", name: "Colombian Peso", flag: "🇨🇴" },
  CLP: { symbol: "$", name: "Chilean Peso", flag: "🇨🇱" },
  PEN: { symbol: "S/", name: "Peruvian Sol", flag: "🇵🇪" },
  CHF: { symbol: "Fr", name: "Swiss Franc", flag: "🇨🇭" },
  SEK: { symbol: "kr", name: "Swedish Krona", flag: "🇸🇪" },
  NOK: { symbol: "kr", name: "Norwegian Krone", flag: "🇳🇴" },
  DKK: { symbol: "kr", name: "Danish Krone", flag: "🇩🇰" },
  PLN: { symbol: "zł", name: "Polish Złoty", flag: "🇵🇱" },
  RUB: { symbol: "₽", name: "Russian Ruble", flag: "🇷🇺" },
  TRY: { symbol: "₺", name: "Turkish Lira", flag: "🇹🇷" },
  UAH: { symbol: "₴", name: "Ukrainian Hryvnia", flag: "🇺🇦" },
  ILS: { symbol: "₪", name: "Israeli Shekel", flag: "🇮🇱" },
  HUF: { symbol: "Ft", name: "Hungarian Forint", flag: "🇭🇺" },
  CZK: { symbol: "Kč", name: "Czech Koruna", flag: "🇨🇿" },
  RON: { symbol: "lei", name: "Romanian Leu", flag: "🇷🇴" },
  HKD: { symbol: "HK$", name: "Hong Kong Dollar", flag: "🇭🇰" },
  NZD: { symbol: "NZ$", name: "New Zealand Dollar", flag: "🇳🇿" },
};

export default function CurrencySettingsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { userCurrency, setUserCurrency, rates, formatInUserCurrency } = useCurrency();
  const { user } = useAuth();
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const q = query.toLowerCase();
    return Object.entries(ALL_CURRENCIES).filter(([code, info]) =>
      !q || code.toLowerCase().includes(q) || info.name.toLowerCase().includes(q)
    );
  }, [query]);

  const handleSelect = async (code: string) => {
    await setUserCurrency(code);
    if (user) {
      await supabase.from("profiles").update({ preferred_currency: code }).eq("id", user.id);
    }
    router.back();
  };

  const sampleAmount = 100;

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { backgroundColor: colors.card, borderBottomColor: colors.border, paddingTop: insets.top + (Platform.OS === "web" ? 67 : 0) + 16 }]}>
        <Pressable onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={24} color={colors.foreground} />
        </Pressable>
        <Text style={[styles.headerTitle, { color: colors.foreground }]}>Currency</Text>
      </View>

      <View style={[styles.searchWrap, { backgroundColor: colors.card, borderBottomColor: colors.border }]}>
        <Ionicons name="search-outline" size={18} color={colors.mutedForeground} />
        <TextInput
          style={[styles.searchInput, { color: colors.foreground }]}
          value={query}
          onChangeText={setQuery}
          placeholder="Search currency..."
          placeholderTextColor={colors.mutedForeground}
        />
        {query.length > 0 && (
          <Pressable onPress={() => setQuery("")}>
            <Ionicons name="close-circle" size={18} color={colors.mutedForeground} />
          </Pressable>
        )}
      </View>

      <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + 40 }}>
        {filtered.map(([code, info]) => {
          const selected = userCurrency === code;
          const rate = rates[code];
          const converted = rate ? `= ${info.symbol}${(sampleAmount * rate).toFixed(2)} per $100` : "";
          return (
            <Pressable
              key={code}
              style={({ pressed }) => [
                styles.row,
                {
                  backgroundColor: selected ? colors.primary + "12" : pressed ? colors.muted : colors.background,
                  borderBottomColor: colors.border,
                },
              ]}
              onPress={() => handleSelect(code)}
            >
              <Text style={styles.flag}>{info.flag ?? "🌍"}</Text>
              <View style={{ flex: 1 }}>
                <Text style={[styles.currencyName, { color: colors.foreground }]}>{info.name}</Text>
                <Text style={[styles.currencyRate, { color: colors.mutedForeground }]}>{converted}</Text>
              </View>
              <View style={styles.codeWrap}>
                <Text style={[styles.symbol, { color: selected ? colors.primary : colors.mutedForeground }]}>{info.symbol}</Text>
                <Text style={[styles.code, { color: selected ? colors.primary : colors.mutedForeground }]}>{code}</Text>
              </View>
              {selected && <Ionicons name="checkmark-circle" size={22} color={colors.primary} />}
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { flexDirection: "row", alignItems: "center", paddingHorizontal: 16, paddingBottom: 16, gap: 12, borderBottomWidth: 1 },
  headerTitle: { flex: 1, fontFamily: "Inter_700Bold", fontSize: 20 },
  searchWrap: { flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: 16, paddingVertical: 10, borderBottomWidth: 1 },
  searchInput: { flex: 1, fontFamily: "Inter_400Regular", fontSize: 15, height: 36 },
  row: { flexDirection: "row", alignItems: "center", paddingHorizontal: 16, paddingVertical: 14, gap: 12, borderBottomWidth: 1 },
  flag: { fontSize: 24, width: 32, textAlign: "center" },
  currencyName: { fontFamily: "Inter_500Medium", fontSize: 15 },
  currencyRate: { fontFamily: "Inter_400Regular", fontSize: 12, marginTop: 1 },
  codeWrap: { alignItems: "flex-end", gap: 1 },
  symbol: { fontFamily: "Inter_700Bold", fontSize: 15 },
  code: { fontFamily: "Inter_400Regular", fontSize: 12 },
});
