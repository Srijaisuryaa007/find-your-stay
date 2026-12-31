import React from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";
import * as Haptics from "expo-haptics";
import { ArrowRight, Building2, Search } from "lucide-react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAppColors } from "@/theme/tokens";

interface WelcomeIntentScreenProps {
  onSelect: (intent: "seeker" | "owner") => void;
}

export function WelcomeIntentScreen({ onSelect }: WelcomeIntentScreenProps) {
  const c = useAppColors();
  const insets = useSafeAreaInsets();

  function choose(intent: "seeker" | "owner") {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    onSelect(intent);
  }

  return (
    <View style={[styles.screen, { backgroundColor: c.bg }]}>
      <View
        style={[
          styles.hero,
          {
            backgroundColor: c.aubergine,
            paddingTop: insets.top + 28,
            shadowColor: c.aubergineDark,
          },
        ]}
      >
        <Text style={[styles.eyebrow, { color: c.headerSubtle }]}>WELCOME TO STAYFINDER</Text>
        <Text style={styles.title}>What brings you here today?</Text>
        <Text style={[styles.subtitle, { color: c.headerSubtle }]}>
          Choose how you want to start. You can switch anytime from your profile.
        </Text>
      </View>

      <ScrollView
        contentContainerStyle={[
          styles.body,
          { paddingBottom: Math.max(insets.bottom + 24, 32) },
        ]}
      >
        {/* Option 1: Search Rooms */}
        <Animated.View entering={FadeInDown.delay(70).duration(300).springify().damping(18)}>
          <Pressable
            onPress={() => choose("seeker")}
            style={({ pressed }) => [
              styles.optionCard,
              {
                backgroundColor: c.card,
                borderColor: c.borderSoft,
                shadowColor: c.aubergine,
                opacity: pressed ? 0.96 : 1,
              },
            ]}
          >
            <View style={[styles.iconBox, { backgroundColor: c.emeraldBg }]}>
              <Search size={22} color={c.emeraldText} />
            </View>
            <Text style={[styles.optionTitle, { color: c.text }]}>Search for Rooms</Text>
            <Text style={[styles.optionDesc, { color: c.textMuted }]}>
              Explore PGs, hostels, and private rooms tailored to your budget, preferred city, and
              amenities.
            </Text>
            <View style={[styles.ctaPill, { backgroundColor: c.aubergine }]}>
              <Text style={styles.ctaText}>Find a Room</Text>
              <ArrowRight size={15} color="#FFFFFF" />
            </View>
          </Pressable>
        </Animated.View>

        {/* Option 2: Promote & Post Room Details */}
        <Animated.View entering={FadeInDown.delay(150).duration(300).springify().damping(18)}>
          <Pressable
            onPress={() => choose("owner")}
            style={({ pressed }) => [
              styles.optionCard,
              {
                backgroundColor: c.card,
                borderColor: c.borderSoft,
                shadowColor: c.aubergine,
                opacity: pressed ? 0.96 : 1,
              },
            ]}
          >
            <View style={[styles.iconBox, { backgroundColor: c.amberBg }]}>
              <Building2 size={22} color={c.goldDark} />
            </View>
            <Text style={[styles.optionTitle, { color: c.text }]}>Promote &amp; List Rooms</Text>
            <Text style={[styles.optionDesc, { color: c.textMuted }]}>
              Post room details, monthly rent, photos, and facilities to connect with verified tenants
              directly.
            </Text>
            <View style={[styles.ctaPill, { backgroundColor: c.gold }]}>
              <Text style={styles.ctaText}>Post Room Details</Text>
              <ArrowRight size={15} color="#FFFFFF" />
            </View>
          </Pressable>
        </Animated.View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  hero: {
    paddingHorizontal: 24,
    paddingBottom: 32,
    borderBottomLeftRadius: 34,
    borderBottomRightRadius: 34,
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.18,
    shadowRadius: 20,
    elevation: 8,
  },
  eyebrow: {
    fontSize: 11,
    fontWeight: "600",
    letterSpacing: 1.2,
    textTransform: "uppercase",
    marginBottom: 8,
  },
  title: {
    fontSize: 26,
    fontWeight: "700",
    color: "#FFFFFF",
    letterSpacing: -0.5,
    lineHeight: 32,
  },
  subtitle: {
    fontSize: 14,
    lineHeight: 20,
    marginTop: 8,
    opacity: 0.9,
  },
  body: {
    padding: 20,
    gap: 16,
  },
  optionCard: {
    padding: 20,
    borderRadius: 22,
    borderWidth: 1,
    gap: 10,
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.08,
    shadowRadius: 18,
    elevation: 3,
  },
  iconBox: {
    width: 46,
    height: 46,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 2,
  },
  optionTitle: {
    fontSize: 18,
    fontWeight: "700",
    letterSpacing: -0.3,
  },
  optionDesc: {
    fontSize: 13,
    lineHeight: 20,
  },
  ctaPill: {
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 12,
    marginTop: 6,
  },
  ctaText: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "700",
  },
});
