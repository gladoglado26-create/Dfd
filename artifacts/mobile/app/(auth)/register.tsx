import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import React, { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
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

const DISPOSABLE_DOMAINS = ["mailinator.com","guerrillamail.com","tempmail.com","throwaway.email","10minutemail.com","yopmail.com","sharklasers.com","spam4.me","trashmail.com","dispostable.com"];

function isDisposable(email: string): boolean {
  const domain = email.split("@")[1]?.toLowerCase() ?? "";
  return DISPOSABLE_DOMAINS.includes(domain);
}

function isStrongPassword(pw: string): string | null {
  if (pw.length < 8) return "At least 8 characters";
  if (!/[A-Z]/.test(pw)) return "Include an uppercase letter";
  if (!/[0-9]/.test(pw)) return "Include a number";
  return null;
}

export default function RegisterScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { signUp } = useAuth();

  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const validate = () => {
    const e: Record<string, string> = {};
    if (!displayName.trim()) e.displayName = "Your name is required";
    if (!email.trim()) e.email = "Email is required";
    else if (!/\S+@\S+\.\S+/.test(email)) e.email = "Enter a valid email";
    else if (isDisposable(email)) e.email = "Disposable email addresses are not allowed";
    const pwErr = isStrongPassword(password);
    if (pwErr) e.password = pwErr;
    if (password !== confirm) e.confirm = "Passwords do not match";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleRegister = async () => {
    if (!validate()) return;
    setLoading(true);
    const { error } = await signUp(email.trim().toLowerCase(), password, displayName.trim());
    setLoading(false);
    if (error) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      if (error.includes("already") || error.includes("registered")) {
        setErrors({ email: "This email is already registered" });
      } else {
        Alert.alert("Registration Failed", error);
      }
    } else {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      router.push({ pathname: "/(auth)/otp", params: { email: email.trim().toLowerCase() } });
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <LinearGradient
        colors={[colors.primary, "#FF3300"]}
        style={[styles.headerGrad, { paddingTop: insets.top + (Platform.OS === "web" ? 67 : 0) + 20 }]}
      >
        <Pressable onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color="#fff" />
        </Pressable>
        <Text style={styles.headerTitle}>Create Account</Text>
        <Text style={styles.headerSub}>Join millions buying & selling on Sellora</Text>
      </LinearGradient>

      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={[styles.form, { paddingBottom: insets.bottom + 40 }]} keyboardShouldPersistTaps="handled">
          {([
            { key: "displayName", label: "Full Name", placeholder: "John Smith", icon: "person-outline", value: displayName, setter: setDisplayName, keyboard: "default" as const },
            { key: "email", label: "Email", placeholder: "your@email.com", icon: "mail-outline", value: email, setter: setEmail, keyboard: "email-address" as const },
          ] as any[]).map((f) => (
            <View key={f.key} style={styles.field}>
              <Text style={[styles.label, { color: colors.foreground }]}>{f.label}</Text>
              <View style={[styles.inputRow, { backgroundColor: colors.input, borderColor: errors[f.key] ? colors.destructive : colors.border }]}>
                <Ionicons name={f.icon as any} size={20} color={colors.mutedForeground} />
                <TextInput
                  style={[styles.input, { color: colors.foreground }]}
                  value={f.value}
                  onChangeText={(t: string) => { f.setter(t); setErrors((e) => ({ ...e, [f.key]: "" })); }}
                  placeholder={f.placeholder}
                  placeholderTextColor={colors.mutedForeground}
                  keyboardType={f.keyboard}
                  autoCapitalize={f.key === "displayName" ? "words" : "none"}
                  autoCorrect={false}
                />
              </View>
              {errors[f.key] ? <Text style={[styles.error, { color: colors.destructive }]}>{errors[f.key]}</Text> : null}
            </View>
          ))}

          <View style={styles.field}>
            <Text style={[styles.label, { color: colors.foreground }]}>Password</Text>
            <View style={[styles.inputRow, { backgroundColor: colors.input, borderColor: errors.password ? colors.destructive : colors.border }]}>
              <Ionicons name="lock-closed-outline" size={20} color={colors.mutedForeground} />
              <TextInput
                style={[styles.input, { color: colors.foreground }]}
                value={password}
                onChangeText={(t) => { setPassword(t); setErrors((e) => ({ ...e, password: "" })); }}
                placeholder="Min 8 chars, uppercase, number"
                placeholderTextColor={colors.mutedForeground}
                secureTextEntry={!showPass}
                autoCapitalize="none"
              />
              <Pressable onPress={() => setShowPass((v) => !v)}>
                <Ionicons name={showPass ? "eye-off-outline" : "eye-outline"} size={20} color={colors.mutedForeground} />
              </Pressable>
            </View>
            {errors.password ? <Text style={[styles.error, { color: colors.destructive }]}>{errors.password}</Text> : null}
          </View>

          <View style={styles.field}>
            <Text style={[styles.label, { color: colors.foreground }]}>Confirm Password</Text>
            <View style={[styles.inputRow, { backgroundColor: colors.input, borderColor: errors.confirm ? colors.destructive : colors.border }]}>
              <Ionicons name="lock-closed-outline" size={20} color={colors.mutedForeground} />
              <TextInput
                style={[styles.input, { color: colors.foreground }]}
                value={confirm}
                onChangeText={(t) => { setConfirm(t); setErrors((e) => ({ ...e, confirm: "" })); }}
                placeholder="Re-enter password"
                placeholderTextColor={colors.mutedForeground}
                secureTextEntry={!showPass}
                autoCapitalize="none"
              />
            </View>
            {errors.confirm ? <Text style={[styles.error, { color: colors.destructive }]}>{errors.confirm}</Text> : null}
          </View>

          <Pressable
            style={({ pressed }) => [styles.btn, { backgroundColor: colors.primary, opacity: pressed ? 0.85 : 1 }]}
            onPress={handleRegister}
            disabled={loading}
          >
            {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.btnText}>Create Account</Text>}
          </Pressable>

          <View style={styles.loginRow}>
            <Text style={[styles.loginLabel, { color: colors.mutedForeground }]}>Already have an account? </Text>
            <Pressable onPress={() => router.replace("/(auth)/login")}>
              <Text style={[styles.loginLink, { color: colors.primary }]}>Sign In</Text>
            </Pressable>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  headerGrad: { paddingHorizontal: 24, paddingBottom: 32 },
  backBtn: { marginBottom: 20 },
  headerTitle: { color: "#fff", fontSize: 28, fontFamily: "Inter_700Bold", marginBottom: 8 },
  headerSub: { color: "rgba(255,255,255,0.8)", fontSize: 15, fontFamily: "Inter_400Regular" },
  form: { padding: 24, gap: 16 },
  field: { gap: 6 },
  label: { fontFamily: "Inter_500Medium", fontSize: 14 },
  inputRow: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 14,
    height: 52,
    gap: 10,
  },
  input: { flex: 1, fontFamily: "Inter_400Regular", fontSize: 15 },
  error: { fontFamily: "Inter_400Regular", fontSize: 12 },
  btn: { height: 56, borderRadius: 16, alignItems: "center", justifyContent: "center", marginTop: 8 },
  btnText: { color: "#fff", fontFamily: "Inter_700Bold", fontSize: 17 },
  loginRow: { flexDirection: "row", alignItems: "center", justifyContent: "center", marginTop: 8 },
  loginLabel: { fontFamily: "Inter_400Regular", fontSize: 15 },
  loginLink: { fontFamily: "Inter_600SemiBold", fontSize: 15 },
});
