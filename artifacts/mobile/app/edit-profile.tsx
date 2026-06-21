import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { Image } from "expo-image";
import * as ImagePicker from "expo-image-picker";
import { router } from "expo-router";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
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
import { useColors } from "@/hooks/useColors";
import { supabase } from "@/lib/supabase";

export default function EditProfileScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { user, profile, refreshProfile } = useAuth();

  const [displayName, setDisplayName] = useState(profile?.display_name ?? "");
  const [username, setUsername] = useState(profile?.username ?? "");
  const [bio, setBio] = useState(profile?.bio ?? "");
  const [phone, setPhone] = useState(profile?.phone ?? "");
  const [country, setCountry] = useState(profile?.country ?? "");
  const [region, setRegion] = useState(profile?.region ?? "");
  const [city, setCity] = useState(profile?.city ?? "");
  const [avatarUri, setAvatarUri] = useState<string | null>(profile?.avatar_url ?? null);
  const [loading, setLoading] = useState(false);

  const pickAvatar = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ["images"], allowsEditing: true, aspect: [1, 1], quality: 0.6 });
    if (!result.canceled) setAvatarUri(result.assets[0].uri);
  };

  const handleSave = async () => {
    if (!user) return;
    if (!displayName.trim()) { Alert.alert("Name required", "Please enter your display name"); return; }
    setLoading(true);
    try {
      let avatarUrl = profile?.avatar_url ?? null;
      if (avatarUri && avatarUri !== profile?.avatar_url) {
        const ext = avatarUri.split(".").pop() ?? "jpg";
        const filename = `avatars/${user.id}.${ext}`;
        const formData = new FormData();
        formData.append("file", { uri: avatarUri, name: filename, type: `image/${ext}` } as any);
        const { data } = await supabase.storage.from("avatars").upload(filename, formData as any, { upsert: true, contentType: "multipart/form-data" });
        if (data) {
          const { data: urlData } = supabase.storage.from("avatars").getPublicUrl(filename);
          avatarUrl = urlData.publicUrl;
        }
      }

      await supabase.from("profiles").update({
        display_name: displayName.trim(),
        username: username.trim() || null,
        bio: bio.trim() || null,
        phone: phone.trim() || null,
        country: country.trim() || null,
        region: region.trim() || null,
        city: city.trim() || null,
        avatar_url: avatarUrl,
      }).eq("id", user.id);

      await refreshProfile();
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      Alert.alert("Saved!", "Your profile has been updated.", [{ text: "OK", onPress: () => router.back() }]);
    } catch (e: any) {
      Alert.alert("Error", e.message);
    } finally {
      setLoading(false);
    }
  };

  const FIELDS = [
    { key: "displayName", label: "Display Name *", value: displayName, setter: setDisplayName, placeholder: "Your name" },
    { key: "username", label: "Username", value: username, setter: setUsername, placeholder: "@username" },
    { key: "bio", label: "Bio", value: bio, setter: setBio, placeholder: "Tell buyers about yourself...", multiline: true },
    { key: "phone", label: "Phone", value: phone, setter: setPhone, placeholder: "+1 234 567 890", keyboard: "phone-pad" as const },
    { key: "country", label: "Country", value: country, setter: setCountry, placeholder: "e.g. Kenya" },
    { key: "region", label: "Region/State", value: region, setter: setRegion, placeholder: "e.g. Nairobi" },
    { key: "city", label: "City", value: city, setter: setCity, placeholder: "e.g. Westlands" },
  ];

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { backgroundColor: colors.card, borderBottomColor: colors.border, paddingTop: insets.top + (Platform.OS === "web" ? 67 : 0) + 16 }]}>
        <Pressable onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={24} color={colors.foreground} />
        </Pressable>
        <Text style={[styles.headerTitle, { color: colors.foreground }]}>Edit Profile</Text>
        <Pressable
          style={[styles.saveBtn, { backgroundColor: colors.primary }]}
          onPress={handleSave}
          disabled={loading}
        >
          {loading ? <ActivityIndicator size="small" color="#fff" /> : <Text style={styles.saveBtnText}>Save</Text>}
        </Pressable>
      </View>

      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={[styles.form, { paddingBottom: insets.bottom + 100 }]} keyboardShouldPersistTaps="handled">
          {/* Avatar */}
          <View style={styles.avatarSection}>
            <Pressable onPress={pickAvatar} style={styles.avatarWrap}>
              {avatarUri ? (
                <Image source={{ uri: avatarUri }} style={styles.avatar} contentFit="cover" />
              ) : (
                <View style={[styles.avatarPlaceholder, { backgroundColor: colors.primary }]}>
                  <Text style={styles.avatarLetter}>{displayName.charAt(0).toUpperCase() || "?"}</Text>
                </View>
              )}
              <View style={[styles.avatarOverlay, { backgroundColor: "rgba(0,0,0,0.4)" }]}>
                <Ionicons name="camera-outline" size={22} color="#fff" />
              </View>
            </Pressable>
            <Text style={[styles.avatarHint, { color: colors.mutedForeground }]}>Tap to change photo</Text>
          </View>

          {FIELDS.map((f) => (
            <View key={f.key} style={styles.field}>
              <Text style={[styles.label, { color: colors.foreground }]}>{f.label}</Text>
              <TextInput
                style={[
                  f.multiline ? styles.textarea : styles.input,
                  { backgroundColor: colors.input, borderColor: colors.border, color: colors.foreground },
                ]}
                value={f.value}
                onChangeText={f.setter}
                placeholder={f.placeholder}
                placeholderTextColor={colors.mutedForeground}
                keyboardType={(f as any).keyboard ?? "default"}
                multiline={f.multiline}
                numberOfLines={f.multiline ? 4 : 1}
                textAlignVertical={f.multiline ? "top" : "center"}
                autoCapitalize={f.key === "username" ? "none" : "words"}
              />
            </View>
          ))}
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { flexDirection: "row", alignItems: "center", paddingHorizontal: 16, paddingBottom: 16, gap: 12, borderBottomWidth: 1 },
  headerTitle: { flex: 1, fontFamily: "Inter_700Bold", fontSize: 20 },
  saveBtn: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20 },
  saveBtnText: { color: "#fff", fontFamily: "Inter_600SemiBold", fontSize: 14 },
  form: { padding: 20, gap: 16 },
  avatarSection: { alignItems: "center", gap: 8, paddingVertical: 8 },
  avatarWrap: { position: "relative" },
  avatar: { width: 90, height: 90, borderRadius: 45 },
  avatarPlaceholder: { width: 90, height: 90, borderRadius: 45, alignItems: "center", justifyContent: "center" },
  avatarLetter: { color: "#fff", fontFamily: "Inter_700Bold", fontSize: 36 },
  avatarOverlay: { ...StyleSheet.absoluteFillObject, borderRadius: 45, alignItems: "center", justifyContent: "center" },
  avatarHint: { fontFamily: "Inter_400Regular", fontSize: 13 },
  field: { gap: 6 },
  label: { fontFamily: "Inter_500Medium", fontSize: 14 },
  input: { height: 48, borderRadius: 10, borderWidth: 1, paddingHorizontal: 14, fontFamily: "Inter_400Regular", fontSize: 15 },
  textarea: { minHeight: 90, borderRadius: 10, borderWidth: 1, paddingHorizontal: 14, paddingVertical: 12, fontFamily: "Inter_400Regular", fontSize: 15 },
});
