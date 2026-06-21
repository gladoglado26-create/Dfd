import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import React from "react";
import {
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
import { useLanguage } from "@/contexts/LanguageContext";
import { useColors } from "@/hooks/useColors";
import { supabase } from "@/lib/supabase";

export default function LanguageSettingsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { language, setLanguage, languages, isRTL } = useLanguage();
  const { user } = useAuth();

  const handleSelect = async (code: string) => {
    await setLanguage(code);
    if (user) {
      await supabase.from("profiles").update({ language_preference: code }).eq("id", user.id);
    }
    const lang = languages.find((l) => l.code === code);
    if (lang?.rtl) {
      Alert.alert(
        "RTL Language Selected",
        `${lang.nativeName} uses right-to-left text. The app layout will adjust accordingly. Restart the app for full effect.`,
        [{ text: "OK", onPress: () => router.back() }]
      );
    } else {
      router.back();
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { backgroundColor: colors.card, borderBottomColor: colors.border, paddingTop: insets.top + (Platform.OS === "web" ? 67 : 0) + 16 }]}>
        <Pressable onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={24} color={colors.foreground} />
        </Pressable>
        <Text style={[styles.headerTitle, { color: colors.foreground }]}>Language</Text>
      </View>

      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: insets.bottom + 40 }}>
        <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>Select your preferred language</Text>

        <View style={[styles.grid, { borderColor: colors.border }]}>
          {languages.map((lang, i) => {
            const selected = language === lang.code;
            return (
              <Pressable
                key={lang.code}
                style={({ pressed }) => [
                  styles.langTile,
                  {
                    backgroundColor: selected ? colors.primary + "18" : pressed ? colors.muted : colors.card,
                    borderColor: selected ? colors.primary : colors.border,
                    borderWidth: selected ? 2 : 1,
                  },
                ]}
                onPress={() => handleSelect(lang.code)}
              >
                <Text style={styles.flag}>{lang.flag}</Text>
                <Text style={[styles.nativeName, { color: colors.foreground }]} numberOfLines={1}>{lang.nativeName}</Text>
                <Text style={[styles.langName, { color: colors.mutedForeground }]} numberOfLines={1}>{lang.name}</Text>
                {selected && (
                  <View style={[styles.checkBadge, { backgroundColor: colors.primary }]}>
                    <Ionicons name="checkmark" size={10} color="#fff" />
                  </View>
                )}
              </Pressable>
            );
          })}
        </View>

        <View style={[styles.note, { backgroundColor: colors.muted, borderRadius: 12 }]}>
          <Ionicons name="information-circle-outline" size={16} color={colors.mutedForeground} />
          <Text style={[styles.noteText, { color: colors.mutedForeground }]}>
            Product listings and chat messages are shown in their original language. Use the translate button in chat to translate messages.
          </Text>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { flexDirection: "row", alignItems: "center", paddingHorizontal: 16, paddingBottom: 16, gap: 12, borderBottomWidth: 1 },
  headerTitle: { flex: 1, fontFamily: "Inter_700Bold", fontSize: 20 },
  sectionLabel: { fontFamily: "Inter_500Medium", fontSize: 13, marginBottom: 14, marginLeft: 2 },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  langTile: {
    width: "30.5%",
    borderRadius: 14,
    padding: 12,
    alignItems: "center",
    gap: 4,
    position: "relative",
  },
  flag: { fontSize: 28 },
  nativeName: { fontFamily: "Inter_600SemiBold", fontSize: 13, textAlign: "center" },
  langName: { fontFamily: "Inter_400Regular", fontSize: 11, textAlign: "center" },
  checkBadge: { position: "absolute", top: 6, right: 6, width: 16, height: 16, borderRadius: 8, alignItems: "center", justifyContent: "center" },
  note: { flexDirection: "row", alignItems: "flex-start", gap: 8, padding: 14, marginTop: 20 },
  noteText: { fontFamily: "Inter_400Regular", fontSize: 13, lineHeight: 19, flex: 1 },
});
