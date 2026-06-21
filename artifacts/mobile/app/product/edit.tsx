import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import * as ImagePicker from "expo-image-picker";
import { Image } from "expo-image";
import { router, useLocalSearchParams } from "expo-router";
import React, { useEffect, useState } from "react";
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
import { CATEGORIES, CURRENCIES, Product, supabase } from "@/lib/supabase";
import { compressImage } from "@/lib/imageUtils";

const CONDITIONS = ["new", "like_new", "good", "fair", "poor"];
const CONDITION_LABELS: Record<string, string> = {
  new: "New", like_new: "Like New", good: "Good", fair: "Fair", poor: "Poor",
};

export default function EditProductScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const { id } = useLocalSearchParams<{ id: string }>();

  const [product, setProduct] = useState<Product | null>(null);
  const [images, setImages] = useState<string[]>([]);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [price, setPrice] = useState("");
  const [currency, setCurrency] = useState("USD");
  const [negotiable, setNegotiable] = useState(false);
  const [category, setCategory] = useState("");
  const [condition, setCondition] = useState("good");
  const [city, setCity] = useState("");
  const [country, setCountry] = useState("");
  const [deliveryAvailable, setDeliveryAvailable] = useState(false);
  const [pickupAvailable, setPickupAvailable] = useState(true);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!id) return;
    supabase.from("products").select("*").eq("id", id).single().then(({ data }) => {
      if (data) {
        const p = data as Product;
        setProduct(p);
        setImages(p.images ?? []);
        setTitle(p.title);
        setDescription(p.description);
        setPrice(String(p.price));
        setCurrency(p.currency ?? "USD");
        setNegotiable(p.negotiable);
        setCategory(p.category);
        setCondition(p.condition ?? "good");
        setCity(p.city ?? "");
        setCountry(p.country ?? "");
        setDeliveryAvailable(p.delivery_available);
        setPickupAvailable(p.pickup_available);
      }
      setLoading(false);
    });
  }, [id]);

  const pickImage = async () => {
    if (images.length >= 10) { Alert.alert("Limit reached", "Max 10 images"); return; }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsMultipleSelection: true,
      quality: 0.8,
    });
    if (!result.canceled) {
      const newUris = result.assets.map((a) => a.uri).slice(0, 10 - images.length);
      const compressed = await Promise.all(newUris.map((uri) => compressImage(uri)));
      setImages((prev) => [...prev, ...compressed]);
    }
  };

  const handleSave = async () => {
    if (!title.trim()) { Alert.alert("Title required"); return; }
    if (!price || isNaN(Number(price)) || Number(price) <= 0) { Alert.alert("Enter a valid price"); return; }
    if (!category) { Alert.alert("Select a category"); return; }
    if (!user || !id) return;

    setSaving(true);
    try {
      const uploadedImages: string[] = [];
      for (const uri of images) {
        if (uri.startsWith("http")) {
          uploadedImages.push(uri);
          continue;
        }
        const ext = uri.split(".").pop() ?? "jpg";
        const filename = `${user.id}/${Date.now()}_edit.${ext}`;
        const compressed = await compressImage(uri);
        const formData = new FormData();
        formData.append("file", { uri: compressed, name: filename, type: `image/${ext}` } as any);
        const { data: uploadData } = await supabase.storage
          .from("product-images")
          .upload(filename, formData as any, { contentType: "multipart/form-data", upsert: false });
        if (uploadData) {
          const { data: urlData } = supabase.storage.from("product-images").getPublicUrl(filename);
          uploadedImages.push(urlData.publicUrl);
        }
      }

      const { error } = await supabase.from("products").update({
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
        updated_at: new Date().toISOString(),
      }).eq("id", id);

      if (error) throw error;
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      Alert.alert("Saved!", "Your listing has been updated.", [
        { text: "OK", onPress: () => router.back() },
      ]);
    } catch (err: any) {
      Alert.alert("Error", err.message ?? "Failed to save");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <View style={[styles.container, styles.centered, { backgroundColor: colors.background }]}>
        <ActivityIndicator color={colors.primary} size="large" />
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { backgroundColor: colors.card, borderBottomColor: colors.border, paddingTop: insets.top + (Platform.OS === "web" ? 67 : 0) + 16 }]}>
        <Pressable onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={24} color={colors.foreground} />
        </Pressable>
        <Text style={[styles.headerTitle, { color: colors.foreground }]}>Edit Listing</Text>
      </View>

      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={[styles.form, { paddingBottom: insets.bottom + 100 }]} keyboardShouldPersistTaps="handled">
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

          {[
            { key: "title", label: "Title *", value: title, setter: setTitle, multiline: false },
            { key: "description", label: "Description *", value: description, setter: setDescription, multiline: true },
          ].map((f) => (
            <View key={f.key} style={styles.field}>
              <Text style={[styles.label, { color: colors.foreground }]}>{f.label}</Text>
              <TextInput
                style={[f.multiline ? styles.textarea : styles.input, { backgroundColor: colors.input, borderColor: colors.border, color: colors.foreground }]}
                value={f.value}
                onChangeText={f.setter as any}
                placeholder={f.label.replace(" *", "")}
                placeholderTextColor={colors.mutedForeground}
                multiline={f.multiline}
                numberOfLines={f.multiline ? 4 : 1}
                textAlignVertical={f.multiline ? "top" : "auto"}
              />
            </View>
          ))}

          <View style={styles.row2}>
            <View style={[styles.field, { flex: 1 }]}>
              <Text style={[styles.label, { color: colors.foreground }]}>Price *</Text>
              <TextInput
                style={[styles.input, { backgroundColor: colors.input, borderColor: colors.border, color: colors.foreground }]}
                value={price}
                onChangeText={setPrice}
                placeholder="0.00"
                placeholderTextColor={colors.mutedForeground}
                keyboardType="decimal-pad"
              />
            </View>
            <View style={[styles.field, { width: 100 }]}>
              <Text style={[styles.label, { color: colors.foreground }]}>Currency</Text>
              <Pressable
                style={[styles.input, { backgroundColor: colors.input, borderColor: colors.border, justifyContent: "center" }]}
                onPress={() => Alert.alert("Currency", "Select currency", Object.keys(CURRENCIES).slice(0, 12).map((c) => ({ text: c, onPress: () => setCurrency(c) })))}
              >
                <Text style={{ color: colors.foreground, fontFamily: "Inter_500Medium" }}>{currency}</Text>
              </Pressable>
            </View>
          </View>

          <View style={[styles.toggleRow, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Text style={[styles.label, { color: colors.foreground }]}>Negotiable</Text>
            <Switch value={negotiable} onValueChange={setNegotiable} trackColor={{ true: colors.primary }} />
          </View>

          <View style={styles.field}>
            <Text style={[styles.label, { color: colors.foreground }]}>Category *</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
              {CATEGORIES.map((c) => (
                <Pressable
                  key={c.id}
                  style={[styles.catPill, { backgroundColor: category === c.id ? colors.primary : colors.muted, borderColor: category === c.id ? colors.primary : colors.border }]}
                  onPress={() => setCategory(c.id)}
                >
                  <Text style={[styles.catPillText, { color: category === c.id ? "#fff" : colors.mutedForeground }]}>{c.name}</Text>
                </Pressable>
              ))}
            </ScrollView>
          </View>

          <View style={styles.field}>
            <Text style={[styles.label, { color: colors.foreground }]}>Condition</Text>
            <View style={styles.conditionRow}>
              {CONDITIONS.map((c) => (
                <Pressable key={c} style={[styles.conditionBtn, { backgroundColor: condition === c ? colors.primary : colors.muted }]} onPress={() => setCondition(c)}>
                  <Text style={[styles.conditionText, { color: condition === c ? "#fff" : colors.mutedForeground }]}>{CONDITION_LABELS[c]}</Text>
                </Pressable>
              ))}
            </View>
          </View>

          <View style={styles.row2}>
            {[
              { key: "city", label: "City", value: city, setter: setCity },
              { key: "country", label: "Country", value: country, setter: setCountry },
            ].map((f) => (
              <View key={f.key} style={[styles.field, { flex: 1 }]}>
                <Text style={[styles.label, { color: colors.foreground }]}>{f.label}</Text>
                <TextInput style={[styles.input, { backgroundColor: colors.input, borderColor: colors.border, color: colors.foreground }]} value={f.value} onChangeText={f.setter as any} placeholder={f.label} placeholderTextColor={colors.mutedForeground} />
              </View>
            ))}
          </View>

          {[
            { label: "Delivery Available", value: deliveryAvailable, setter: setDeliveryAvailable },
            { label: "Pickup Available", value: pickupAvailable, setter: setPickupAvailable },
          ].map((t) => (
            <View key={t.label} style={[styles.toggleRow, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <Text style={[styles.label, { color: colors.foreground }]}>{t.label}</Text>
              <Switch value={t.value} onValueChange={t.setter} trackColor={{ true: colors.primary }} />
            </View>
          ))}

          <Pressable style={[styles.saveBtn, { backgroundColor: saving ? colors.muted : colors.primary }]} onPress={handleSave} disabled={saving}>
            {saving ? <ActivityIndicator color="#fff" /> : (
              <>
                <Ionicons name="checkmark-circle-outline" size={22} color="#fff" />
                <Text style={styles.saveBtnText}>Save Changes</Text>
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
  centered: { flex: 1, alignItems: "center", justifyContent: "center" },
  header: { flexDirection: "row", alignItems: "center", paddingHorizontal: 16, paddingBottom: 16, gap: 12, borderBottomWidth: 1 },
  headerTitle: { flex: 1, fontFamily: "Inter_700Bold", fontSize: 20 },
  form: { padding: 16, gap: 16 },
  section: { gap: 10 },
  sectionLabel: { fontFamily: "Inter_600SemiBold", fontSize: 15 },
  addPhoto: { width: 90, height: 90, borderRadius: 12, borderWidth: 1, borderStyle: "dashed", alignItems: "center", justifyContent: "center", gap: 4 },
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
  row2: { flexDirection: "row", gap: 12 },
  toggleRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", borderRadius: 10, borderWidth: 1, paddingHorizontal: 14, paddingVertical: 10 },
  catPill: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, borderWidth: 1 },
  catPillText: { fontFamily: "Inter_500Medium", fontSize: 13 },
  conditionRow: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  conditionBtn: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20 },
  conditionText: { fontFamily: "Inter_500Medium", fontSize: 13 },
  saveBtn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, height: 56, borderRadius: 16, marginTop: 8 },
  saveBtnText: { color: "#fff", fontFamily: "Inter_700Bold", fontSize: 17 },
});
