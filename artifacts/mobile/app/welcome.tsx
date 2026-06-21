import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import React, { useEffect, useRef } from "react";
import {
  Dimensions,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import Animated, {
  FadeIn,
  FadeInDown,
  FadeInUp,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useColors } from "@/hooks/useColors";

const { width, height } = Dimensions.get("window");

function FloatingDot({ x, y, size, delay }: { x: number; y: number; size: number; delay: number }) {
  const opacity = useSharedValue(0.1);
  const translateY = useSharedValue(0);

  useEffect(() => {
    opacity.value = withRepeat(
      withSequence(
        withTiming(0.6, { duration: 1500 + delay }),
        withTiming(0.1, { duration: 1500 + delay })
      ),
      -1,
      true
    );
    translateY.value = withRepeat(
      withSequence(
        withTiming(-12, { duration: 2000 + delay }),
        withTiming(0, { duration: 2000 + delay })
      ),
      -1,
      true
    );
  }, [delay, opacity, translateY]);

  const animStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ translateY: translateY.value }],
  }));

  return (
    <Animated.View
      style={[
        styles.dot,
        { left: x, top: y, width: size, height: size, borderRadius: size / 2 },
        animStyle,
      ]}
    />
  );
}

const DOTS = [
  { x: 30, y: 120, size: 8, delay: 0 },
  { x: width - 50, y: 200, size: 12, delay: 300 },
  { x: 60, y: height * 0.4, size: 6, delay: 600 },
  { x: width - 80, y: height * 0.35, size: 10, delay: 200 },
  { x: width * 0.5, y: 80, size: 7, delay: 900 },
  { x: 100, y: height * 0.6, size: 9, delay: 400 },
  { x: width - 40, y: height * 0.55, size: 6, delay: 700 },
];

const SLIDES = [
  {
    icon: "🛍️",
    title: "Buy & Sell Locally",
    subtitle: "Find amazing deals near you or reach buyers across the globe",
  },
  {
    icon: "💬",
    title: "Chat in Real-Time",
    subtitle: "Message sellers instantly, share product details, negotiate prices",
  },
  {
    icon: "🔒",
    title: "Safe & Verified",
    subtitle: "Verified sellers, secure payments, and AI-powered fraud detection",
  },
];

export default function WelcomeScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const [slide, setSlide] = React.useState(0);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    intervalRef.current = setInterval(() => {
      setSlide((s) => (s + 1) % SLIDES.length);
    }, 3000);
    return () => { if (intervalRef.current !== null) clearInterval(intervalRef.current); };
  }, []);

  const current = SLIDES[slide];

  return (
    <View style={[styles.container, { backgroundColor: "#0D0D0D" }]}>
      <LinearGradient
        colors={["#FF6B00", "#FF3300", "#0D0D0D"]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={StyleSheet.absoluteFill}
      />

      {DOTS.map((d, i) => (
        <FloatingDot key={i} {...d} />
      ))}

      <Animated.View
        entering={FadeInDown.delay(200).duration(800)}
        style={[styles.logoRow, { paddingTop: insets.top + (Platform.OS === "web" ? 67 : 0) + 24 }]}
      >
        <View style={[styles.logoBox, { backgroundColor: "rgba(255,255,255,0.15)" }]}>
          <Text style={styles.logoLetter}>S</Text>
        </View>
        <Text style={styles.logoText}>Sellora</Text>
      </Animated.View>

      <View style={styles.slideArea}>
        <Animated.View key={slide} entering={FadeIn.duration(500)} style={styles.slide}>
          <Text style={styles.slideIcon}>{current.icon}</Text>
          <Text style={styles.slideTitle}>{current.title}</Text>
          <Text style={styles.slideSubtitle}>{current.subtitle}</Text>
        </Animated.View>

        <View style={styles.dots}>
          {SLIDES.map((_, i) => (
            <View
              key={i}
              style={[
                styles.pageDot,
                { backgroundColor: i === slide ? "#FF6B00" : "rgba(255,255,255,0.3)" },
                i === slide && { width: 24 },
              ]}
            />
          ))}
        </View>
      </View>

      <Animated.View
        entering={FadeInUp.delay(600).duration(600)}
        style={[
          styles.bottom,
          {
            paddingBottom: insets.bottom + (Platform.OS === "web" ? 34 : 0) + 24,
          },
        ]}
      >
        <Pressable
          style={({ pressed }) => [
            styles.getStarted,
            { backgroundColor: "#FF6B00", opacity: pressed ? 0.85 : 1 },
          ]}
          onPress={() => router.push("/about")}
        >
          <Text style={styles.getStartedText}>Get Started</Text>
        </Pressable>
        <Pressable
          style={styles.signInBtn}
          onPress={() => router.push("/(auth)/login")}
        >
          <Text style={styles.signInText}>I already have an account</Text>
        </Pressable>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  dot: { position: "absolute", backgroundColor: "#FF6B00" },
  logoRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 24,
  },
  logoBox: {
    width: 48,
    height: 48,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  logoLetter: {
    color: "#FFFFFF",
    fontSize: 28,
    fontFamily: "Inter_700Bold",
  },
  logoText: {
    color: "#FFFFFF",
    fontSize: 28,
    fontFamily: "Inter_700Bold",
    letterSpacing: -0.5,
  },
  slideArea: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 32,
  },
  slide: { alignItems: "center", gap: 16 },
  slideIcon: { fontSize: 64 },
  slideTitle: {
    color: "#FFFFFF",
    fontSize: 28,
    fontFamily: "Inter_700Bold",
    textAlign: "center",
    lineHeight: 34,
  },
  slideSubtitle: {
    color: "rgba(255,255,255,0.7)",
    fontSize: 16,
    fontFamily: "Inter_400Regular",
    textAlign: "center",
    lineHeight: 24,
  },
  dots: {
    flexDirection: "row",
    gap: 8,
    marginTop: 32,
    alignItems: "center",
  },
  pageDot: {
    height: 6,
    width: 6,
    borderRadius: 3,
  },
  bottom: {
    paddingHorizontal: 24,
    gap: 12,
  },
  getStarted: {
    height: 56,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  getStartedText: {
    color: "#FFFFFF",
    fontSize: 17,
    fontFamily: "Inter_700Bold",
  },
  signInBtn: {
    height: 48,
    alignItems: "center",
    justifyContent: "center",
  },
  signInText: {
    color: "rgba(255,255,255,0.7)",
    fontSize: 15,
    fontFamily: "Inter_500Medium",
  },
});
