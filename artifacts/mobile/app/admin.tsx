import { Ionicons } from "@expo/vector-icons";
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
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useAuth } from "@/contexts/AuthContext";
import { useColors } from "@/hooks/useColors";
import { supabase } from "@/lib/supabase";

type KycItem = { id: string; user_id: string; document_type: string; status: string; submitted_at: string; profile?: { display_name: string; email: string } };
type AppealItem = { id: string; user_id: string; appeal_text: string; status: string; created_at: string; profile?: { display_name: string } };
type ReportItem = { id: string; reporter_id: string; seller_id: string; reason: string; status: string; created_at: string; seller?: { display_name: string }; reporter?: { display_name: string } };
type UserItem = { id: string; display_name: string; email: string; is_suspended: boolean; trust_score: number; risk_score: number; verification_status: string };

type Tab = "kyc" | "appeals" | "reports" | "users";

export default function AdminScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { user, profile } = useAuth();
  const [tab, setTab] = useState<Tab>("kyc");
  const [loading, setLoading] = useState(false);
  const [kyc, setKyc] = useState<KycItem[]>([]);
  const [appeals, setAppeals] = useState<AppealItem[]>([]);
  const [reports, setReports] = useState<ReportItem[]>([]);
  const [users, setUsers] = useState<UserItem[]>([]);

  useEffect(() => {
    if (!profile?.is_admin) return;
    loadTab(tab);
  }, [tab, profile]);

  const loadTab = async (t: Tab) => {
    setLoading(true);
    if (t === "kyc") {
      const { data } = await supabase
        .from("verification_requests")
        .select("*, profile:profiles(display_name, email)")
        .eq("status", "pending")
        .order("created_at", { ascending: true })
        .limit(50);
      setKyc((data as any) ?? []);
    } else if (t === "appeals") {
      const { data } = await supabase
        .from("suspension_appeals")
        .select("*, profile:profiles!suspension_appeals_user_id_fkey(display_name)")
        .in("status", ["pending", "under_review", "more_info"])
        .order("created_at", { ascending: true })
        .limit(50);
      setAppeals((data as any) ?? []);
    } else if (t === "reports") {
      const { data } = await supabase
        .from("seller_reports")
        .select("*, seller:profiles!seller_reports_seller_id_fkey(display_name), reporter:profiles!seller_reports_reporter_id_fkey(display_name)")
        .eq("status", "pending")
        .order("created_at", { ascending: false })
        .limit(50);
      setReports((data as any) ?? []);
    } else if (t === "users") {
      const { data } = await supabase
        .from("profiles")
        .select("id, display_name, email, is_suspended, trust_score, risk_score, verification_status")
        .order("risk_score", { ascending: false })
        .limit(50);
      setUsers((data as any) ?? []);
    }
    setLoading(false);
  };

  const logAdminAction = async (action: string, targetUserId: string, details: object) => {
    try {
      await supabase.from("audit_logs").insert({
        admin_id: user?.id,
        action,
        target_user_id: targetUserId,
        details,
      });
    } catch { /* non-critical audit log */ }
  };

  const approveKyc = async (item: KycItem) => {
    await supabase.from("verification_requests").update({ status: "approved", reviewed_at: new Date().toISOString() }).eq("id", item.id);
    await supabase.from("profiles").update({ verification_status: "approved", is_verified: true, verification_level: 2 }).eq("id", item.user_id);
    await supabase.functions.invoke("calculate-trust-score", { body: { user_id: item.user_id } });
    await supabase.functions.invoke("send-push", { body: { user_id: item.user_id, title: "✅ Identity Verified!", body: "Your KYC verification has been approved. You now have a verified badge." } });
    await logAdminAction("kyc_approved", item.user_id, { kyc_id: item.id });
    setKyc((prev) => prev.filter((k) => k.id !== item.id));
    Alert.alert("Approved", `${item.profile?.display_name} has been verified.`);
  };

  const rejectKyc = async (item: KycItem) => {
    Alert.prompt?.("Rejection Reason", "Enter reason for rejection:", async (reason) => {
      if (!reason) return;
      await supabase.from("verification_requests").update({ status: "rejected", rejection_reason: reason, reviewed_at: new Date().toISOString() }).eq("id", item.id);
      await supabase.from("profiles").update({ verification_status: "rejected" }).eq("id", item.user_id);
      await supabase.functions.invoke("send-push", { body: { user_id: item.user_id, title: "❌ Verification Rejected", body: `Your KYC was rejected: ${reason}` } });
      await logAdminAction("kyc_rejected", item.user_id, { kyc_id: item.id, reason });
      setKyc((prev) => prev.filter((k) => k.id !== item.id));
    });
    if (!Alert.prompt) {
      await supabase.from("verification_requests").update({ status: "rejected", reviewed_at: new Date().toISOString() }).eq("id", item.id);
      await supabase.from("profiles").update({ verification_status: "rejected" }).eq("id", item.user_id);
      setKyc((prev) => prev.filter((k) => k.id !== item.id));
    }
  };

  const approveAppeal = async (item: AppealItem) => {
    await supabase.from("suspension_appeals").update({ status: "approved", reviewed_at: new Date().toISOString() }).eq("id", item.id);
    await supabase.from("profiles").update({ is_suspended: false, suspension_reason: null, suspension_expires_at: null, risk_score: 20 }).eq("id", item.user_id);
    await supabase.functions.invoke("calculate-trust-score", { body: { user_id: item.user_id } });
    await supabase.functions.invoke("send-push", { body: { user_id: item.user_id, title: "✅ Appeal Approved", body: "Your appeal was successful. Your account has been restored." } });
    await logAdminAction("appeal_approved", item.user_id, { appeal_id: item.id });
    setAppeals((prev) => prev.filter((a) => a.id !== item.id));
    Alert.alert("Approved", "Account restored.");
  };

  const rejectAppeal = async (item: AppealItem) => {
    await supabase.from("suspension_appeals").update({ status: "rejected", reviewed_at: new Date().toISOString() }).eq("id", item.id);
    await supabase.functions.invoke("send-push", { body: { user_id: item.user_id, title: "❌ Appeal Rejected", body: "Your appeal was not successful. The suspension remains active." } });
    await logAdminAction("appeal_rejected", item.user_id, { appeal_id: item.id });
    setAppeals((prev) => prev.filter((a) => a.id !== item.id));
  };

  const suspendUser = async (u: UserItem) => {
    Alert.alert("Suspend User", `Suspend ${u.display_name} for 3 days?`, [
      {
        text: "Suspend", style: "destructive", onPress: async () => {
          await supabase.from("profiles").update({
            is_suspended: true,
            suspension_reason: "Suspended by admin after review.",
            suspension_expires_at: new Date(Date.now() + 3 * 86400000).toISOString(),
          }).eq("id", u.id);
          await supabase.functions.invoke("send-push", { body: { user_id: u.id, title: "⚠️ Account Suspended", body: "Your account has been suspended for 3 days." } });
          await logAdminAction("user_suspended", u.id, { duration: "3d" });
          loadTab("users");
        },
      },
      { text: "Cancel", style: "cancel" },
    ]);
  };

  const restoreUser = async (u: UserItem) => {
    await supabase.from("profiles").update({ is_suspended: false, suspension_reason: null, suspension_expires_at: null }).eq("id", u.id);
    await logAdminAction("user_restored", u.id, {});
    loadTab("users");
  };

  const dismissReport = async (item: ReportItem) => {
    await supabase.from("seller_reports").update({ status: "dismissed" }).eq("id", item.id);
    setReports((prev) => prev.filter((r) => r.id !== item.id));
  };

  if (!profile?.is_admin) {
    return (
      <View style={[styles.container, styles.centered, { backgroundColor: colors.background }]}>
        <Ionicons name="lock-closed-outline" size={56} color={colors.mutedForeground} />
        <Text style={[styles.emptyTitle, { color: colors.foreground }]}>Admin Access Only</Text>
        <Text style={[styles.emptyBody, { color: colors.mutedForeground }]}>You don't have permission to access this panel.</Text>
        <Pressable style={[styles.primaryBtn, { backgroundColor: colors.primary }]} onPress={() => router.back()}>
          <Text style={styles.primaryBtnText}>Go Back</Text>
        </Pressable>
      </View>
    );
  }

  const TABS: { key: Tab; label: string; icon: string }[] = [
    { key: "kyc", label: "KYC", icon: "shield-checkmark-outline" },
    { key: "appeals", label: "Appeals", icon: "document-text-outline" },
    { key: "reports", label: "Reports", icon: "flag-outline" },
    { key: "users", label: "Users", icon: "people-outline" },
  ];

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { backgroundColor: colors.card, borderBottomColor: colors.border, paddingTop: insets.top + (Platform.OS === "web" ? 67 : 0) + 16 }]}>
        <Pressable onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={24} color={colors.foreground} />
        </Pressable>
        <Text style={[styles.headerTitle, { color: colors.foreground }]}>Admin Panel</Text>
        <View style={[styles.adminBadge, { backgroundColor: "#FF6B0020" }]}>
          <Text style={styles.adminBadgeText}>ADMIN</Text>
        </View>
      </View>

      {/* Tabs */}
      <View style={[styles.tabBar, { backgroundColor: colors.card, borderBottomColor: colors.border }]}>
        {TABS.map((t) => (
          <Pressable key={t.key} style={[styles.tabItem, tab === t.key && { borderBottomColor: colors.primary, borderBottomWidth: 2 }]} onPress={() => setTab(t.key)}>
            <Ionicons name={t.icon as any} size={16} color={tab === t.key ? colors.primary : colors.mutedForeground} />
            <Text style={[styles.tabLabel, { color: tab === t.key ? colors.primary : colors.mutedForeground }]}>{t.label}</Text>
          </Pressable>
        ))}
      </View>

      {loading ? (
        <View style={styles.centered}><ActivityIndicator color={colors.primary} /></View>
      ) : (
        <ScrollView contentContainerStyle={[styles.list, { paddingBottom: insets.bottom + 40 }]}>
          {tab === "kyc" && (
            kyc.length === 0 ? <EmptyState icon="shield-checkmark-outline" message="No pending KYC submissions" colors={colors} /> :
            kyc.map((item) => (
              <View key={item.id} style={[styles.itemCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
                <View style={styles.itemHeader}>
                  <View style={[styles.avatar, { backgroundColor: colors.primary }]}>
                    <Text style={styles.avatarText}>{item.profile?.display_name?.[0]?.toUpperCase() ?? "?"}</Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.itemName, { color: colors.foreground }]}>{item.profile?.display_name ?? "Unknown"}</Text>
                    <Text style={[styles.itemSub, { color: colors.mutedForeground }]}>{item.document_type.replace("_", " ")} · {new Date(item.submitted_at).toLocaleDateString()}</Text>
                  </View>
                  <StatusPill status={item.status} />
                </View>
                <View style={styles.actionRow}>
                  <ActionBtn label="Approve" color="#10B981" onPress={() => approveKyc(item)} />
                  <ActionBtn label="Reject" color="#EF4444" onPress={() => rejectKyc(item)} />
                </View>
              </View>
            ))
          )}

          {tab === "appeals" && (
            appeals.length === 0 ? <EmptyState icon="document-text-outline" message="No pending appeals" colors={colors} /> :
            appeals.map((item) => (
              <View key={item.id} style={[styles.itemCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
                <View style={styles.itemHeader}>
                  <View style={[styles.avatar, { backgroundColor: "#EF4444" }]}>
                    <Text style={styles.avatarText}>{(item.profile as any)?.display_name?.[0]?.toUpperCase() ?? "?"}</Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.itemName, { color: colors.foreground }]}>{(item.profile as any)?.display_name ?? "Unknown"}</Text>
                    <Text style={[styles.itemSub, { color: colors.mutedForeground }]}>{new Date(item.created_at).toLocaleDateString()}</Text>
                  </View>
                  <StatusPill status={item.status} />
                </View>
                <Text style={[styles.appealText, { color: colors.mutedForeground }]} numberOfLines={3}>{item.appeal_text}</Text>
                <View style={styles.actionRow}>
                  <ActionBtn label="Approve" color="#10B981" onPress={() => approveAppeal(item)} />
                  <ActionBtn label="Reject" color="#EF4444" onPress={() => rejectAppeal(item)} />
                  <ActionBtn label="Need Info" color="#F59E0B" onPress={async () => {
                    await supabase.from("suspension_appeals").update({ status: "more_info" }).eq("id", item.id);
                    setAppeals((prev) => prev.map((a) => a.id === item.id ? { ...a, status: "more_info" } : a));
                  }} />
                </View>
              </View>
            ))
          )}

          {tab === "reports" && (
            reports.length === 0 ? <EmptyState icon="flag-outline" message="No pending reports" colors={colors} /> :
            reports.map((item) => (
              <View key={item.id} style={[styles.itemCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
                <View style={styles.itemHeader}>
                  <View style={[styles.avatar, { backgroundColor: "#F59E0B" }]}>
                    <Ionicons name="flag" size={16} color="#fff" />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.itemName, { color: colors.foreground }]}>Report: {(item.seller as any)?.display_name ?? "Unknown"}</Text>
                    <Text style={[styles.itemSub, { color: colors.mutedForeground }]}>By: {(item.reporter as any)?.display_name ?? "?"} · {item.reason}</Text>
                  </View>
                </View>
                <View style={styles.actionRow}>
                  <ActionBtn label="Suspend Seller" color="#EF4444" onPress={() => suspendUser({ id: item.seller_id, display_name: (item.seller as any)?.display_name ?? "User", email: "", is_suspended: false, trust_score: 50, risk_score: 0, verification_status: "none" })} />
                  <ActionBtn label="Dismiss" color="#6B7280" onPress={() => dismissReport(item)} />
                </View>
              </View>
            ))
          )}

          {tab === "users" && (
            users.length === 0 ? <EmptyState icon="people-outline" message="No users found" colors={colors} /> :
            users.map((u) => (
              <View key={u.id} style={[styles.itemCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
                <View style={styles.itemHeader}>
                  <View style={[styles.avatar, { backgroundColor: u.is_suspended ? "#EF4444" : u.risk_score > 60 ? "#F59E0B" : colors.primary }]}>
                    <Text style={styles.avatarText}>{u.display_name?.[0]?.toUpperCase() ?? "?"}</Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.itemName, { color: colors.foreground }]}>{u.display_name}</Text>
                    <Text style={[styles.itemSub, { color: colors.mutedForeground }]}>Trust: {u.trust_score ?? 50} · Risk: {u.risk_score ?? 0} · {u.verification_status}</Text>
                  </View>
                  {u.is_suspended && <StatusPill status="suspended" />}
                </View>
                <View style={styles.actionRow}>
                  {u.is_suspended
                    ? <ActionBtn label="Restore" color="#10B981" onPress={() => restoreUser(u)} />
                    : <ActionBtn label="Suspend" color="#EF4444" onPress={() => suspendUser(u)} />
                  }
                </View>
              </View>
            ))
          )}
        </ScrollView>
      )}
    </View>
  );
}

function StatusPill({ status }: { status: string }) {
  const config: Record<string, { color: string; label: string }> = {
    pending: { color: "#6B7280", label: "Pending" },
    under_review: { color: "#3B82F6", label: "In Review" },
    approved: { color: "#10B981", label: "Approved" },
    rejected: { color: "#EF4444", label: "Rejected" },
    more_info: { color: "#F59E0B", label: "Need Info" },
    suspended: { color: "#EF4444", label: "Suspended" },
  };
  const c = config[status] ?? { color: "#6B7280", label: status };
  return (
    <View style={{ backgroundColor: c.color + "20", paddingHorizontal: 8, paddingVertical: 3, borderRadius: 10 }}>
      <Text style={{ color: c.color, fontFamily: "Inter_600SemiBold", fontSize: 11 }}>{c.label}</Text>
    </View>
  );
}

function ActionBtn({ label, color, onPress }: { label: string; color: string; onPress: () => void }) {
  return (
    <Pressable
      style={({ pressed }) => ({ backgroundColor: color + "18", borderColor: color + "60", borderWidth: 1, borderRadius: 10, paddingHorizontal: 14, paddingVertical: 8, opacity: pressed ? 0.8 : 1 })}
      onPress={onPress}
    >
      <Text style={{ color, fontFamily: "Inter_600SemiBold", fontSize: 13 }}>{label}</Text>
    </Pressable>
  );
}

function EmptyState({ icon, message, colors }: { icon: string; message: string; colors: any }) {
  return (
    <View style={{ alignItems: "center", justifyContent: "center", gap: 12, paddingVertical: 60 }}>
      <Ionicons name={icon as any} size={48} color={colors.mutedForeground} />
      <Text style={{ color: colors.mutedForeground, fontFamily: "Inter_400Regular", fontSize: 15 }}>{message}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  centered: { flex: 1, alignItems: "center", justifyContent: "center", gap: 16, padding: 32 },
  header: { flexDirection: "row", alignItems: "center", paddingHorizontal: 16, paddingBottom: 16, gap: 12, borderBottomWidth: 1 },
  headerTitle: { flex: 1, fontFamily: "Inter_700Bold", fontSize: 20 },
  adminBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8 },
  adminBadgeText: { color: "#FF6B00", fontFamily: "Inter_700Bold", fontSize: 11, letterSpacing: 1 },
  tabBar: { flexDirection: "row", borderBottomWidth: 1 },
  tabItem: { flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, paddingVertical: 12 },
  tabLabel: { fontFamily: "Inter_600SemiBold", fontSize: 13 },
  list: { padding: 16, gap: 12 },
  itemCard: { borderRadius: 14, borderWidth: 1, padding: 14, gap: 10 },
  itemHeader: { flexDirection: "row", alignItems: "center", gap: 12 },
  avatar: { width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center" },
  avatarText: { color: "#fff", fontFamily: "Inter_700Bold", fontSize: 16 },
  itemName: { fontFamily: "Inter_600SemiBold", fontSize: 14 },
  itemSub: { fontFamily: "Inter_400Regular", fontSize: 12, marginTop: 1 },
  appealText: { fontFamily: "Inter_400Regular", fontSize: 13, lineHeight: 19 },
  actionRow: { flexDirection: "row", gap: 8, flexWrap: "wrap" },
  emptyTitle: { fontFamily: "Inter_700Bold", fontSize: 20, textAlign: "center" },
  emptyBody: { fontFamily: "Inter_400Regular", fontSize: 14, textAlign: "center", lineHeight: 22 },
  primaryBtn: { height: 48, borderRadius: 14, alignItems: "center", justifyContent: "center", paddingHorizontal: 32 },
  primaryBtnText: { color: "#fff", fontFamily: "Inter_700Bold", fontSize: 15 },
});
