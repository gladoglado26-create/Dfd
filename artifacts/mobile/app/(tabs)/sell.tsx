import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import * as ImagePicker from "expo-image-picker";
import { Image } from "expo-image";
import { router } from "expo-router";
import React, { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useAuth } from "@/contexts/AuthContext";
import { useColors } from "@/hooks/useColors";
import { CATEGORIES, CURRENCIES, supabase } from "@/lib/supabase";

const CONDITIONS = ["new", "like_new", "good", "fair", "poor"];
const CONDITION_LABELS: Record<string, string> = {
  new: "New",
  like_new: "Like New",
  good: "Good",
  fair: "Fair",
  poor: "Poor",
};

export default function SellScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { user, profile } = useAuth();

  const [images, setImages] = useState<string[]>([]);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [price, setPrice] = useState("");
  const [currency, setCurrency] = useState("USD");
  const [negotiable, setNegotiable] = useState(false);
  const [category, setCategory] = useState("");
  const [condition, setCondition] = useState("good");
  const [city, setCity] = useState(profile?.city ?? "");
  const [country, setCountry] = useState(profile?.country ?? "");
  const [deliveryAvailable, setDeliveryAvailable] = useState(false);
  const [pickupAvailable, setPickupAvailable] = useState(true);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  if (!user) {
    return (
      <View style={[styles.container, styles.centered, { backgroundColor: colors.background }]}>
        <Ionicons name="lock-closed-outline" size={48} color={colors.mutedForeground} />
        <Text style={[styles.lockedTitle, { color: colors.foreground }]}>Sign in to sell</Text>
        <Text style={[styles.lockedSub, { color: colors.mutedForeground }]}>Create an account to list your items</Text>
        <Pressable style={[styles.authBtn, { backgroundColor: colors.primary }]} onPress={() => router.push("/(auth)/login")}>
          <Text style={styles.authBtnText}>Sign In</Text>
        </Pressable>
      </View>
    );
  }

  const pickImage = async () => {
    if (images.length >= 10) {
      Alert.alert("Limit reached", "You can upload up to 10 images");
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsMultipleSelection: true,
      quality: 0.7,
    });
    if (!result.canceled) {
      const newImages = result.assets.map((a) => a.uri).slice(0, 10 - images.length);
      setImages((prev) => [...prev, ...newImages]);
    }
  };

  const validate = () => {
    const e: Record<string, string> = {};
    if (!title.trim()) e.title = "Title is required";
    if (!description.trim()) e.description = "Description is required";
    if (!price || isNaN(Number(price)) || Number(price) <= 0) e.price = "Enter a valid price";
    if (!category) e.category = "Select a category";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async () => {
    if (!validate()) return;
    setLoading(true);
    try {
      const uploadedImages: string[] = [];

      for (const uri of images) {
        const ext = uri.split(".").pop() ?? "jpg";
        const filename = `${user.id}/${Date.now()}.${ext}`;
        const formData = new FormData();
        formData.append("file", { uri, name: filename, type: `image/${ext}` } as any);
        const { data, error } = await supabase.storage
          .from("product-images")
          .upload(filename, formData as any, { contentType: "multipart/form-data", upsert: false });
        if (data) {
          const { data: urlData } = supabase.storage.from("product-images").getPublicUrl(filename);
          uploadedImages.push(urlData.publicUrl);
        }
      }

      const { error } = await supabase.from("products").insert({
        seller_id: user.id,
        title: title.trim(),
        description: description.trim(),
        price: Number(price),
        currency,
        negotiable,
        category,
        condition,
        images: uploadedImages,
        city: city.trim() || null,
        country: country.trim() || null,
        delivery_available: deliveryAvailable,
        pickup_available: pickupAvailable,
        status: "active",
        view_count: 0,
        save_count: 0,
        is_boosted: false,
        tags: [],
      });

      if (error) throw error;
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      Alert.alert("Listed!", "Your item is now live on Sellora", [
        { text: "View Dashboard", onPress: () => router.push("/dashboard") },
        { text: "OK" },
      ]);
      setTitle(""); setDescription(""); setPrice(""); setImages([]); setCategory("");
    } catch (err: any) {
      Alert.alert("Error", err.message ?? "Failed to list item");
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { backgroundColor: colors.card, borderBottomColor: colors.border, paddingTop: insets.top + (Platform.OS === "web" ? 67 : 0) + 16 }]}>
        <Text style={[styles.headerTitle, { color: colors.foreground }]}>New Listing</Text>
      </View>

      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={[styles.form, { paddingBottom: insets.bottom + 100 }]} keyboardShouldPersistTaps="handled">
          {/* Images */}
          <View style={styles.section}>
            <Text style={[styles.sectionLabel, { color: colors.foreground }]}>Photos ({images.length}/10)</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10 }}>
              <Pressable style={[styles.addPhoto, { backgroundColor: colors.muted, borderColor: colors.border }]} onPress={pickImage}>
                <Ionicons name="camera-outline" size={28} color={colors.mutedForeground} />
                <Text style={[styles.addPhotoText, { color: colors.mutedForeground }]}>Add</Text>
              </Pressable>
              {images.map((uri, i) => (
                <View key={i} style={styles.photoWrap}>
                  <Image source={{ uri }} style={styles.photo} contentFit="cover" />
                  <Pressable style={styles.removePhoto} onPress={() => setImages((p) => p.filter((_, idx) => idx !== i))}>
                    <Ionicons name="close-circle" size={22} color="#EF4444" />
                  </Pressable>
                  {i === 0 && (
                    <View style={[styles.mainBadge, { backgroundColor: colors.primary }]}>
                      <Text style={styles.mainBadgeText}>Main</Text>
                    </View>
                  )}
                </View>
              ))}
            </ScrollView>
          </View>

          {/* Title */}
          <View style={styles.field}>
            <Text style={[styles.label, { color: colors.foreground }]}>Title *</Text>
            <TextInput
              style={[styles.input, { backgroundColor: colors.input, borderColor: errors.title ? colors.destructive : colors.border, color: colors.foreground }]}
              value={title}
              onChangeText={(t) => { setTitle(t); setErrors((e) => ({ ...e, title: "" })); }}
              placeholder="What are you selling?"
              placeholderTextColor={colors.mutedForeground}
            />
            {errors.title ? <Text style={[styles.error, { color: colors.destructive }]}>{errors.title}</Text> : null}
          </View>

          {/* Description */}
          <View style={styles.field}>
            <Text style={[styles.label, { color: colors.foreground }]}>Description *</Text>
            <TextInput
              style={[styles.textarea, { backgroundColor: colors.input, borderColor: errors.description ? colors.destructive : colors.border, color: colors.foreground }]}
              value={description}
              onChangeText={(t) => { setDescription(t); setErrors((e) => ({ ...e, description: "" })); }}
              placeholder="Describe your item in detail..."
              placeholderTextColor={colors.mutedForeground}
              multiline
              numberOfLines={4}
              textAlignVertical="top"
            />
          </View>

          {/* Price */}
          <View style={styles.row2}>
            <View style={[styles.field, { flex: 1 }]}>
              <Text style={[styles.label, { color: colors.foreground }]}>Price *</Text>
              <TextInput
                style={[styles.input, { backgroundColor: colors.input, borderColor: errors.price ? colors.destructive : colors.border, color: colors.foreground }]}
                value={price}
                onChangeText={(t) => { setPrice(t); setErrors((e) => ({ ...e, price: "" })); }}
                placeholder="0.00"
                placeholderTextColor={colors.mutedForeground}
                keyboardType="decimal-pad"
              />
            </View>
            <View style={[styles.field, { width: 100 }]}>
              <Text style={[styles.label, { color: colors.foreground }]}>Currency</Text>
              <Pressable
                style={[styles.input, { backgroundColor: colors.input, borderColor: colors.border, justifyContent: "center" }]}
                onPress={() => {
                  Alert.alert("Currency", "Select currency", Object.keys(CURRENCIES).slice(0, 12).map((c) => ({
                    text: c, onPress: () => setCurrency(c)
                  })));
                }}
              >
                <Text style={{ color: colors.foreground, fontFamily: "Inter_500Medium" }}>{currency}</Text>
              </Pressable>
            </View>
          </View>

          {/* Negotiable */}
          <View style={[styles.toggleRow, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Text style={[styles.label, { color: colors.foreground }]}>Negotiable</Text>
            <Switch value={negotiable} onValueChange={setNegotiable} trackColor={{ true: colors.primary }} />
          </View>

          {/* Category */}
          <View style={styles.field}>
            <Text style={[styles.label, { color: colors.foreground }]}>Category *</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
              {CATEGORIES.map((c) => (
                <Pressable
                  key={c.id}
                  style={[
                    styles.catPill,
                    { backgroundColor: category === c.id ? colors.primary : colors.muted, borderColor: category === c.id ? colors.primary : colors.border },
                  ]}
                  onPress={() => { setCategory(c.id); setErrors((e) => ({ ...e, category: "" })); }}
                >
                  <Text style={[styles.catPillText, { color: category === c.id ? "#fff" : colors.mutedForeground }]}>{c.name}</Text>
                </Pressable>
              ))}
            </ScrollView>
            {errors.category ? <Text style={[styles.error, { color: colors.destructive }]}>{errors.category}</Text> : null}
          </View>

          {/* Condition */}
          <View style={styles.field}>
            <Text style={[styles.label, { color: colors.foreground }]}>Condition</Text>
            <View style={styles.conditionRow}>
              {CONDITIONS.map((c) => (
                <Pressable
                  key={c}
                  style={[
                    styles.conditionBtn,
                    { backgroundColor: condition === c ? colors.primary : colors.muted },
                  ]}
                  onPress={() => setCondition(c)}
                >
                  <Text style={[styles.conditionText, { color: condition === c ? "#fff" : colors.mutedForeground }]}>
                    {CONDITION_LABELS[c]}
                  </Text>
                </Pressable>
              ))}
            </View>
          </View>

          {/* Location */}
          <View style={styles.row2}>
            {[
              { key: "city", label: "City", value: city, setter: setCity },
              { key: "country", label: "Country", value: country, setter: setCountry },
            ].map((f) => (
              <View key={f.key} style={[styles.field, { flex: 1 }]}>
                <Text style={[styles.label, { color: colors.foreground }]}>{f.label}</Text>
                <TextInput
                  style={[styles.input, { backgroundColor: colors.input, borderColor: colors.border, color: colors.foreground }]}
                  value={f.value}
                  onChangeText={f.setter}
                  placeholder={f.label}
                  placeholderTextColor={colors.mutedForeground}
                />
              </View>
            ))}
          </View>

          {/* Delivery */}
          {[
            { label: "Delivery Available", value: deliveryAvailable, setter: setDeliveryAvailable },
            { label: "Pickup Available", value: pickupAvailable, setter: setPickupAvailable },
          ].map((t) => (
            <View key={t.label} style={[styles.toggleRow, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <Text style={[styles.label, { color: colors.foreground }]}>{t.label}</Text>
              <Switch value={t.value} onValueChange={t.setter} trackColor={{ true: colors.primary }} />
            </View>
          ))}

          <Pressable
            style={({ pressed }) => [styles.submitBtn, { backgroundColor: colors.primary, opacity: pressed || loading ? 0.85 : 1 }]}
            onPress={handleSubmit}
            disabled={loading}
          >
            {loading ? <ActivityIndicator color="#fff" /> : (
              <>
                <Ionicons name="checkmark-circle-outline" size={22} color="#fff" />
                <Text style={styles.submitText}>List Item</Text>
              </>
            )}
          </Pressable>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  centered: { alignItems: "center", justifyContent: "center", gap: 12 },
  header: { paddingHorizontal: 20, paddingBottom: 16, borderBottomWidth: 1 },
  headerTitle: { fontFamily: "Inter_700Bold", fontSize: 22 },
  form: { padding: 16, gap: 16 },
  section: { gap: 10 },
  sectionLabel: { fontFamily: "Inter_600SemiBold", fontSize: 15 },
  addPhoto: {
    width: 90, height: 90, borderRadius: 12, borderWidth: 1, borderStyle: "dashed",
    alignItems: "center", justifyContent: "center", gap: 4,
  },
  addPhotoText: { fontFamily: "Inter_400Regular", fontSize: 11 },
  photoWrap: { width: 90, height: 90, borderRadius: 12, overflow: "hidden", position: "relative" },
  photo: { width: 90, height: 90 },
  removePhoto: { position: "absolute", top: 2, right: 2 },
  mainBadge: { position: "absolute", bottom: 4, left: 4, paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4 },
  mainBadgeText: { color: "#fff", fontSize: 9, fontFamily: "Inter_600SemiBold" },
  field: { gap: 6 },
  label: { fontFamily: "Inter_500Medium", fontSize: 14 },
  input: { height: 48, borderRadius: 10, borderWidth: 1, paddingHorizontal: 14, fontFamily: "Inter_400Regular", fontSize: 15 },
  textarea: { minHeight: 100, borderRadius: 10, borderWidth: 1, paddingHorizontal: 14, paddingVertical: 12, fontFamily: "Inter_400Regular", fontSize: 15 },
  error: { fontFamily: "Inter_400Regular", fontSize: 12 },
  row2: { flexDirection: "row", gap: 12 },
  toggleRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", borderRadius: 10, borderWidth: 1, paddingHorizontal: 14, paddingVertical: 10 },
  catPill: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, borderWidth: 1 },
  catPillText: { fontFamily: "Inter_500Medium", fontSize: 13 },
  conditionRow: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  conditionBtn: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20 },
  conditionText: { fontFamily: "Inter_500Medium", fontSize: 13 },
  submitBtn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, height: 56, borderRadius: 16, marginTop: 8 },
  submitText: { color: "#fff", fontFamily: "Inter_700Bold", fontSize: 17 },
  lockedTitle: { fontFamily: "Inter_700Bold", fontSize: 20 },
  lockedSub: { fontFamily: "Inter_400Regular", fontSize: 14, textAlign: "center" },
  authBtn: { paddingHorizontal: 32, paddingVertical: 14, borderRadius: 14, marginTop: 8 },
  authBtnText: { color: "#fff", fontFamily: "Inter_700Bold", fontSize: 16 },
});
