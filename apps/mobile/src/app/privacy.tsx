import React from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { FileText, Lock, MapPin, ShieldCheck } from "lucide-react-native";
import { useAppColors } from "@/theme/tokens";

const SECTIONS = [
  {
    icon: Lock,
    title: "1. Information We Collect",
    body: "When you sign in with Phone OTP, we store your mobile number, name, and account role in PostgreSQL. Room seekers may optionally save a preferred city, occupation, and budget. Property owners provide room titles, detailed descriptions, rent, deposit, address, rules, and photos.",
  },
  {
    icon: MapPin,
    title: "2. Location & GPS Usage",
    body: "GPS coordinates are accessed only when you tap 'Near Me' or the locate arrow to calculate distances to vacant rooms. We do not track your background location.",
  },
  {
    icon: FileText,
    title: "3. Listing Rules & Regulations",
    body: "All posted rooms must show accurate monthly rent, security deposit, and real photos. Owners must disclose house rules (notice period, curfew, visitor policy, and ID proof requirements) upfront. Duplicate, misleading, or discriminatory listings are removed by moderation.",
  },
  {
    icon: ShieldCheck,
    title: "4. Data Protection & Your Rights",
    body: "Owner phone numbers are masked on public cards until you initiate a call, WhatsApp message, or visit request. You can update your profile preferences or sign out anytime from the Profile tab.",
  },
];

export default function PrivacyScreen() {
  const c = useAppColors();

  return (
    <ScrollView
      style={[styles.screen, { backgroundColor: c.bg }]}
      contentContainerStyle={styles.content}
    >
      <View
        style={[
          styles.banner,
          { backgroundColor: c.aubergine, shadowColor: c.aubergineDark },
        ]}
      >
        <Text style={[styles.eyebrow, { color: c.headerSubtle }]}>LEGAL &amp; COMPLIANCE</Text>
        <Text style={styles.title}>Privacy Policy &amp; Housing Rules</Text>
        <Text style={[styles.subtitle, { color: c.headerSubtle }]}>
          How StayFinder protects tenant and owner data and keeps room listings transparent.
        </Text>
      </View>

      <View style={styles.list}>
        {SECTIONS.map((sec) => {
          const Icon = sec.icon;
          return (
            <View
              key={sec.title}
              style={[
                styles.card,
                { backgroundColor: c.card, borderColor: c.borderSoft, shadowColor: c.aubergine },
              ]}
            >
              <View style={styles.cardHeader}>
                <View style={[styles.iconBox, { backgroundColor: c.emeraldBg }]}>
                  <Icon size={16} color={c.emeraldText} />
                </View>
                <Text style={[styles.cardTitle, { color: c.text }]}>{sec.title}</Text>
              </View>
              <Text style={[styles.cardBody, { color: c.textMuted }]}>{sec.body}</Text>
            </View>
          );
        })}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { paddingBottom: 40 },
  banner: {
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 24,
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.14,
    shadowRadius: 16,
    elevation: 6,
  },
  eyebrow: {
    fontSize: 11,
    fontWeight: "600",
    letterSpacing: 1.1,
    textTransform: "uppercase",
    marginBottom: 4,
  },
  title: {
    fontSize: 22,
    fontWeight: "700",
    color: "#FFFFFF",
    letterSpacing: -0.3,
  },
  subtitle: {
    fontSize: 13,
    lineHeight: 19,
    marginTop: 6,
  },
  list: {
    padding: 16,
    gap: 12,
  },
  card: {
    padding: 16,
    borderRadius: 20,
    borderWidth: 1,
    gap: 8,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.06,
    shadowRadius: 14,
    elevation: 2,
  },
  cardHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  iconBox: {
    width: 32,
    height: 32,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: "700",
    flex: 1,
  },
  cardBody: {
    fontSize: 13,
    lineHeight: 20,
  },
});
