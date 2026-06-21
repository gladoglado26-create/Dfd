import { Ionicons } from "@expo/vector-icons";
import { Image } from "expo-image";
import { router } from "expo-router";
import React, { useCallback, useEffect, useState } from "react";
import {
  FlatList,
  Platform,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useAuth } from "@/contexts/AuthContext";
import { useColors } from "@/hooks/useColors";
import { Chat, supabase } from "@/lib/supabase";

function timeAgo(dateString: string): string {
  const diff = Date.now() - new Date(dateString).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "now";
  if (mins < 60) return `${mins}m`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h`;
  const days = Math.floor(hours / 24);
  return `${days}d`;
}

export default function InboxScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { user } = useAuth();

  const [chats, setChats] = useState<Chat[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchChats = useCallback(async () => {
    if (!user) { setLoading(false); return; }
    const { data } = await supabase
      .from("chats")
      .select("*, buyer:profiles!chats_buyer_id_fkey(*), seller:profiles!chats_seller_id_fkey(*), product:products(*)")
      .or(`buyer_id.eq.${user.id},seller_id.eq.${user.id}`)
      .order("last_message_at", { ascending: false });
    if (data) setChats(data as Chat[]);
    setLoading(false);
    setRefreshing(false);
  }, [user]);

  useEffect(() => {
    fetchChats();
    if (!user) return;
    const sub = supabase
      .channel("chats")
      .on("postgres_changes", { event: "*", schema: "public", table: "chats" }, fetchChats)
      .subscribe();
    return () => { sub.unsubscribe(); };
  }, [fetchChats, user]);

  if (!user) {
    return (
      <View style={[styles.container, styles.centered, { backgroundColor: colors.background }]}>
        <Ionicons name="chatbubbles-outline" size={56} color={colors.mutedForeground} />
        <Text style={[styles.emptyTitle, { color: colors.foreground }]}>Your messages</Text>
        <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>Sign in to view your conversations</Text>
        <Pressable style={[styles.btn, { backgroundColor: colors.primary }]} onPress={() => router.push("/(auth)/login")}>
          <Text style={styles.btnText}>Sign In</Text>
        </Pressable>
      </View>
    );
  }

  const getOtherUser = (chat: Chat) =>
    chat.buyer_id === user.id ? (chat.seller as any) : (chat.buyer as any);

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { backgroundColor: colors.card, borderBottomColor: colors.border, paddingTop: insets.top + (Platform.OS === "web" ? 67 : 0) + 16 }]}>
        <Text style={[styles.headerTitle, { color: colors.foreground }]}>Inbox</Text>
        <Text style={[styles.headerSub, { color: colors.mutedForeground }]}>{chats.length} conversation{chats.length !== 1 ? "s" : ""}</Text>
      </View>

      {chats.length === 0 && !loading ? (
        <View style={styles.centered}>
          <Ionicons name="chatbubbles-outline" size={56} color={colors.mutedForeground} />
          <Text style={[styles.emptyTitle, { color: colors.foreground }]}>No messages yet</Text>
          <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>Message a seller on any listing to start chatting</Text>
        </View>
      ) : (
        <FlatList
          data={chats}
          keyExtractor={(c) => c.id}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); fetchChats(); }} tintColor={colors.primary} />}
          contentContainerStyle={{ paddingBottom: insets.bottom + 100 }}
          renderItem={({ item }) => {
            const other = getOtherUser(item);
            const product = item.product as any;
            return (
              <Pressable
                style={({ pressed }) => [
                  styles.chatItem,
                  { borderBottomColor: colors.border, backgroundColor: pressed ? colors.muted : "transparent" },
                ]}
                onPress={() => router.push({ pathname: "/chat/[id]", params: { id: item.id } })}
              >
                <View style={[styles.avatar, { backgroundColor: colors.primary }]}>
                  {other?.avatar_url ? (
                    <Image source={{ uri: other.avatar_url }} style={{ width: 50, height: 50 }} contentFit="cover" />
                  ) : (
                    <Text style={styles.avatarLetter}>{other?.display_name?.charAt(0) ?? "?"}</Text>
                  )}
                </View>
                <View style={{ flex: 1 }}>
                  <View style={styles.chatTopRow}>
                    <Text style={[styles.chatName, { color: colors.foreground }]} numberOfLines={1}>{other?.display_name ?? "User"}</Text>
                    {item.last_message_at && <Text style={[styles.chatTime, { color: colors.mutedForeground }]}>{timeAgo(item.last_message_at)}</Text>}
                  </View>
                  {product && <Text style={[styles.productRef, { color: colors.primary }]} numberOfLines={1}>{product.title}</Text>}
                  <Text style={[styles.lastMsg, { color: colors.mutedForeground }]} numberOfLines={1}>{item.last_message ?? "No messages yet"}</Text>
                </View>
                {(item.unread_count ?? 0) > 0 && (
                  <View style={[styles.unreadBadge, { backgroundColor: colors.primary }]}>
                    <Text style={styles.unreadText}>{item.unread_count}</Text>
                  </View>
                )}
              </Pressable>
            );
          }}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  centered: { flex: 1, alignItems: "center", justifyContent: "center", gap: 12, padding: 32 },
  header: { paddingHorizontal: 20, paddingBottom: 16, borderBottomWidth: 1 },
  headerTitle: { fontFamily: "Inter_700Bold", fontSize: 24 },
  headerSub: { fontFamily: "Inter_400Regular", fontSize: 13, marginTop: 2 },
  chatItem: { flexDirection: "row", alignItems: "center", paddingHorizontal: 16, paddingVertical: 14, borderBottomWidth: 1, gap: 12 },
  avatar: { width: 50, height: 50, borderRadius: 25, alignItems: "center", justifyContent: "center", overflow: "hidden" },
  avatarLetter: { color: "#fff", fontFamily: "Inter_700Bold", fontSize: 20 },
  chatTopRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 2 },
  chatName: { fontFamily: "Inter_600SemiBold", fontSize: 15, flex: 1 },
  chatTime: { fontFamily: "Inter_400Regular", fontSize: 12 },
  productRef: { fontFamily: "Inter_500Medium", fontSize: 12, marginBottom: 2 },
  lastMsg: { fontFamily: "Inter_400Regular", fontSize: 13 },
  unreadBadge: { width: 22, height: 22, borderRadius: 11, alignItems: "center", justifyContent: "center" },
  unreadText: { color: "#fff", fontFamily: "Inter_700Bold", fontSize: 11 },
  emptyTitle: { fontFamily: "Inter_700Bold", fontSize: 20, textAlign: "center" },
  emptyText: { fontFamily: "Inter_400Regular", fontSize: 14, textAlign: "center", lineHeight: 20 },
  btn: { paddingHorizontal: 28, paddingVertical: 13, borderRadius: 14 },
  btnText: { color: "#fff", fontFamily: "Inter_700Bold", fontSize: 15 },
});
