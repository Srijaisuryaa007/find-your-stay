import React from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";
import * as Haptics from "expo-haptics";
import Ionicons from "@expo/vector-icons/Ionicons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { IsometricRoom3D } from "@/components/isometric-room-3d";
import { SpringPressable } from "@/components/motion";
import { FONT_FAMILY, RADIUS, SHADOW, useAppColors } from "@/theme/tokens";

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
          SHADOW.lg,
          {
            backgroundColor: c.aubergine,
            paddingTop: insets.top + 28,
          },
        ]}
      >
        <View style={styles.heroRow}>
          <View style={{ flex: 1 }}>
            <View style={styles.eyebrowRow}>
              <View style={[styles.eyebrowDot, { backgroundColor: c.gold }]} />
              <Text style={[styles.eyebrow, { color: c.headerSubtle }]}>WELCOME TO STAYFINDER</Text>
            </View>
            <Text style={styles.title}>What brings you here today?</Text>
            <Text style={[styles.subtitle, { color: c.headerMuted }]}>
              Select your workspace to continue with verified rooms and direct messaging.
            </Text>
          </View>
          <IsometricRoom3D size={118} />
        </View>
      </View>

      <ScrollView
        contentContainerStyle={[
          styles.body,
          { paddingBottom: Math.max(insets.bottom + 24, 32) },
        ]}
      >
        {/* Option 1: Search Rooms */}
        <Animated.View entering={FadeInDown.delay(60).duration(240)}>
          <SpringPressable
            onPress={() => choose("seeker")}
            style={[
              styles.optionCard,
              SHADOW.md,
              {
                backgroundColor: c.card,
                borderColor: c.borderSoft,
              },
            ]}
          >
            <View style={[styles.iconBox, { backgroundColor: c.emeraldBg }]}>
              <Ionicons name="search-outline" size={22} color={c.emeraldText} />
            </View>
            <Text style={[styles.optionTitle, { color: c.text }]}>Search for Rooms</Text>
            <Text style={[styles.optionDesc, { color: c.textMuted }]}>
              Explore PGs, hostels, and private rooms tailored to your budget, preferred city, and
              amenities.
            </Text>
            <View style={[styles.ctaPill, { backgroundColor: c.aubergine }]}>
              <Text style={styles.ctaText}>Find a Room</Text>
              <Ionicons name="arrow-forward" size={15} color="#FFFFFF" />
            </View>
          </SpringPressable>
        </Animated.View>

        {/* Option 2: Promote & Post Room Details */}
        <Animated.View entering={FadeInDown.delay(120).duration(240)}>
          <SpringPressable
            onPress={() => choose("owner")}
            style={[
              styles.optionCard,
              SHADOW.md,
              {
                backgroundColor: c.card,
                borderColor: c.borderSoft,
              },
            ]}
          >
            <View style={[styles.iconBox, { backgroundColor: c.amberBg }]}>
              <Ionicons name="business-outline" size={22} color={c.goldDark} />
            </View>
            <Text style={[styles.optionTitle, { color: c.text }]}>Promote &amp; List Rooms</Text>
            <Text style={[styles.optionDesc, { color: c.textMuted }]}>
              Post room details, monthly rent, photos, and facilities to connect with verified tenants
              directly.
            </Text>
            <View style={[styles.ctaPill, { backgroundColor: c.gold }]}>
              <Text style={styles.ctaText}>Post Room Details</Text>
              <Ionicons name="arrow-forward" size={15} color="#FFFFFF" />
            </View>
          </SpringPressable>
        </Animated.View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  hero: {
    paddingHorizontal: 22,
    paddingBottom: 24,
    borderBottomLeftRadius: 32,
    borderBottomRightRadius: 32,
  },
  heroRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  eyebrowRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 10,
  },
  eyebrowDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  eyebrow: {
    fontFamily: FONT_FAMILY.semiBold,
    fontSize: 11,
    letterSpacing: 1.1,
    textTransform: "uppercase",
  },
  title: {
    fontFamily: FONT_FAMILY.bold,
    fontSize: 26,
    color: "#FFFFFF",
    letterSpacing: -0.5,
    lineHeight: 32,
  },
  subtitle: {
    fontFamily: FONT_FAMILY.regular,
    fontSize: 14,
    lineHeight: 20,
    marginTop: 8,
  },
  body: {
    padding: 20,
    gap: 16,
  },
  optionCard: {
    padding: 20,
    borderRadius: RADIUS.xl,
    borderWidth: 1,
    gap: 10,
  },
  iconBox: {
    width: 46,
    height: 46,
    borderRadius: RADIUS.md,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 2,
  },
  optionTitle: {
    fontFamily: FONT_FAMILY.bold,
    fontSize: 18,
    letterSpacing: -0.3,
  },
  optionDesc: {
    fontFamily: FONT_FAMILY.regular,
    fontSize: 13.5,
    lineHeight: 20,
  },
  ctaPill: {
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    height: 44,
    paddingHorizontal: 18,
    borderRadius: RADIUS.md,
    marginTop: 6,
  },
  ctaText: {
    fontFamily: FONT_FAMILY.semiBold,
    color: "#FFFFFF",
    fontSize: 13.5,
    letterSpacing: -0.1,
  },
});
