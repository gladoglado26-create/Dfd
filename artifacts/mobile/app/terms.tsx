import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { router } from "expo-router";
import React, { useRef, useState } from "react";
import {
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

const GENERAL_TERMS = `1. ACCEPTANCE OF TERMS
By accessing or using Sellora, you agree to be bound by these Terms of Service. If you disagree with any part, you may not access the platform.

2. ELIGIBILITY
You must be at least 18 years old to use Sellora. By using our platform, you represent that you meet this age requirement.

3. ACCOUNT RESPONSIBILITY
You are responsible for maintaining the confidentiality of your account credentials. You are responsible for all activities that occur under your account.

4. PROHIBITED CONTENT
The following are strictly prohibited: illegal items, weapons, drugs, counterfeit goods, adult content, stolen property, live animals (where prohibited by law), and any content that violates applicable laws.

5. DEVICE LIMITS
To prevent fraud, a maximum of 2 accounts may be registered per device. Violations will result in permanent ban.

6. PLATFORM FEES
Sellora deducts a 15% commission from all successful transactions processed through the platform wallet system.

7. DISPUTE RESOLUTION
All disputes between buyers and sellers must first be attempted to resolve through our in-app resolution center before escalation.

8. LIMITATION OF LIABILITY
Sellora is a marketplace platform and is not liable for transactions between buyers and sellers. We facilitate connections but do not guarantee the quality or legality of listed items.

9. PRIVACY
Your use of Sellora is also governed by our Privacy Policy, which is incorporated into these Terms by reference.

10. CHANGES TO TERMS
We reserve the right to modify these Terms at any time. Continued use after changes constitutes acceptance.`;

const SELLER_TERMS = `1. SELLER ELIGIBILITY
Sellers must complete email verification and may be required to complete KYC (Know Your Customer) verification for higher transaction limits.

2. LISTING REQUIREMENTS
All listings must be accurate, honest, and comply with our prohibited items policy. Misleading descriptions are grounds for suspension.

3. TRANSACTION OBLIGATIONS
Sellers must honor agreed prices and complete transactions in good faith. Repeated cancellations may result in account suspension.

4. PAYMENT & FEES
Sellora charges a 15% success fee on all completed payments. Funds are held in the seller wallet and can be withdrawn to your bank account.

5. BOOST POLICY
Boosted listings receive priority placement. Boost fees are non-refundable after the boost period has started.

6. VERIFICATION BADGES
Sellers who complete KYC verification receive a verified badge. Providing false documentation will result in permanent ban and potential legal action.

7. REVIEWS
Sellers must maintain a minimum 3.0 star rating. Falling below this threshold after 10+ reviews may result in listing restrictions.

8. AUTO-SUSPENSION
Sellers reported by 5 or more verified users, or with 10+ negative reviews, may be automatically suspended pending review.

9. APPEAL PROCESS
Suspended sellers may appeal through the in-app appeal process with additional KYC documentation within 30 days.

10. SELLER DASHBOARD
Sellers have access to analytics including views, saves, messages, and revenue metrics through the Seller Dashboard.`;

const BUYER_TERMS = `1. PURCHASE RESPONSIBILITY
Buyers are responsible for reading full product descriptions, asking sellers questions, and verifying the condition of items before purchasing.

2. PAYMENT SECURITY
All payments through Sellora are processed securely via Paystack or PayPal. Never pay outside the platform for buyer protection.

3. COMMUNICATION
Use the in-app messaging system for all communications. Sharing personal contact information in messages may expose you to scams.

4. RETURNS & REFUNDS
Refund eligibility depends on the seller's stated return policy. Contact support if a seller is unresponsive to a legitimate claim.

5. REPORTING
Buyers are encouraged to report suspicious listings, fraudulent sellers, or policy violations. False reports may result in account restrictions.

6. SAVED ITEMS
Saved items are not reserved. Items may sell before you complete a purchase. Act promptly on items you wish to buy.

7. LOCATION SHARING
Near Me features use your GPS location. This data is processed locally and used only to show relevant nearby listings.

8. REVIEW POLICY
Buyers may leave reviews for sellers after interactions. Reviews must be honest and based on actual experiences.

9. AI MONITORING
Messages are screened by AI to detect scams, spam, and prohibited requests. Violations will result in warnings or account suspension.

10. BUYER PROTECTION
Payments through Sellora's wallet system are eligible for buyer protection claims in cases of fraud or non-delivery.`;

type TabType = "general" | "seller" | "buyer";

export default function TermsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { markWelcomeSeen } = useAuth();
  const [tab, setTab] = useState<TabType>("general");
  const [scrolledToBottom, setScrolledToBottom] = useState(false);
  const [accepted, setAccepted] = useState(false);
  const scrollRef = useRef<ScrollView>(null);

  const handleScroll = (e: any) => {
    const { layoutMeasurement, contentOffset, contentSize } = e.nativeEvent;
    if (layoutMeasurement.height + contentOffset.y >= contentSize.height - 40) {
      setScrolledToBottom(true);
    }
  };

  const handleAccept = async () => {
    if (!scrolledToBottom) return;
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setAccepted(true);
    await markWelcomeSeen();
    router.replace("/(auth)/register");
  };

  const TABS: { key: TabType; label: string }[] = [
    { key: "general", label: "General" },
    { key: "seller", label: "Seller" },
    { key: "buyer", label: "Buyer" },
  ];

  const content = tab === "general" ? GENERAL_TERMS : tab === "seller" ? SELLER_TERMS : BUYER_TERMS;

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View
        style={[
          styles.header,
          {
            backgroundColor: colors.card,
            borderBottomColor: colors.border,
            paddingTop: insets.top + (Platform.OS === "web" ? 67 : 0) + 16,
          },
        ]}
      >
        <Text style={[styles.headerTitle, { color: colors.foreground }]}>Terms & Conditions</Text>
        <Text style={[styles.headerSub, { color: colors.mutedForeground }]}>
          Please read and scroll to the bottom to accept
        </Text>
        <View style={styles.tabRow}>
          {TABS.map((t) => (
            <Pressable
              key={t.key}
              style={[
                styles.tabBtn,
                {
                  backgroundColor: tab === t.key ? colors.primary : colors.muted,
                },
              ]}
              onPress={() => {
                setTab(t.key);
                setScrolledToBottom(false);
                scrollRef.current?.scrollTo({ y: 0, animated: false });
              }}
            >
              <Text
                style={[
                  styles.tabText,
                  { color: tab === t.key ? "#fff" : colors.mutedForeground },
                ]}
              >
                {t.label}
              </Text>
            </Pressable>
          ))}
        </View>
      </View>

      <ScrollView
        ref={scrollRef}
        style={{ flex: 1 }}
        contentContainerStyle={[styles.termsContent, { paddingBottom: 24 }]}
        onScroll={handleScroll}
        scrollEventThrottle={16}
        showsVerticalScrollIndicator={true}
      >
        <Text style={[styles.termsText, { color: colors.foreground }]}>{content}</Text>
        {!scrolledToBottom && (
          <View style={[styles.scrollHint, { backgroundColor: colors.accent }]}>
            <Ionicons name="chevron-down" size={16} color={colors.primary} />
            <Text style={[styles.scrollHintText, { color: colors.primary }]}>
              Scroll to the bottom to accept
            </Text>
          </View>
        )}
      </ScrollView>

      <View
        style={[
          styles.footer,
          {
            backgroundColor: colors.card,
            borderTopColor: colors.border,
            paddingBottom: insets.bottom + (Platform.OS === "web" ? 34 : 0) + 16,
          },
        ]}
      >
        <Pressable
          style={[
            styles.acceptBtn,
            {
              backgroundColor: scrolledToBottom ? colors.primary : colors.muted,
            },
          ]}
          onPress={handleAccept}
          disabled={!scrolledToBottom}
        >
          {accepted ? (
            <Ionicons name="checkmark-circle" size={22} color="#fff" />
          ) : (
            <Ionicons name="document-text-outline" size={22} color={scrolledToBottom ? "#fff" : colors.mutedForeground} />
          )}
          <Text
            style={[
              styles.acceptText,
              { color: scrolledToBottom ? "#fff" : colors.mutedForeground },
            ]}
          >
            {accepted ? "Accepted — Continuing..." : scrolledToBottom ? "I Accept All Terms" : "Read to the bottom first"}
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    paddingHorizontal: 20,
    paddingBottom: 16,
    borderBottomWidth: 1,
  },
  headerTitle: { fontSize: 22, fontFamily: "Inter_700Bold", marginBottom: 4 },
  headerSub: { fontSize: 13, fontFamily: "Inter_400Regular", marginBottom: 12 },
  tabRow: { flexDirection: "row", gap: 8 },
  tabBtn: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20 },
  tabText: { fontFamily: "Inter_600SemiBold", fontSize: 13 },
  termsContent: { padding: 20 },
  termsText: {
    fontFamily: "Inter_400Regular",
    fontSize: 14,
    lineHeight: 24,
  },
  scrollHint: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    padding: 12,
    borderRadius: 10,
    marginTop: 16,
    justifyContent: "center",
  },
  scrollHintText: { fontFamily: "Inter_500Medium", fontSize: 13 },
  footer: {
    padding: 16,
    paddingTop: 12,
    borderTopWidth: 1,
  },
  acceptBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    height: 56,
    borderRadius: 16,
  },
  acceptText: { fontFamily: "Inter_700Bold", fontSize: 16 },
});
