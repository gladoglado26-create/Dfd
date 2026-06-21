import { Ionicons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import { Image } from "expo-image";
import { router } from "expo-router";
import React, { useState } from "react";
import {
  ActivityIndicator,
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
import { useColors } from "@/hooks/useColors";
import { supabase } from "@/lib/supabase";

const STEPS = ["Document Type", "Front of ID", "Back of ID", "Selfie", "Review & Submit"];

const DOC_TYPES = [
  { id: "national_id", label: "National ID", icon: "card-outline" },
  { id: "passport", label: "Passport", icon: "globe-outline" },
  { id: "driver_license", label: "Driver License", icon: "car-outline" },
];

export default function VerifyScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { user, profile, refreshProfile } = useAuth();

  const [step, setStep] = useState(0);
  const [docType, setDocType] = useState("");
  const [frontImage, setFrontImage] = useState<string | null>(null);
  const [backImage, setBackImage] = useState<string | null>(null);
  const [selfieImage, setSelfieImage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const pickImage = async (setter: (uri: string) => void, camera?: boolean) => {
    const fn = camera
      ? () => ImagePicker.launchCameraAsync({ allowsEditing: true, quality: 0.8 })
      : () => ImagePicker.launchImageLibraryAsync({ mediaTypes: ["images"], allowsEditing: true, quality: 0.8 });
    const result = await fn();
    if (!result.canceled) setter(result.assets[0].uri);
  };

  const handleSubmit = async () => {
    if (!user || !frontImage || !selfieImage) return;
    setLoading(true);
    try {
      await supabase.from("verification_requests").insert({
        user_id: user.id,
        document_type: docType,
        front_image: frontImage,
        back_image: backImage,
        selfie_image: selfieImage,
        status: "pending",
      });
      await supabase.from("profiles").update({ verification_status: "pending" }).eq("id", user.id);
      await refreshProfile();
      Alert.alert("Submitted!", "Your verification documents have been submitted. We'll review them within 2 business days.", [
        { text: "OK", onPress: () => router.back() },
      ]);
    } catch (e: any) {
      Alert.alert("Error", e.message);
    } finally {
      setLoading(false);
    }
  };

  if (profile?.verification_status === "approved") {
    return (
      <View style={[styles.container, styles.centered, { backgroundColor: colors.background }]}>
        <View style={[styles.doneCircle, { backgroundColor: "#10B98120" }]}>
          <Ionicons name="shield-checkmark" size={48} color="#10B981" />
        </View>
        <Text style={[styles.doneTitle, { color: colors.foreground }]}>Already Verified</Text>
        <Text style={[styles.doneSub, { color: colors.mutedForeground }]}>Your account has been verified. Your badge is displayed on your profile and listings.</Text>
        <Pressable onPress={() => router.back()} style={[styles.backBtn2, { backgroundColor: colors.primary }]}>
          <Text style={styles.backBtn2Text}>Go Back</Text>
        </Pressable>
      </View>
    );
  }

  if (profile?.verification_status === "pending") {
    return (
      <View style={[styles.container, styles.centered, { backgroundColor: colors.background }]}>
        <View style={[styles.doneCircle, { backgroundColor: "#3B82F620" }]}>
          <Ionicons name="time-outline" size={48} color="#3B82F6" />
        </View>
        <Text style={[styles.doneTitle, { color: colors.foreground }]}>Under Review</Text>
        <Text style={[styles.doneSub, { color: colors.mutedForeground }]}>Your documents are being reviewed. This typically takes 1-2 business days.</Text>
        <Pressable onPress={() => router.back()} style={[styles.backBtn2, { backgroundColor: colors.primary }]}>
          <Text style={styles.backBtn2Text}>Go Back</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { backgroundColor: colors.card, borderBottomColor: colors.border, paddingTop: insets.top + (Platform.OS === "web" ? 67 : 0) + 16 }]}>
        <Pressable onPress={() => (step > 0 ? setStep(step - 1) : router.back())}>
          <Ionicons name="arrow-back" size={24} color={colors.foreground} />
        </Pressable>
        <Text style={[styles.headerTitle, { color: colors.foreground }]}>Get Verified</Text>
        <Text style={[styles.stepCount, { color: colors.mutedForeground }]}>{step + 1}/{STEPS.length}</Text>
      </View>

      {/* Progress */}
      <View style={[styles.progressBar, { backgroundColor: colors.muted }]}>
        <View style={[styles.progressFill, { backgroundColor: colors.primary, width: `${((step + 1) / STEPS.length) * 100}%` }]} />
      </View>

      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 100 }]}>
        <Text style={[styles.stepTitle, { color: colors.foreground }]}>{STEPS[step]}</Text>

        {step === 0 && (
          <>
            <Text style={[styles.stepDesc, { color: colors.mutedForeground }]}>
              Choose your government-issued ID type. Your documents are encrypted and stored securely. We use them only for verification.
            </Text>
            <View style={[styles.privacyNote, { backgroundColor: colors.accent, borderColor: colors.primary }]}>
              <Ionicons name="lock-closed-outline" size={16} color={colors.primary} />
              <Text style={[styles.privacyText, { color: colors.primary }]}>
                Documents are encrypted with AES-256 and never shared with third parties
              </Text>
            </View>
            {DOC_TYPES.map((d) => (
              <Pressable
                key={d.id}
                style={[styles.docCard, { backgroundColor: colors.card, borderColor: docType === d.id ? colors.primary : colors.border, borderWidth: docType === d.id ? 2 : 1 }]}
                onPress={() => setDocType(d.id)}
              >
                <Ionicons name={d.icon as any} size={28} color={docType === d.id ? colors.primary : colors.mutedForeground} />
                <Text style={[styles.docLabel, { color: colors.foreground }]}>{d.label}</Text>
                {docType === d.id && <Ionicons name="checkmark-circle" size={24} color={colors.primary} />}
              </Pressable>
            ))}
          </>
        )}

        {step === 1 && (
          <>
            <Text style={[styles.stepDesc, { color: colors.mutedForeground }]}>
              Take a clear photo of the front of your {DOC_TYPES.find((d) => d.id === docType)?.label ?? "document"}. Make sure all text is readable and the document is fully visible.
            </Text>
            <View style={[styles.uploadBox, { backgroundColor: colors.card, borderColor: frontImage ? colors.primary : colors.border }]}>
              {frontImage ? (
                <Image source={{ uri: frontImage }} style={styles.uploadedImage} contentFit="cover" />
              ) : (
                <>
                  <Ionicons name="card-outline" size={48} color={colors.mutedForeground} />
                  <Text style={[styles.uploadHint, { color: colors.mutedForeground }]}>Front of ID</Text>
                </>
              )}
            </View>
            <View style={styles.uploadBtns}>
              <Pressable style={[styles.uploadBtn, { backgroundColor: colors.primary }]} onPress={() => pickImage(setFrontImage, true)}>
                <Ionicons name="camera-outline" size={20} color="#fff" />
                <Text style={styles.uploadBtnText}>Camera</Text>
              </Pressable>
              <Pressable style={[styles.uploadBtn, { backgroundColor: colors.secondary }]} onPress={() => pickImage(setFrontImage)}>
                <Ionicons name="images-outline" size={20} color="#fff" />
                <Text style={styles.uploadBtnText}>Gallery</Text>
              </Pressable>
            </View>
          </>
        )}

        {step === 2 && (
          <>
            <Text style={[styles.stepDesc, { color: colors.mutedForeground }]}>
              Now take a photo of the back of your document. This helps us verify the barcode and signature strip.
            </Text>
            <View style={[styles.uploadBox, { backgroundColor: colors.card, borderColor: backImage ? colors.primary : colors.border }]}>
              {backImage ? (
                <Image source={{ uri: backImage }} style={styles.uploadedImage} contentFit="cover" />
              ) : (
                <>
                  <Ionicons name="card-outline" size={48} color={colors.mutedForeground} />
                  <Text style={[styles.uploadHint, { color: colors.mutedForeground }]}>Back of ID</Text>
                </>
              )}
            </View>
            <View style={styles.uploadBtns}>
              <Pressable style={[styles.uploadBtn, { backgroundColor: colors.primary }]} onPress={() => pickImage(setBackImage, true)}>
                <Ionicons name="camera-outline" size={20} color="#fff" />
                <Text style={styles.uploadBtnText}>Camera</Text>
              </Pressable>
              <Pressable style={[styles.uploadBtn, { backgroundColor: colors.secondary }]} onPress={() => pickImage(setBackImage)}>
                <Ionicons name="images-outline" size={20} color="#fff" />
                <Text style={styles.uploadBtnText}>Gallery</Text>
              </Pressable>
            </View>
          </>
        )}

        {step === 3 && (
          <>
            <Text style={[styles.stepDesc, { color: colors.mutedForeground }]}>
              Take a clear selfie. Look directly at the camera in good lighting. Remove glasses and face coverings.
            </Text>
            <View style={[styles.uploadBox, { backgroundColor: colors.card, borderColor: selfieImage ? colors.primary : colors.border }]}>
              {selfieImage ? (
                <Image source={{ uri: selfieImage }} style={styles.uploadedImage} contentFit="cover" />
              ) : (
                <>
                  <Ionicons name="person-circle-outline" size={56} color={colors.mutedForeground} />
                  <Text style={[styles.uploadHint, { color: colors.mutedForeground }]}>Your Selfie</Text>
                </>
              )}
            </View>
            <Pressable style={[styles.uploadBtn, { backgroundColor: colors.primary, alignSelf: "center" }]} onPress={() => pickImage(setSelfieImage, true)}>
              <Ionicons name="camera-outline" size={20} color="#fff" />
              <Text style={styles.uploadBtnText}>Take Selfie</Text>
            </Pressable>
          </>
        )}

        {step === 4 && (
          <>
            <Text style={[styles.stepDesc, { color: colors.mutedForeground }]}>
              Review your submitted documents before final submission.
            </Text>
            {[
              { label: "Document Type", value: DOC_TYPES.find((d) => d.id === docType)?.label ?? docType },
              { label: "Front ID", image: frontImage },
              { label: "Back ID", image: backImage },
              { label: "Selfie", image: selfieImage },
            ].map((item) => (
              <View key={item.label} style={[styles.reviewRow, { backgroundColor: colors.card, borderColor: colors.border }]}>
                <Text style={[styles.reviewLabel, { color: colors.mutedForeground }]}>{item.label}</Text>
                {item.image ? (
                  <Image source={{ uri: item.image }} style={styles.reviewImage} contentFit="cover" />
                ) : (
                  <View style={[styles.reviewCheck, { backgroundColor: "#10B98120" }]}>
                    <Ionicons name="checkmark-circle" size={20} color="#10B981" />
                    <Text style={[styles.reviewValue, { color: "#10B981" }]}>{item.value}</Text>
                  </View>
                )}
              </View>
            ))}
          </>
        )}
      </ScrollView>

      <View style={[styles.footer, { backgroundColor: colors.card, borderTopColor: colors.border, paddingBottom: insets.bottom + (Platform.OS === "web" ? 34 : 0) + 16 }]}>
        <Pressable
          style={[
            styles.nextBtn,
            { backgroundColor: (step === 0 && !docType) || (step === 1 && !frontImage) || (step === 3 && !selfieImage) ? colors.muted : colors.primary },
          ]}
          onPress={() => {
            if (step < STEPS.length - 1) setStep(step + 1);
            else handleSubmit();
          }}
          disabled={loading || (step === 0 && !docType) || (step === 1 && !frontImage) || (step === 3 && !selfieImage)}
        >
          {loading ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.nextBtnText}>{step === STEPS.length - 1 ? "Submit Documents" : "Continue"}</Text>
          )}
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  centered: { flex: 1, alignItems: "center", justifyContent: "center", gap: 16, padding: 32 },
  header: { flexDirection: "row", alignItems: "center", paddingHorizontal: 16, paddingBottom: 16, gap: 12, borderBottomWidth: 1 },
  headerTitle: { flex: 1, fontFamily: "Inter_700Bold", fontSize: 20 },
  stepCount: { fontFamily: "Inter_400Regular", fontSize: 14 },
  progressBar: { height: 4, width: "100%" },
  progressFill: { height: 4, borderRadius: 2 },
  content: { padding: 20, gap: 16 },
  stepTitle: { fontFamily: "Inter_700Bold", fontSize: 22 },
  stepDesc: { fontFamily: "Inter_400Regular", fontSize: 14, lineHeight: 22 },
  privacyNote: { flexDirection: "row", alignItems: "center", gap: 8, padding: 12, borderRadius: 10, borderWidth: 1 },
  privacyText: { fontFamily: "Inter_500Medium", fontSize: 13, flex: 1 },
  docCard: { flexDirection: "row", alignItems: "center", borderRadius: 14, padding: 16, gap: 14 },
  docLabel: { flex: 1, fontFamily: "Inter_500Medium", fontSize: 16 },
  uploadBox: { borderRadius: 14, borderWidth: 2, borderStyle: "dashed", height: 180, alignItems: "center", justifyContent: "center", gap: 10, overflow: "hidden" },
  uploadedImage: { width: "100%", height: "100%" },
  uploadHint: { fontFamily: "Inter_400Regular", fontSize: 14 },
  uploadBtns: { flexDirection: "row", gap: 12 },
  uploadBtn: { flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, height: 48, borderRadius: 12 },
  uploadBtnText: { color: "#fff", fontFamily: "Inter_600SemiBold", fontSize: 15 },
  reviewRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", borderRadius: 12, borderWidth: 1, padding: 14 },
  reviewLabel: { fontFamily: "Inter_500Medium", fontSize: 14 },
  reviewImage: { width: 64, height: 64, borderRadius: 8 },
  reviewCheck: { flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 20 },
  reviewValue: { fontFamily: "Inter_500Medium", fontSize: 13 },
  footer: { padding: 16, paddingTop: 12, borderTopWidth: 1 },
  nextBtn: { height: 56, borderRadius: 16, alignItems: "center", justifyContent: "center" },
  nextBtnText: { color: "#fff", fontFamily: "Inter_700Bold", fontSize: 17 },
  doneCircle: { width: 90, height: 90, borderRadius: 28, alignItems: "center", justifyContent: "center" },
  doneTitle: { fontFamily: "Inter_700Bold", fontSize: 24, textAlign: "center" },
  doneSub: { fontFamily: "Inter_400Regular", fontSize: 15, textAlign: "center", lineHeight: 22 },
  backBtn2: { paddingHorizontal: 32, paddingVertical: 14, borderRadius: 14 },
  backBtn2Text: { color: "#fff", fontFamily: "Inter_700Bold", fontSize: 16 },
});
