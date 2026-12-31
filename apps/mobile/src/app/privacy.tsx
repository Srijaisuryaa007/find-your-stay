import React from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import { FONT_FAMILY, RADIUS, SHADOW, TYPOGRAPHY, useAppColors } from "@/theme/tokens";

const SECTIONS: {
  icon: React.ComponentProps<typeof Ionicons>["name"];
  title: string;
  body: string;
}[] = [
  {
    icon: "lock-closed-outline",
    title: "1. Information We Collect",
    body: "When you sign in with Google, Email, or Phone OTP, we store your contact details, name, and account role securely in AWS PostgreSQL. Room seekers may optionally save a preferred city, occupation, and budget. Property owners provide room details, pricing, address, rules, and photos.",
  },
  {
    icon: "location-outline",
    title: "2. Location & GPS Usage",
    body: "GPS coordinates are accessed only when you tap 'Near Me' or the locate arrow to calculate distances to vacant rooms. We do not track your background location.",
  },
  {
    icon: "document-text-outline",
    title: "3. Listing Rules & Regulations",
    body: "All posted rooms must show accurate monthly rent, security deposit, and real photos. Owners must disclose house rules (notice period, curfew, visitor policy, and ID proof requirements) upfront. Duplicate, misleading, or discriminatory listings are removed by moderation.",
  },
  {
    icon: "shield-checkmark-outline",
    title: "4. Data Protection & Your Rights",
    body: "Owner phone numbers stay protected until your selected visibility condition is met. You can update your profile preferences, sign out, or permanently delete your account anytime from the Profile tab.",
  },
];

export default function PrivacyScreen() {
  const c = useAppColors();

  return (
    <ScrollView
      style={[styles.screen, { backgroundColor: c.bg }]}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <View style={[styles.banner, { backgroundColor: c.aubergine }, SHADOW.lg]}>
        <Text style={[styles.eyebrow, { color: c.headerSubtle }]}>LEGAL &amp; COMPLIANCE</Text>
        <Text style={styles.title}>Privacy Policy &amp; Housing Rules</Text>
        <Text style={[styles.subtitle, { color: c.headerSubtle }]}>
          How StayFinder protects tenant and owner data and keeps room listings transparent.
        </Text>
      </View>

      <View style={styles.list}>
        {SECTIONS.map((sec) => (
          <View
            key={sec.title}
            style={[
              styles.card,
              { backgroundColor: c.card, borderColor: c.borderSoft },
              SHADOW.sm,
            ]}
          >
            <View style={styles.cardHeader}>
              <View style={[styles.iconBox, { backgroundColor: c.emeraldBg }]}>
                <Ionicons name={sec.icon} size={17} color={c.emeraldText} />
              </View>
              <Text style={[styles.cardTitle, { color: c.text }]}>{sec.title}</Text>
            </View>
            <Text style={[styles.cardBody, { color: c.textMuted }]}>{sec.body}</Text>
          </View>
        ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { paddingBottom: 40 },
  banner: {
    paddingHorizontal: 22,
    paddingTop: 22,
    paddingBottom: 26,
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
  },
  eyebrow: {
    ...TYPOGRAPHY.eyebrow,
    marginBottom: 6,
  },
  title: {
    ...TYPOGRAPHY.display,
    fontSize: 23,
    lineHeight: 29,
    color: "#FFFFFF",
  },
  subtitle: {
    fontFamily: FONT_FAMILY.regular,
    fontSize: 13.5,
    lineHeight: 20,
    marginTop: 6,
    opacity: 0.88,
  },
  list: {
    padding: 16,
    gap: 12,
  },
  card: {
    padding: 16,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    gap: 8,
  },
  cardHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 11,
  },
  iconBox: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  cardTitle: {
    fontFamily: FONT_FAMILY.semiBold,
    fontSize: 15,
    letterSpacing: -0.2,
    flex: 1,
  },
  cardBody: {
    fontFamily: FONT_FAMILY.regular,
    fontSize: 13,
    lineHeight: 20,
  },
});
