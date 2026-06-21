import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import React, { useState } from "react";
import {
  Alert,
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

export default function SuspensionScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { user, profile, signOut } = useAuth();

  const [showAppeal, setShowAppeal] = useState(false);
  const [appealText, setAppealText] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const handleAppeal = async () => {
    if (!appealText.trim() || appealText.trim().length < 50) {
      Alert.alert("More detail needed", "Please provide at least 50 characters explaining your situation.");
      return;
    }
    setSubmitting(true);
    await supabase.from("suspension_appeals").insert({
      user_id: user?.id,
      appeal_text: appealText.trim(),
      status: "pending",
    });
    setSubmitted(true);
    setSubmitting(false);
  };

  const reason = profile?.suspension_reason ?? "Your account has been suspended due to violations of our Terms of Service.";
  const expires = profile?.suspension_expires_at;

  return (
    <View style={[styles.container, { backgroundColor: "#0D0D0D" }]}>
      <LinearGradient
        colors={["#7C1A1A", "#0D0D0D"]}
        style={StyleSheet.absoluteFill}
      />

      <ScrollView contentContainerStyle={[styles.content, { paddingTop: insets.top + (Platform.OS === "web" ? 67 : 0) + 40, paddingBottom: insets.bottom + 40 }]}>
        <View style={[styles.iconCircle, { backgroundColor: "#EF444420" }]}>
          <Ionicons name="ban-outline" size={48} color="#EF4444" />
        </View>

        <Text style={styles.title}>Account Suspended</Text>
        <Text style={styles.subtitle}>Your Sellora account has been suspended</Text>

        <View style={[styles.card, { backgroundColor: "rgba(255,255,255,0.06)" }]}>
          <Text style={styles.cardTitle}>Reason</Text>
          <Text style={styles.cardBody}>{reason}</Text>
          {expires && (
            <>
              <View style={styles.divider} />
              <Text style={styles.cardTitle}>Suspension Period</Text>
              <Text style={styles.cardBody}>
                Until {new Date(expires).toLocaleDateString("en-US", { dateStyle: "long" })}
              </Text>
            </>
          )}
        </View>

        <View style={[styles.card, { backgroundColor: "rgba(255,255,255,0.06)" }]}>
          <Text style={styles.cardTitle}>What can I do?</Text>
          {[
            "Review our Terms of Service to understand what happened",
            "Submit an appeal below with a detailed explanation",
            "Complete KYC verification to support your appeal",
            "Wait for our moderation team to review your case (2-5 business days)",
          ].map((item, i) => (
            <View key={i} style={styles.bulletItem}>
              <View style={[styles.bullet, { backgroundColor: "#EF4444" }]} />
              <Text style={styles.bulletText}>{item}</Text>
            </View>
          ))}
        </View>

        {!submitted ? (
          showAppeal ? (
            <View style={[styles.card, { backgroundColor: "rgba(255,255,255,0.06)" }]}>
              <Text style={styles.cardTitle}>Appeal This Suspension</Text>
              <Text style={styles.appealSub}>Explain why you believe this suspension was made in error. Be specific and honest.</Text>
              <TextInput
                style={[styles.appealInput, { borderColor: "#444", color: "#fff" }]}
                value={appealText}
                onChangeText={setAppealText}
                placeholder="Describe your situation in detail (minimum 50 characters)..."
                placeholderTextColor="#666"
                multiline
                numberOfLines={6}
                textAlignVertical="top"
              />
              <Text style={styles.charCount}>{appealText.length} characters</Text>
              <Pressable
                style={({ pressed }) => [styles.submitBtn, { opacity: pressed ? 0.85 : 1 }]}
                onPress={handleAppeal}
                disabled={submitting}
              >
                <Text style={styles.submitText}>{submitting ? "Submitting..." : "Submit Appeal"}</Text>
              </Pressable>
            </View>
          ) : (
            <Pressable
              style={[styles.appealBtn, { borderColor: "#EF4444" }]}
              onPress={() => setShowAppeal(true)}
            >
              <Ionicons name="document-text-outline" size={20} color="#EF4444" />
              <Text style={[styles.appealBtnText, { color: "#EF4444" }]}>File an Appeal</Text>
            </Pressable>
          )
        ) : (
          <View style={[styles.card, { backgroundColor: "rgba(16,185,129,0.1)", borderColor: "#10B981", borderWidth: 1 }]}>
            <Ionicons name="checkmark-circle-outline" size={28} color="#10B981" style={{ alignSelf: "center" }} />
            <Text style={[styles.cardTitle, { color: "#10B981", textAlign: "center" }]}>Appeal Submitted</Text>
            <Text style={[styles.cardBody, { textAlign: "center" }]}>Our team will review your appeal within 2-5 business days. You'll be notified of the outcome.</Text>
          </View>
        )}

        {/* KYC Verification CTA */}
        {profile?.verification_status !== "approved" && (
          <Pressable
            style={[styles.kycBtn, { borderColor: "#F59E0B", backgroundColor: "#F59E0B15" }]}
            onPress={() => router.push("/verify" as any)}
          >
            <Ionicons name="shield-checkmark-outline" size={20} color="#F59E0B" />
            <View style={{ flex: 1 }}>
              <Text style={[styles.kycBtnTitle, { color: "#F59E0B" }]}>Verify Your Identity</Text>
              <Text style={[styles.kycBtnSub, { color: "rgba(255,255,255,0.5)" }]}>KYC verification can help expedite your appeal</Text>
            </View>
            <Ionicons name="chevron-forward" size={16} color="#F59E0B" />
          </Pressable>
        )}

        {/* Appeal Status link */}
        <Pressable
          style={[styles.appealBtn, { borderColor: "#3B82F6" }]}
          onPress={() => router.push("/appeal-status" as any)}
        >
          <Ionicons name="time-outline" size={20} color="#3B82F6" />
          <Text style={[styles.appealBtnText, { color: "#3B82F6" }]}>Track Appeal Status</Text>
        </Pressable>

        <Pressable style={styles.signOutBtn} onPress={signOut}>
          <Text style={styles.signOutText}>Sign Out</Text>
        </Pressable>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { paddingHorizontal: 24, alignItems: "center", gap: 20 },
  iconCircle: { width: 88, height: 88, borderRadius: 28, alignItems: "center", justifyContent: "center" },
  title: { color: "#fff", fontFamily: "Inter_700Bold", fontSize: 28, textAlign: "center" },
  subtitle: { color: "rgba(255,255,255,0.6)", fontFamily: "Inter_400Regular", fontSize: 15, textAlign: "center" },
  card: { width: "100%", borderRadius: 16, padding: 18, gap: 10 },
  cardTitle: { color: "#fff", fontFamily: "Inter_600SemiBold", fontSize: 15 },
  cardBody: { color: "rgba(255,255,255,0.7)", fontFamily: "Inter_400Regular", fontSize: 14, lineHeight: 21 },
  divider: { height: 1, backgroundColor: "rgba(255,255,255,0.1)" },
  bulletItem: { flexDirection: "row", alignItems: "flex-start", gap: 10 },
  bullet: { width: 6, height: 6, borderRadius: 3, marginTop: 7 },
  bulletText: { color: "rgba(255,255,255,0.7)", fontFamily: "Inter_400Regular", fontSize: 13, flex: 1, lineHeight: 20 },
  appealBtn: { width: "100%", flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 10, height: 52, borderRadius: 14, borderWidth: 1 },
  appealBtnText: { fontFamily: "Inter_600SemiBold", fontSize: 15 },
  appealSub: { color: "rgba(255,255,255,0.5)", fontFamily: "Inter_400Regular", fontSize: 13, lineHeight: 19 },
  appealInput: { borderWidth: 1, borderRadius: 10, padding: 12, fontFamily: "Inter_400Regular", fontSize: 14, minHeight: 120 },
  charCount: { color: "rgba(255,255,255,0.4)", fontFamily: "Inter_400Regular", fontSize: 12, textAlign: "right" },
  submitBtn: { backgroundColor: "#EF4444", height: 48, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  submitText: { color: "#fff", fontFamily: "Inter_700Bold", fontSize: 15 },
  signOutBtn: { padding: 12 },
  signOutText: { color: "rgba(255,255,255,0.4)", fontFamily: "Inter_400Regular", fontSize: 14 },
  kycBtn: { width: "100%", flexDirection: "row", alignItems: "center", gap: 12, borderRadius: 14, borderWidth: 1, padding: 14 },
  kycBtnTitle: { fontFamily: "Inter_600SemiBold", fontSize: 14 },
  kycBtnSub: { fontFamily: "Inter_400Regular", fontSize: 12, marginTop: 2 },
});
