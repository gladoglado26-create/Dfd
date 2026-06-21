import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { router } from "expo-router";
import React, { useState } from "react";
import {
  ActivityIndicator,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useAuth } from "@/contexts/AuthContext";
import { useColors } from "@/hooks/useColors";

export default function ForgotPasswordScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { resetPassword } = useAuth();

  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async () => {
    if (!email.trim() || !/\S+@\S+\.\S+/.test(email)) {
      setError("Enter a valid email address");
      return;
    }
    setLoading(true);
    const { error: err } = await resetPassword(email.trim().toLowerCase());
    setLoading(false);
    if (err) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      setError(err);
    } else {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setSent(true);
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background, paddingTop: insets.top + (Platform.OS === "web" ? 67 : 0) }]}>
      <Pressable onPress={() => router.back()} style={styles.backBtn}>
        <Ionicons name="arrow-back" size={24} color={colors.foreground} />
      </Pressable>

      <Animated.View entering={FadeInDown.delay(100)} style={styles.content}>
        <View style={[styles.iconCircle, { backgroundColor: colors.accent }]}>
          <Ionicons name={sent ? "checkmark-circle-outline" : "key-outline"} size={40} color={colors.primary} />
        </View>

        <Text style={[styles.title, { color: colors.foreground }]}>
          {sent ? "Email Sent!" : "Reset Password"}
        </Text>
        <Text style={[styles.subtitle, { color: colors.mutedForeground }]}>
          {sent
            ? `We've sent a password reset link to ${email}. Check your inbox.`
            : "Enter your registered email and we'll send you a reset link."}
        </Text>

        {!sent && (
          <>
            <View style={[styles.inputRow, { backgroundColor: colors.input, borderColor: error ? colors.destructive : colors.border }]}>
              <Ionicons name="mail-outline" size={20} color={colors.mutedForeground} />
              <TextInput
                style={[styles.input, { color: colors.foreground }]}
                value={email}
                onChangeText={(t) => { setEmail(t); setError(""); }}
                placeholder="your@email.com"
                placeholderTextColor={colors.mutedForeground}
                keyboardType="email-address"
                autoCapitalize="none"
              />
            </View>
            {error ? <Text style={[styles.error, { color: colors.destructive }]}>{error}</Text> : null}

            <Pressable
              style={({ pressed }) => [styles.btn, { backgroundColor: colors.primary, opacity: pressed ? 0.85 : 1 }]}
              onPress={handleSubmit}
              disabled={loading}
            >
              {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.btnText}>Send Reset Link</Text>}
            </Pressable>
          </>
        )}

        {sent && (
          <Pressable
            style={({ pressed }) => [styles.btn, { backgroundColor: colors.primary, opacity: pressed ? 0.85 : 1 }]}
            onPress={() => router.replace("/(auth)/login")}
          >
            <Text style={styles.btnText}>Back to Sign In</Text>
          </Pressable>
        )}
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  backBtn: { padding: 20 },
  content: { flex: 1, alignItems: "center", paddingHorizontal: 32, paddingTop: 20 },
  iconCircle: { width: 80, height: 80, borderRadius: 24, alignItems: "center", justifyContent: "center", marginBottom: 24 },
  title: { fontFamily: "Inter_700Bold", fontSize: 26, marginBottom: 12, textAlign: "center" },
  subtitle: { fontFamily: "Inter_400Regular", fontSize: 15, textAlign: "center", lineHeight: 22, marginBottom: 32 },
  inputRow: {
    width: "100%",
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 14,
    height: 52,
    gap: 10,
    marginBottom: 8,
  },
  input: { flex: 1, fontFamily: "Inter_400Regular", fontSize: 15 },
  error: { fontFamily: "Inter_400Regular", fontSize: 13, alignSelf: "flex-start", marginBottom: 12 },
  btn: { width: "100%", height: 56, borderRadius: 16, alignItems: "center", justifyContent: "center" },
  btnText: { color: "#fff", fontFamily: "Inter_700Bold", fontSize: 17 },
});
