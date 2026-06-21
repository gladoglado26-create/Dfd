import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { router, useLocalSearchParams } from "expo-router";
import React, { useEffect, useRef, useState } from "react";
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

const OTP_LENGTH = 6;
const RESEND_COOLDOWN = 60;
const MAX_RESENDS = 3;
const LOCKOUT_HOURS = 5;

export default function OtpScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { email } = useLocalSearchParams<{ email: string }>();
  const { verifyOtp, resendOtp } = useAuth();

  const [otp, setOtp] = useState<string[]>(Array(OTP_LENGTH).fill(""));
  const [loading, setLoading] = useState(false);
  const [resendCount, setResendCount] = useState(0);
  const [cooldown, setCooldown] = useState(0);
  const [error, setError] = useState("");
  const inputRefs = useRef<(TextInput | null)[]>([]);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setInterval(() => setCooldown((c) => c - 1), 1000);
    return () => clearInterval(t);
  }, [cooldown]);

  const handleChange = (text: string, idx: number) => {
    const digit = text.replace(/\D/g, "").slice(-1);
    const next = [...otp];
    next[idx] = digit;
    setOtp(next);
    setError("");
    if (digit && idx < OTP_LENGTH - 1) {
      inputRefs.current[idx + 1]?.focus();
    }
    if (next.every((d) => d !== "")) {
      handleVerify(next.join(""));
    }
  };

  const handleKeyPress = (e: any, idx: number) => {
    if (e.nativeEvent.key === "Backspace" && !otp[idx] && idx > 0) {
      inputRefs.current[idx - 1]?.focus();
      const next = [...otp];
      next[idx - 1] = "";
      setOtp(next);
    }
  };

  const handleVerify = async (code?: string) => {
    const token = code ?? otp.join("");
    if (token.length < OTP_LENGTH) {
      setError("Enter all 6 digits");
      return;
    }
    setLoading(true);
    const { error: err } = await verifyOtp(email ?? "", token);
    setLoading(false);
    if (err) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      setError("Invalid or expired code. Try again.");
      setOtp(Array(OTP_LENGTH).fill(""));
      inputRefs.current[0]?.focus();
    } else {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      router.replace("/(tabs)" as any);
    }
  };

  const handleResend = async () => {
    if (cooldown > 0) return;
    if (resendCount >= MAX_RESENDS) {
      setError(`Too many resend attempts. Wait ${LOCKOUT_HOURS} hours.`);
      return;
    }
    const { error: err } = await resendOtp(email ?? "");
    if (err) {
      setError("Failed to resend. Try again.");
    } else {
      setResendCount((c) => c + 1);
      setCooldown(RESEND_COOLDOWN);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background, paddingTop: insets.top + (Platform.OS === "web" ? 67 : 0) }]}>
      <Pressable onPress={() => router.back()} style={styles.backBtn}>
        <Ionicons name="arrow-back" size={24} color={colors.foreground} />
      </Pressable>

      <Animated.View entering={FadeInDown.delay(100)} style={styles.content}>
        <View style={[styles.iconCircle, { backgroundColor: colors.accent }]}>
          <Ionicons name="mail-open-outline" size={36} color={colors.primary} />
        </View>

        <Text style={[styles.title, { color: colors.foreground }]}>Check your email</Text>
        <Text style={[styles.subtitle, { color: colors.mutedForeground }]}>
          We sent a 6-digit code to{"\n"}
          <Text style={[styles.emailBold, { color: colors.foreground }]}>{email}</Text>
        </Text>

        <View style={styles.otpRow}>
          {otp.map((digit, i) => (
            <TextInput
              key={i}
              ref={(r) => { inputRefs.current[i] = r; }}
              style={[
                styles.otpInput,
                {
                  backgroundColor: colors.input,
                  borderColor: digit ? colors.primary : colors.border,
                  color: colors.foreground,
                },
              ]}
              value={digit}
              onChangeText={(t) => handleChange(t, i)}
              onKeyPress={(e) => handleKeyPress(e, i)}
              keyboardType="number-pad"
              maxLength={1}
              textAlign="center"
            />
          ))}
        </View>

        {error ? (
          <Text style={[styles.error, { color: colors.destructive }]}>{error}</Text>
        ) : null}

        <Pressable
          style={({ pressed }) => [styles.verifyBtn, { backgroundColor: colors.primary, opacity: pressed ? 0.85 : 1 }]}
          onPress={() => handleVerify()}
          disabled={loading}
        >
          {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.verifyText}>Verify Code</Text>}
        </Pressable>

        <Pressable onPress={handleResend} disabled={cooldown > 0 || resendCount >= MAX_RESENDS} style={styles.resendRow}>
          <Text style={[styles.resendText, { color: cooldown > 0 ? colors.mutedForeground : colors.primary }]}>
            {cooldown > 0
              ? `Resend in ${cooldown}s (${MAX_RESENDS - resendCount} left)`
              : resendCount >= MAX_RESENDS
              ? "No more resends available"
              : "Resend Code"}
          </Text>
        </Pressable>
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
  emailBold: { fontFamily: "Inter_600SemiBold" },
  otpRow: { flexDirection: "row", gap: 10, marginBottom: 16 },
  otpInput: {
    width: 48,
    height: 56,
    borderRadius: 12,
    borderWidth: 2,
    fontSize: 22,
    fontFamily: "Inter_700Bold",
  },
  error: { fontFamily: "Inter_400Regular", fontSize: 13, marginBottom: 16, textAlign: "center" },
  verifyBtn: { width: "100%", height: 56, borderRadius: 16, alignItems: "center", justifyContent: "center", marginBottom: 16 },
  verifyText: { color: "#fff", fontFamily: "Inter_700Bold", fontSize: 17 },
  resendRow: { padding: 8 },
  resendText: { fontFamily: "Inter_500Medium", fontSize: 15 },
});
