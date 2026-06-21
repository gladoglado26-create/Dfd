import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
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

type Factor = { label: string; value: string; icon: string; color: string; delta: number };

function ScoreGauge({ score, size = 140 }: { score: number; size?: number }) {
  const color = score >= 70 ? "#10B981" : score >= 40 ? "#F59E0B" : "#EF4444";
  const label = score >= 70 ? "Excellent" : score >= 50 ? "Good" : score >= 30 ? "Fair" : "Poor";
  return (
    <View style={{ alignItems: "center", justifyContent: "center", gap: 8 }}>
      <View style={[styles.gaugeRing, { width: size, height: size, borderRadius: size / 2, borderColor: color + "30" }]}>
        <View style={[styles.gaugeInner, { width: size - 24, height: size - 24, borderRadius: (size - 24) / 2, borderColor: color }]}>
          <Text style={[styles.gaugeNumber, { color }]}>{score}</Text>
          <Text style={[styles.gaugeLabel, { color }]}>{label}</Text>
        </View>
      </View>
      <View style={[styles.gaugeFill, { width: "80%", backgroundColor: "#ffffff15", borderRadius: 6, overflow: "hidden" }]}>
        <View style={{ width: `${score}%`, height: 6, backgroundColor: color, borderRadius: 6 }} />
      </View>
    </View>
  );
}

export default function TrustScoreScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { user, profile } = useAuth();
  const [loading, setLoading] = useState(false);
  const [recalculating, setRecalculating] = useState(false);
  const [factors, setFactors] = useState<{ positive: Factor[]; negative: Factor[] }>({ positive: [], negative: [] });

  const score = profile?.trust_score ?? 50;
  const level = profile?.verification_level ?? 1;

  const LEVEL_INFO = [
    { level: 1, label: "Basic User", icon: "person-outline", color: "#6B7280", desc: "Email verified, limited features" },
    { level: 2, label: "Verified User", icon: "shield-checkmark-outline", color: "#3B82F6", desc: "ID verified, full marketplace access" },
    { level: 3, label: "Verified Seller", icon: "star-outline", color: "#F59E0B", desc: "Business verified, premium status" },
  ];

  const IMPROVE_TIPS = [
    { icon: "shield-checkmark-outline", tip: "Complete KYC verification (+20 pts)" },
    { icon: "bag-handle-outline", tip: "Complete more successful orders (+2 pts each)" },
    { icon: "star-outline", tip: "Earn positive reviews from buyers (+1 pt each)" },
    { icon: "time-outline", tip: "Build account history (up to +10 pts over time)" },
    { icon: "warning-outline", tip: "Avoid policy violations (removes deductions)" },
  ];

  useEffect(() => {
    if (!user) return;
    loadFactors();
  }, [user]);

  const loadFactors = async () => {
    if (!user) return;
    setLoading(true);
    const [orders, reviews, reports, warnings] = await Promise.all([
      supabase.from("orders").select("id, status").eq("seller_id", user.id),
      supabase.from("reviews").select("rating").eq("seller_id", user.id),
      supabase.from("seller_reports").select("id, status").eq("seller_id", user.id),
      supabase.from("warnings").select("id").eq("user_id", user.id),
    ]);

    const completedOrders = (orders.data ?? []).filter((o) => o.status === "paid").length;
    const positiveReviews = (reviews.data ?? []).filter((r) => r.rating >= 4).length;
    const negativeReviews = (reviews.data ?? []).filter((r) => r.rating <= 2).length;
    const reportCount = (reports.data ?? []).filter((r) => r.status !== "dismissed").length;
    const warningCount = (warnings.data ?? []).length;
    const ageDays = Math.floor((Date.now() - new Date(profile?.created_at ?? Date.now()).getTime()) / 86400000);

    const positive: Factor[] = [
      { label: "Verified identity", value: profile?.verification_status === "approved" ? "+20 pts" : "Not verified", icon: "shield-checkmark-outline", color: "#10B981", delta: profile?.verification_status === "approved" ? 20 : 0 },
      { label: "Completed orders", value: `${completedOrders} orders (+${Math.min(15, completedOrders * 2)} pts)`, icon: "bag-handle-outline", color: "#3B82F6", delta: Math.min(15, completedOrders * 2) },
      { label: "Positive reviews", value: `${positiveReviews} reviews (+${Math.min(10, positiveReviews)} pts)`, icon: "star-outline", color: "#F59E0B", delta: Math.min(10, positiveReviews) },
      { label: "Account age", value: `${Math.floor(ageDays / 30)} months (+${Math.min(10, Math.floor(ageDays / 30))} pts)`, icon: "time-outline", color: "#8B5CF6", delta: Math.min(10, Math.floor(ageDays / 30)) },
    ];

    const negative: Factor[] = [];
    if (reportCount > 0) negative.push({ label: "User reports", value: `${reportCount} reports (−${Math.min(25, reportCount * 5)} pts)`, icon: "flag-outline", color: "#EF4444", delta: -Math.min(25, reportCount * 5) });
    if (warningCount > 0) negative.push({ label: "Policy warnings", value: `${warningCount} warnings (−${Math.min(15, warningCount * 3)} pts)`, icon: "warning-outline", color: "#F59E0B", delta: -Math.min(15, warningCount * 3) });
    if (negativeReviews > 0) negative.push({ label: "Negative reviews", value: `${negativeReviews} reviews (−${Math.min(10, negativeReviews * 2)} pts)`, icon: "thumbs-down-outline", color: "#EF4444", delta: -Math.min(10, negativeReviews * 2) });
    if (profile?.is_suspended) negative.push({ label: "Active suspension", value: "−40 pts", icon: "ban-outline", color: "#EF4444", delta: -40 });

    setFactors({ positive, negative });
    setLoading(false);
  };

  const handleRecalculate = async () => {
    if (!user) return;
    setRecalculating(true);
    await supabase.functions.invoke("calculate-trust-score", { body: { user_id: user.id } });
    setRecalculating(false);
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { backgroundColor: colors.card, borderBottomColor: colors.border, paddingTop: insets.top + (Platform.OS === "web" ? 67 : 0) + 16 }]}>
        <Pressable onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={24} color={colors.foreground} />
        </Pressable>
        <Text style={[styles.headerTitle, { color: colors.foreground }]}>Trust Score</Text>
        <Pressable onPress={handleRecalculate} disabled={recalculating}>
          {recalculating ? <ActivityIndicator size="small" color={colors.primary} /> : <Ionicons name="refresh-outline" size={22} color={colors.primary} />}
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 40 }]}>
        {/* Score gauge */}
        <View style={[styles.scoreCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <ScoreGauge score={score} />
          <Text style={[styles.scoreSubtitle, { color: colors.mutedForeground }]}>Your Sellora Trust Score</Text>
          <View style={styles.levelRow}>
            {LEVEL_INFO.map((l) => (
              <View key={l.level} style={[styles.levelBadge, { backgroundColor: level >= l.level ? l.color + "20" : colors.muted, borderColor: level >= l.level ? l.color : "transparent", borderWidth: 1 }]}>
                <Ionicons name={l.icon as any} size={14} color={level >= l.level ? l.color : colors.mutedForeground} />
                <Text style={[styles.levelBadgeText, { color: level >= l.level ? l.color : colors.mutedForeground }]}>Level {l.level}</Text>
              </View>
            ))}
          </View>
        </View>

        {/* Current level */}
        {(() => {
          const info = LEVEL_INFO[level - 1];
          return (
            <View style={[styles.card, { backgroundColor: info.color + "15", borderColor: info.color + "40", borderWidth: 1 }]}>
              <View style={styles.levelInfoRow}>
                <Ionicons name={info.icon as any} size={24} color={info.color} />
                <View style={{ flex: 1 }}>
                  <Text style={[styles.cardTitle, { color: info.color }]}>Current: {info.label}</Text>
                  <Text style={[styles.cardBody, { color: colors.mutedForeground }]}>{info.desc}</Text>
                </View>
              </View>
              {level < 3 && (
                <Pressable style={[styles.upgradeBtn, { backgroundColor: info.color }]} onPress={() => router.push("/verify" as any)}>
                  <Text style={styles.upgradeBtnText}>Upgrade to Level {level + 1}</Text>
                </Pressable>
              )}
            </View>
          );
        })()}

        {/* Positive factors */}
        {loading ? (
          <ActivityIndicator color={colors.primary} style={{ marginTop: 20 }} />
        ) : (
          <>
            <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>Positive Factors</Text>
            <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
              {factors.positive.map((f, i) => (
                <View key={f.label} style={[styles.factorRow, i < factors.positive.length - 1 && { borderBottomWidth: 1, borderBottomColor: colors.border }]}>
                  <View style={[styles.factorIcon, { backgroundColor: f.color + "20" }]}>
                    <Ionicons name={f.icon as any} size={16} color={f.color} />
                  </View>
                  <Text style={[styles.factorLabel, { color: colors.foreground }]}>{f.label}</Text>
                  <Text style={[styles.factorValue, { color: f.delta > 0 ? "#10B981" : colors.mutedForeground }]}>{f.value.split("(")[1]?.replace(")", "") ?? (f.delta > 0 ? `+${f.delta}` : "—")}</Text>
                </View>
              ))}
            </View>

            {factors.negative.length > 0 && (
              <>
                <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>Negative Factors</Text>
                <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
                  {factors.negative.map((f, i) => (
                    <View key={f.label} style={[styles.factorRow, i < factors.negative.length - 1 && { borderBottomWidth: 1, borderBottomColor: colors.border }]}>
                      <View style={[styles.factorIcon, { backgroundColor: f.color + "20" }]}>
                        <Ionicons name={f.icon as any} size={16} color={f.color} />
                      </View>
                      <Text style={[styles.factorLabel, { color: colors.foreground }]}>{f.label}</Text>
                      <Text style={[styles.factorValue, { color: "#EF4444" }]}>{f.value.includes("−") ? f.value.split("(")[1]?.replace(")", "") : f.value}</Text>
                    </View>
                  ))}
                </View>
              </>
            )}

            <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>How to Improve</Text>
            <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
              {IMPROVE_TIPS.map((tip, i) => (
                <View key={i} style={[styles.tipRow, i < IMPROVE_TIPS.length - 1 && { borderBottomWidth: 1, borderBottomColor: colors.border }]}>
                  <Ionicons name={tip.icon as any} size={18} color={colors.primary} />
                  <Text style={[styles.tipText, { color: colors.foreground }]}>{tip.tip}</Text>
                </View>
              ))}
            </View>
          </>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { flexDirection: "row", alignItems: "center", paddingHorizontal: 16, paddingBottom: 16, gap: 12, borderBottomWidth: 1 },
  headerTitle: { flex: 1, fontFamily: "Inter_700Bold", fontSize: 20 },
  content: { padding: 16, gap: 16 },
  scoreCard: { borderRadius: 16, borderWidth: 1, padding: 24, alignItems: "center", gap: 12 },
  gaugeRing: { borderWidth: 12, alignItems: "center", justifyContent: "center" },
  gaugeInner: { borderWidth: 4, alignItems: "center", justifyContent: "center", gap: 2 },
  gaugeNumber: { fontFamily: "Inter_700Bold", fontSize: 38, lineHeight: 42 },
  gaugeLabel: { fontFamily: "Inter_600SemiBold", fontSize: 13 },
  gaugeFill: { height: 6 },
  scoreSubtitle: { fontFamily: "Inter_400Regular", fontSize: 14 },
  levelRow: { flexDirection: "row", gap: 8, flexWrap: "wrap", justifyContent: "center" },
  levelBadge: { flexDirection: "row", alignItems: "center", gap: 4, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 20 },
  levelBadgeText: { fontFamily: "Inter_600SemiBold", fontSize: 12 },
  card: { borderRadius: 14, borderWidth: 1, overflow: "hidden" },
  cardTitle: { fontFamily: "Inter_700Bold", fontSize: 15 },
  cardBody: { fontFamily: "Inter_400Regular", fontSize: 13, marginTop: 2 },
  levelInfoRow: { flexDirection: "row", alignItems: "flex-start", gap: 12, padding: 16 },
  upgradeBtn: { marginHorizontal: 16, marginBottom: 16, paddingVertical: 12, borderRadius: 12, alignItems: "center" },
  upgradeBtnText: { color: "#fff", fontFamily: "Inter_700Bold", fontSize: 15 },
  sectionLabel: { fontFamily: "Inter_500Medium", fontSize: 12, textTransform: "uppercase", letterSpacing: 0.8, marginLeft: 4 },
  factorRow: { flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 16, paddingVertical: 14 },
  factorIcon: { width: 32, height: 32, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  factorLabel: { flex: 1, fontFamily: "Inter_500Medium", fontSize: 14 },
  factorValue: { fontFamily: "Inter_600SemiBold", fontSize: 13 },
  tipRow: { flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 16, paddingVertical: 12 },
  tipText: { flex: 1, fontFamily: "Inter_400Regular", fontSize: 14, lineHeight: 20 },
});
