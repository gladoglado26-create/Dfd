import { Ionicons } from "@expo/vector-icons";
import { Image } from "expo-image";
import { router, useLocalSearchParams } from "expo-router";
import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  Alert,
  FlatList,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { KeyboardAvoidingView } from "react-native-keyboard-controller";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useAuth } from "@/contexts/AuthContext";
import { useColors } from "@/hooks/useColors";
import { Chat, ChatMessage, supabase } from "@/lib/supabase";
import { monitorMessage, sendPushNotification } from "@/lib/notifications";

type Warning = { id: string; reason: string; type: string; created_at: string };

const SHORTCUTS = [
  "Is this still available?",
  "What is your best price?",
  "Can you deliver?",
  "I am interested, let us meet.",
  "Can I see more photos?",
];

export default function ChatDetailScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { id: chatId, productId } = useLocalSearchParams<{ id: string; productId?: string }>();
  const { user } = useAuth();

  const [chat, setChat] = useState<Chat | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [warning, setWarning] = useState<Warning | null>(null);
  const [showShortcuts, setShowShortcuts] = useState(true);
  const flatRef = useRef<FlatList>(null);

  const fetchChat = useCallback(async () => {
    if (!chatId) return;
    const { data } = await supabase
      .from("chats")
      .select("*, buyer:profiles!chats_buyer_id_fkey(*), seller:profiles!chats_seller_id_fkey(*), product:products(*)")
      .eq("id", chatId)
      .single();
    if (data) setChat(data as Chat);
  }, [chatId]);

  const fetchMessages = useCallback(async () => {
    if (!chatId) return;
    const { data } = await supabase
      .from("chat_messages")
      .select("*")
      .eq("chat_id", chatId)
      .order("created_at", { ascending: false });
    if (data) {
      setMessages(data as ChatMessage[]);
      if (data.length > 0) setShowShortcuts(false);
    }
  }, [chatId]);

  useEffect(() => {
    fetchChat();
    fetchMessages();

    const sub = supabase
      .channel(`chat-${chatId}`)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "chat_messages", filter: `chat_id=eq.${chatId}` }, (payload) => {
        setMessages((prev) => [payload.new as ChatMessage, ...prev]);
        setShowShortcuts(false);
      })
      .subscribe();

    const warnSub = supabase
      .channel(`warnings-${user?.id}`)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "warnings", filter: `user_id=eq.${user?.id}` }, (payload) => {
        setWarning(payload.new as Warning);
      })
      .subscribe();

    return () => { sub.unsubscribe(); warnSub.unsubscribe(); };
  }, [chatId, fetchChat, fetchMessages, user?.id]);

  const sendMessage = async (text?: string) => {
    const content = (text ?? input).trim();
    if (!content || !user || !chatId) return;
    if (!text) setInput("");
    setSending(true);
    setShowShortcuts(false);

    const { data: msg } = await supabase.from("chat_messages").insert({
      chat_id: chatId,
      sender_id: user.id,
      content,
      message_type: "text",
      is_read: false,
    }).select().single();

    await supabase.from("chats").update({
      last_message: content,
      last_message_at: new Date().toISOString(),
    }).eq("id", chatId);

    setSending(false);

    if (msg) {
      monitorMessage(msg.id, chatId, user.id, content);
    }

    const other = getOtherUser();
    if (other?.id) {
      sendPushNotification(other.id, `New message from ${user.email?.split("@")[0] ?? "Someone"}`, content, {
        type: "message",
        chat_id: chatId,
      });
    }
  };

  const handleBlock = async () => {
    const other = getOtherUser();
    if (!other || !user) return;
    await supabase.from("blocked_users").upsert({ user_id: user.id, blocked_user_id: other.id }, { onConflict: "user_id,blocked_user_id" });
    Alert.alert("Blocked", `${other.display_name} has been blocked. They can no longer message you.`);
  };

  const handleReportUser = async () => {
    const other = getOtherUser();
    if (!other || !user) return;
    Alert.alert("Report User", "Why are you reporting this user?", [
      { text: "Scam or fraud", onPress: () => submitSellerReport(other.id, "scam") },
      { text: "Harassment", onPress: () => submitSellerReport(other.id, "harassment") },
      { text: "Spam", onPress: () => submitSellerReport(other.id, "spam") },
      { text: "Cancel", style: "cancel" },
    ]);
  };

  const submitSellerReport = async (sellerId: string, reason: string) => {
    if (!user) return;
    await supabase.from("seller_reports").upsert(
      { reporter_id: user.id, seller_id: sellerId, reason, status: "pending" },
      { onConflict: "reporter_id,seller_id" }
    );

    const { count } = await supabase.from("seller_reports").select("id", { count: "exact", head: true }).eq("seller_id", sellerId);
    if ((count ?? 0) >= 5) {
      const suspendUntil = new Date();
      suspendUntil.setDate(suspendUntil.getDate() + 30);
      await supabase.from("profiles").update({
        is_suspended: true,
        suspension_reason: "Auto-suspended: reported by 5 or more verified users",
        suspension_expires_at: suspendUntil.toISOString(),
      }).eq("id", sellerId);
    }

    Alert.alert("Reported", "Thank you. Our team will review this report.");
  };

  const handleDeleteChat = () => {
    Alert.alert("Delete Chat", "Delete all messages in this conversation?", [
      {
        text: "Delete", style: "destructive", onPress: async () => {
          await supabase.from("chat_messages").delete().eq("chat_id", chatId!);
          await supabase.from("chats").delete().eq("id", chatId!);
          router.back();
        }
      },
      { text: "Cancel", style: "cancel" },
    ]);
  };

  const getOtherUser = () => {
    if (!chat || !user) return null;
    return chat.buyer_id === user.id ? (chat.seller as any) : (chat.buyer as any);
  };

  const other = getOtherUser();
  const product = chat?.product as any;

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { backgroundColor: colors.card, borderBottomColor: colors.border, paddingTop: insets.top + (Platform.OS === "web" ? 67 : 0) + 8 }]}>
        <Pressable onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={24} color={colors.foreground} />
        </Pressable>
        <View style={[styles.headerAvatar, { backgroundColor: colors.primary }]}>
          {other?.avatar_url ? (
            <Image source={{ uri: other.avatar_url }} style={{ width: 36, height: 36 }} contentFit="cover" />
          ) : (
            <Text style={styles.avatarLetter}>{other?.display_name?.charAt(0) ?? "?"}</Text>
          )}
        </View>
        <View style={{ flex: 1 }}>
          <Text style={[styles.headerName, { color: colors.foreground }]} numberOfLines={1}>{other?.display_name ?? "User"}</Text>
          {product && <Text style={[styles.headerProduct, { color: colors.primary }]} numberOfLines={1}>{product.title}</Text>}
        </View>
        <Pressable
          onPress={() => Alert.alert("Options", undefined, [
            { text: "Block User", style: "destructive", onPress: handleBlock },
            { text: "Report User", onPress: handleReportUser },
            { text: "Delete Chat", style: "destructive", onPress: handleDeleteChat },
            { text: "Cancel", style: "cancel" },
          ])}
        >
          <Ionicons name="ellipsis-vertical" size={22} color={colors.foreground} />
        </Pressable>
      </View>

      {product && (
        <Pressable
          style={[styles.productBar, { backgroundColor: colors.accent, borderBottomColor: colors.border }]}
          onPress={() => router.push({ pathname: "/product/[id]", params: { id: product.id } })}
        >
          {product.images?.[0] && (
            <Image source={{ uri: product.images[0] }} style={styles.productThumb} contentFit="cover" />
          )}
          <View style={{ flex: 1 }}>
            <Text style={[styles.productTitle, { color: colors.foreground }]} numberOfLines={1}>{product.title}</Text>
            <Text style={[styles.productPrice, { color: colors.primary }]}>${product.price}</Text>
          </View>
          <Ionicons name="chevron-forward" size={16} color={colors.mutedForeground} />
        </Pressable>
      )}

      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={{ flex: 1 }} keyboardVerticalOffset={0}>
        <FlatList
          ref={flatRef}
          data={messages}
          keyExtractor={(m) => m.id}
          inverted
          contentContainerStyle={{ padding: 12, gap: 8 }}
          keyboardDismissMode="interactive"
          keyboardShouldPersistTaps="handled"
          renderItem={({ item }) => {
            const isMe = item.sender_id === user?.id;
            return (
              <View style={[styles.bubble, isMe ? styles.bubbleRight : styles.bubbleLeft]}>
                <View style={[styles.bubbleBg, { backgroundColor: isMe ? colors.primary : colors.card, borderColor: colors.border }]}>
                  <Text style={[styles.bubbleText, { color: isMe ? "#fff" : colors.foreground }]}>{item.content}</Text>
                  <View style={styles.bubbleMeta}>
                    <Text style={[styles.bubbleTime, { color: isMe ? "rgba(255,255,255,0.7)" : colors.mutedForeground }]}>
                      {new Date(item.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                    </Text>
                    {isMe && <Ionicons name={item.is_read ? "checkmark-done" : "checkmark"} size={12} color="rgba(255,255,255,0.7)" />}
                  </View>
                </View>
              </View>
            );
          }}
          ListEmptyComponent={
            <View style={styles.emptyChat}>
              <Ionicons name="chatbubbles-outline" size={40} color={colors.mutedForeground} />
              <Text style={[styles.emptyChatText, { color: colors.mutedForeground }]}>Start the conversation</Text>
            </View>
          }
        />

        {showShortcuts && (
          <FlatList
            horizontal
            data={SHORTCUTS}
            keyExtractor={(s) => s}
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ padding: 8, gap: 8 }}
            renderItem={({ item }) => (
              <Pressable
                style={[styles.shortcut, { backgroundColor: colors.accent, borderColor: colors.primary }]}
                onPress={() => sendMessage(item)}
              >
                <Text style={[styles.shortcutText, { color: colors.primary }]}>{item}</Text>
              </Pressable>
            )}
          />
        )}

        <View style={[styles.inputBar, { backgroundColor: colors.card, borderTopColor: colors.border, paddingBottom: insets.bottom + (Platform.OS === "web" ? 34 : 0) + 8 }]}>
          <TextInput
            style={[styles.textInput, { backgroundColor: colors.input, borderColor: colors.border, color: colors.foreground }]}
            value={input}
            onChangeText={setInput}
            placeholder="Type a message..."
            placeholderTextColor={colors.mutedForeground}
            multiline
          />
          <Pressable
            style={[styles.sendBtn, { backgroundColor: input.trim() ? colors.primary : colors.muted }]}
            onPress={() => sendMessage()}
            disabled={!input.trim() || sending}
          >
            <Ionicons name="send" size={20} color={input.trim() ? "#fff" : colors.mutedForeground} />
          </Pressable>
        </View>
      </KeyboardAvoidingView>

      <Modal visible={!!warning} transparent animationType="slide" onRequestClose={() => setWarning(null)}>
        <View style={styles.warningOverlay}>
          <View style={[styles.warningCard, { backgroundColor: colors.card }]}>
            <View style={styles.warningHeader}>
              <Ionicons name="warning-outline" size={28} color="#F59E0B" />
              <Text style={[styles.warningTitle, { color: colors.foreground }]}>Message Policy Warning</Text>
            </View>
            <Text style={[styles.warningBody, { color: colors.mutedForeground }]}>
              {warning?.type === "phone_number" && "Sharing phone numbers in chat violates our policy. Use the platform for all communications to stay protected."}
              {warning?.type === "external_link" && "Sharing external links is not allowed. Keep all communication on Sellora for your safety."}
              {warning?.type === "money_request" && "Requesting payments outside the platform is not allowed. Use Sellora's secure payment system."}
              {warning?.type === "spam" && "Spam messages are not allowed on Sellora. Please keep conversations relevant and genuine."}
              {warning?.type === "scam" && "Potential scam pattern detected. Continued violations will result in account suspension."}
              {!["phone_number", "external_link", "money_request", "spam", "scam"].includes(warning?.type ?? "") && warning?.reason}
            </Text>
            <Text style={[styles.warningCount, { color: colors.mutedForeground }]}>
              Repeated violations may result in account suspension.
            </Text>
            <Pressable
              style={[styles.warningBtn, { backgroundColor: "#F59E0B" }]}
              onPress={() => setWarning(null)}
            >
              <Text style={styles.warningBtnText}>I Understand</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { flexDirection: "row", alignItems: "center", paddingHorizontal: 16, paddingBottom: 12, gap: 10, borderBottomWidth: 1 },
  headerAvatar: { width: 36, height: 36, borderRadius: 18, alignItems: "center", justifyContent: "center", overflow: "hidden" },
  avatarLetter: { color: "#fff", fontFamily: "Inter_700Bold", fontSize: 15 },
  headerName: { fontFamily: "Inter_600SemiBold", fontSize: 15 },
  headerProduct: { fontFamily: "Inter_400Regular", fontSize: 12 },
  productBar: { flexDirection: "row", alignItems: "center", padding: 10, gap: 10, borderBottomWidth: 1 },
  productThumb: { width: 40, height: 40, borderRadius: 8 },
  productTitle: { fontFamily: "Inter_500Medium", fontSize: 13 },
  productPrice: { fontFamily: "Inter_700Bold", fontSize: 13 },
  bubble: { maxWidth: "80%" },
  bubbleLeft: { alignSelf: "flex-start" },
  bubbleRight: { alignSelf: "flex-end" },
  bubbleBg: { padding: 12, borderRadius: 16, borderWidth: 1 },
  bubbleText: { fontFamily: "Inter_400Regular", fontSize: 15, lineHeight: 21 },
  bubbleMeta: { flexDirection: "row", alignItems: "center", gap: 4, marginTop: 4, justifyContent: "flex-end" },
  bubbleTime: { fontFamily: "Inter_400Regular", fontSize: 10 },
  emptyChat: { alignItems: "center", justifyContent: "center", padding: 40, gap: 10 },
  emptyChatText: { fontFamily: "Inter_400Regular", fontSize: 14 },
  shortcut: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, borderWidth: 1 },
  shortcutText: { fontFamily: "Inter_500Medium", fontSize: 13 },
  inputBar: { flexDirection: "row", alignItems: "flex-end", paddingHorizontal: 12, paddingTop: 10, gap: 8, borderTopWidth: 1 },
  textInput: { flex: 1, borderRadius: 20, borderWidth: 1, paddingHorizontal: 14, paddingVertical: 10, fontFamily: "Inter_400Regular", fontSize: 15, maxHeight: 100 },
  sendBtn: { width: 44, height: 44, borderRadius: 22, alignItems: "center", justifyContent: "center" },
  warningOverlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.6)", justifyContent: "flex-end" },
  warningCard: { borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 24, gap: 14 },
  warningHeader: { flexDirection: "row", alignItems: "center", gap: 10 },
  warningTitle: { fontFamily: "Inter_700Bold", fontSize: 18 },
  warningBody: { fontFamily: "Inter_400Regular", fontSize: 14, lineHeight: 22 },
  warningCount: { fontFamily: "Inter_400Regular", fontSize: 12, fontStyle: "italic" },
  warningBtn: { height: 50, borderRadius: 14, alignItems: "center", justifyContent: "center", marginTop: 4 },
  warningBtnText: { color: "#fff", fontFamily: "Inter_700Bold", fontSize: 16 },
});
