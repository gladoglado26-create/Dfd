import { Ionicons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import { router } from "expo-router";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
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

type Appeal = {
  id: string;
  user_id: string;
  appeal_text: string;
  status: "pending" | "under_review" | "approved" | "rejected" | "more_info";
  admin_response: string | null;
  evidence_urls: string[] | null;
  contact_email: string | null;
  reviewed_at: string | null;
  created_at: string;
};

const STATUS_CONFIG: Record<string, { label: string; color: string; icon: string; desc: string }> = {
  pending: { label: "Submitted", color: "#6B7280", icon: "paper-plane-outline", desc: "Your appeal has been received and is in the queue." },
  under_review: { label: "Under Review", color: "#3B82F6", icon: "search-outline", desc: "An admin is actively reviewing your case." },
  more_info: { label: "More Info Required", color: "#F59E0B", icon: "help-circle-outline", desc: "The admin needs additional information from you." },
  approved: { label: "Approved", color: "#10B981", icon: "checkmark-circle-outline", desc: "Your appeal was successful. Your account has been restored." },
  rejected: { label: "Rejected", color: "#EF4444", icon: "close-circle-outline", desc: "Your appeal was not successful. The suspension remains active." },
};

const TIMELINE_STEPS = ["pending", "under_review", "approved"];

export default function AppealStatusScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { user, profile } = useAuth();

  const [appeal, setAppeal] = useState<Appeal | null>(null);
  const [loading, setLoading] = useState(true);
  const [showAddInfo, setShowAddInfo] = useState(false);
  const [additionalInfo, setAdditionalInfo] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (user) loadAppeal();
  }, [user]);

  const loadAppeal = async () => {
    setLoading(true);
    const { data } = await supabase
      .from("suspension_appeals")
      .select("*")
      .eq("user_id", user!.id)
      .order("created_at", { ascending: false })
      .limit(1)
      .single();
    setAppeal(data as Appeal | null);
    setLoading(false);
  };

  const submitAdditionalInfo = async () => {
    if (!appeal || !additionalInfo.trim()) return;
    setSubmitting(true);
    await supabase
      .from("suspension_appeals")
      .update({ appeal_text: appeal.appeal_text + "\n\n--- Additional Info ---\n" + additionalInfo.trim() })
      .eq("id", appeal.id);
    Alert.alert("Submitted", "Your additional information has been added to the appeal.");
    setShowAddInfo(false);
    setAdditionalInfo("");
    await loadAppeal();
    setSubmitting(false);
  };

  if (loading) {
    return (
      <View style={[styles.container, styles.centered, { backgroundColor: colors.background }]}>
        <ActivityIndicator color={colors.primary} />
      </View>
    );
  }

  if (!appeal) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <View style={[styles.header, { backgroundColor: colors.card, borderBottomColor: colors.border, paddingTop: insets.top + (Platform.OS === "web" ? 67 : 0) + 16 }]}>
          <Pressable onPress={() => router.back()}>
            <Ionicons name="arrow-back" size={24} color={colors.foreground} />
          </Pressable>
          <Text style={[styles.headerTitle, { color: colors.foreground }]}>Appeal Status</Text>
        </View>
        <View style={styles.centered}>
          <Ionicons name="document-outline" size={56} color={colors.mutedForeground} />
          <Text style={[styles.emptyTitle, { color: colors.foreground }]}>No Appeal Found</Text>
          <Text style={[styles.emptyBody, { color: colors.mutedForeground }]}>You haven't filed an appeal yet. Go to the suspension screen to file one.</Text>
          <Pressable style={[styles.primaryBtn, { backgroundColor: colors.primary }]} onPress={() => router.push("/suspension" as any)}>
            <Text style={styles.primaryBtnText}>Go to Suspension Screen</Text>
          </Pressable>
        </View>
      </View>
    );
  }

  const config = STATUS_CONFIG[appeal.status] ?? STATUS_CONFIG.pending;
  const currentStep = TIMELINE_STEPS.indexOf(appeal.status === "approved" || appeal.status === "rejected" ? (appeal.status === "approved" ? "approved" : "under_review") : appeal.status);

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { backgroundColor: colors.card, borderBottomColor: colors.border, paddingTop: insets.top + (Platform.OS === "web" ? 67 : 0) + 16 }]}>
        <Pressable onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={24} color={colors.foreground} />
        </Pressable>
        <Text style={[styles.headerTitle, { color: colors.foreground }]}>Appeal Status</Text>
      </View>

      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 40 }]}>
        {/* Status card */}
        <View style={[styles.statusCard, { backgroundColor: config.color + "15", borderColor: config.color + "50", borderWidth: 1 }]}>
          <View style={[styles.statusIconCircle, { backgroundColor: config.color + "25" }]}>
            <Ionicons name={config.icon as any} size={32} color={config.color} />
          </View>
          <Text style={[styles.statusLabel, { color: config.color }]}>{config.label}</Text>
          <Text style={[styles.statusDesc, { color: colors.foreground }]}>{config.desc}</Text>
          <Text style={[styles.statusDate, { color: colors.mutedForeground }]}>
            Filed: {new Date(appeal.created_at).toLocaleDateString("en-US", { dateStyle: "medium" })}
            {appeal.reviewed_at && ` · Reviewed: ${new Date(appeal.reviewed_at).toLocaleDateString("en-US", { dateStyle: "medium" })}`}
          </Text>
        </View>

        {/* Timeline */}
        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.cardTitle, { color: colors.foreground, padding: 16, paddingBottom: 8 }]}>Progress</Text>
          {["Submitted", "Under Review", appeal.status === "rejected" ? "Rejected" : "Resolved"].map((step, i) => {
            const done = i <= currentStep;
            const active = i === currentStep;
            const stepColor = i === 2 && appeal.status === "rejected" ? "#EF4444" : done ? "#10B981" : colors.mutedForeground;
            return (
              <View key={step} style={styles.timelineStep}>
                <View style={styles.timelineLeft}>
                  <View style={[styles.timelineDot, { backgroundColor: done ? stepColor : colors.muted, borderColor: active ? stepColor : "transparent", borderWidth: active ? 3 : 0 }]} />
                  {i < 2 && <View style={[styles.timelineLine, { backgroundColor: done ? "#10B981" : colors.border }]} />}
                </View>
                <Text style={[styles.timelineText, { color: done ? colors.foreground : colors.mutedForeground, fontFamily: active ? "Inter_600SemiBold" : "Inter_400Regular" }]}>{step}</Text>
              </View>
            );
          })}
        </View>

        {/* Appeal text */}
        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.cardTitle, { color: colors.foreground }]}>Your Appeal</Text>
          <Text style={[styles.appealText, { color: colors.mutedForeground }]}>{appeal.appeal_text}</Text>
        </View>

        {/* Admin response */}
        {appeal.admin_response && (
          <View style={[styles.card, { backgroundColor: "#3B82F610", borderColor: "#3B82F640", borderWidth: 1 }]}>
            <View style={styles.adminHeader}>
              <Ionicons name="shield-outline" size={18} color="#3B82F6" />
              <Text style={[styles.cardTitle, { color: "#3B82F6" }]}>Admin Response</Text>
            </View>
            <Text style={[styles.appealText, { color: colors.foreground }]}>{appeal.admin_response}</Text>
          </View>
        )}

        {/* Add more info */}
        {(appeal.status === "pending" || appeal.status === "under_review" || appeal.status === "more_info") && (
          showAddInfo ? (
            <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <Text style={[styles.cardTitle, { color: colors.foreground }]}>Add More Information</Text>
              <TextInput
                style={[styles.textInput, { borderColor: colors.border, color: colors.foreground }]}
                value={additionalInfo}
                onChangeText={setAdditionalInfo}
                placeholder="Provide any additional details that may help your case..."
                placeholderTextColor={colors.mutedForeground}
                multiline
                numberOfLines={5}
                textAlignVertical="top"
              />
              <View style={styles.btnRow}>
                <Pressable style={[styles.secondaryBtn, { borderColor: colors.border }]} onPress={() => setShowAddInfo(false)}>
                  <Text style={[styles.secondaryBtnText, { color: colors.foreground }]}>Cancel</Text>
                </Pressable>
                <Pressable style={[styles.primaryBtn, { backgroundColor: colors.primary, flex: 1 }]} onPress={submitAdditionalInfo} disabled={submitting}>
                  <Text style={styles.primaryBtnText}>{submitting ? "Submitting..." : "Submit"}</Text>
                </Pressable>
              </View>
            </View>
          ) : (
            <Pressable style={[styles.outlineBtn, { borderColor: colors.primary }]} onPress={() => setShowAddInfo(true)}>
              <Ionicons name="add-circle-outline" size={18} color={colors.primary} />
              <Text style={[styles.outlineBtnText, { color: colors.primary }]}>Add More Information</Text>
            </Pressable>
          )
        )}

        {/* KYC CTA */}
        {profile?.verification_status !== "approved" && appeal.status !== "approved" && (
          <Pressable style={[styles.kycCTA, { backgroundColor: "#F59E0B15", borderColor: "#F59E0B50", borderWidth: 1 }]} onPress={() => router.push("/verify" as any)}>
            <Ionicons name="shield-checkmark-outline" size={22} color="#F59E0B" />
            <View style={{ flex: 1 }}>
              <Text style={[styles.kycTitle, { color: "#F59E0B" }]}>Verify Your Identity</Text>
              <Text style={[styles.kycBody, { color: colors.mutedForeground }]}>KYC verification can help expedite your appeal review.</Text>
            </View>
            <Ionicons name="chevron-forward" size={16} color="#F59E0B" />
          </Pressable>
        )}

        {/* Approved CTA */}
        {appeal.status === "approved" && (
          <Pressable style={[styles.primaryBtn, { backgroundColor: "#10B981" }]} onPress={() => router.replace("/(tabs)" as any)}>
            <Text style={styles.primaryBtnText}>Return to Marketplace</Text>
          </Pressable>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  centered: { flex: 1, alignItems: "center", justifyContent: "center", gap: 16, padding: 32 },
  header: { flexDirection: "row", alignItems: "center", paddingHorizontal: 16, paddingBottom: 16, gap: 12, borderBottomWidth: 1 },
  headerTitle: { flex: 1, fontFamily: "Inter_700Bold", fontSize: 20 },
  content: { padding: 16, gap: 16 },
  statusCard: { borderRadius: 16, padding: 24, alignItems: "center", gap: 8 },
  statusIconCircle: { width: 64, height: 64, borderRadius: 20, alignItems: "center", justifyContent: "center" },
  statusLabel: { fontFamily: "Inter_700Bold", fontSize: 20 },
  statusDesc: { fontFamily: "Inter_400Regular", fontSize: 14, textAlign: "center", lineHeight: 20 },
  statusDate: { fontFamily: "Inter_400Regular", fontSize: 12, textAlign: "center" },
  card: { borderRadius: 14, borderWidth: 1, padding: 16, gap: 10 },
  cardTitle: { fontFamily: "Inter_700Bold", fontSize: 15 },
  timelineStep: { flexDirection: "row", alignItems: "flex-start", gap: 12, paddingHorizontal: 16, paddingBottom: 4 },
  timelineLeft: { alignItems: "center", width: 20 },
  timelineDot: { width: 12, height: 12, borderRadius: 6 },
  timelineLine: { width: 2, height: 28, marginTop: 4 },
  timelineText: { fontSize: 14, paddingTop: 0 },
  appealText: { fontFamily: "Inter_400Regular", fontSize: 14, lineHeight: 22 },
  adminHeader: { flexDirection: "row", alignItems: "center", gap: 8 },
  textInput: { borderWidth: 1, borderRadius: 10, padding: 12, fontSize: 14, minHeight: 110, fontFamily: "Inter_400Regular" },
  btnRow: { flexDirection: "row", gap: 10 },
  primaryBtn: { height: 48, borderRadius: 14, alignItems: "center", justifyContent: "center", paddingHorizontal: 20 },
  primaryBtnText: { color: "#fff", fontFamily: "Inter_700Bold", fontSize: 15 },
  secondaryBtn: { height: 48, borderRadius: 14, alignItems: "center", justifyContent: "center", paddingHorizontal: 20, borderWidth: 1 },
  secondaryBtnText: { fontFamily: "Inter_600SemiBold", fontSize: 15 },
  outlineBtn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, height: 50, borderRadius: 14, borderWidth: 1 },
  outlineBtnText: { fontFamily: "Inter_600SemiBold", fontSize: 15 },
  kycCTA: { flexDirection: "row", alignItems: "center", gap: 12, borderRadius: 14, padding: 16 },
  kycTitle: { fontFamily: "Inter_600SemiBold", fontSize: 14 },
  kycBody: { fontFamily: "Inter_400Regular", fontSize: 13 },
  emptyTitle: { fontFamily: "Inter_700Bold", fontSize: 20, textAlign: "center" },
  emptyBody: { fontFamily: "Inter_400Regular", fontSize: 14, textAlign: "center", lineHeight: 22 },
});
