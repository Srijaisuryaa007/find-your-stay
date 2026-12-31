import React from "react";
import { Alert, Pressable, StyleSheet, Text, View } from "react-native";
import Animated, {
  FadeInDown,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
} from "react-native-reanimated";
import { Image } from "expo-image";
import * as Haptics from "expo-haptics";
import { router } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";
import type { SeedListingRecord } from "@stayfinder/db/seed-catalog";
import { FONT_FAMILY, MOTION, TYPOGRAPHY, useAppColors } from "@/theme/tokens";
import { useAppStore } from "@/stores/app-store";

const TYPE_LABELS: Record<SeedListingRecord["type"], string> = {
  pg: "PG",
  single_room: "Single",
  one_rk: "1RK",
  one_bhk: "1BHK",
  two_bhk_shared: "2BHK",
  hostel: "Hostel",
};

export function ListingCard({ listing }: { listing: SeedListingRecord }) {
  const c = useAppColors();
  const savedIds = useAppStore((s) => s.savedIds);
  const compareIds = useAppStore((s) => s.compareIds);
  const toggleSaved = useAppStore((s) => s.toggleSaved);
  const toggleCompare = useAppStore((s) => s.toggleCompare);

  const isSaved = savedIds.includes(listing.id);
  const isCompared = compareIds.includes(listing.id);
  const pressed = useSharedValue(0);
  const saveScale = useSharedValue(1);
  const compareScale = useSharedValue(1);

  const animatedCardStyle = useAnimatedStyle(() => ({
    transform: [
      { perspective: 900 },
      { scale: interpolate(pressed.value, [0, 1], [1, MOTION.pressScale]) },
      { rotateX: `${interpolate(pressed.value, [0, 1], [0, 2.2])}deg` },
      { translateY: interpolate(pressed.value, [0, 1], [0, 2]) },
    ],
  }));

  const saveIconStyle = useAnimatedStyle(() => ({
    transform: [{ scale: saveScale.value }],
  }));

  const compareIconStyle = useAnimatedStyle(() => ({
    transform: [{ scale: compareScale.value }],
  }));

  function handleSave() {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    saveScale.value = withSequence(
      withSpring(1.34, { damping: 9, stiffness: 420 }),
      withSpring(1, { damping: 14, stiffness: 280 }),
    );
    toggleSaved(listing.id);
  }

  function handleCompare() {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    compareScale.value = withSequence(
      withSpring(1.24, { damping: 10, stiffness: 380 }),
      withSpring(1, { damping: 14, stiffness: 280 }),
    );
    const res = toggleCompare(listing.id);
    if (!res.ok && res.reason) {
      Alert.alert("Compare Limit", res.reason);
    }
  }

  const keyPerks = [
    listing.foodIncluded ? "Food" : null,
    listing.ac ? "AC" : null,
    listing.wifi ? "WiFi" : null,
  ].filter(Boolean);

  return (
    <Animated.View
      entering={FadeInDown.duration(240)
        .springify()
        .damping(MOTION.springGentle.damping)
        .stiffness(MOTION.springGentle.stiffness)}
      style={animatedCardStyle}
    >
      <Pressable
        onPress={() => router.push(`/listings/${listing.id}`)}
        onPressIn={() => {
          pressed.value = withSpring(1, MOTION.springSnappy);
        }}
        onPressOut={() => {
          pressed.value = withSpring(0, MOTION.springSnappy);
        }}
        style={styles.card}
      >
        {/* Photo-first media frame (Airbnb-inspired) */}
        <View style={[styles.imageWrap, { backgroundColor: c.secondaryBg }]}>
          <Image
            source={{ uri: listing.images[0] }}
            style={styles.image}
            contentFit="cover"
            transition={200}
          />

          <View style={styles.topLeftBadges}>
            {listing.verified ? (
              <View style={styles.verifiedPill}>
                <Ionicons name="shield-checkmark" size={11} color={c.aubergine} />
                <Text style={[styles.verifiedText, { color: c.aubergine }]}>Verified</Text>
              </View>
            ) : listing.status !== "vacant" ? (
              <View style={[styles.verifiedPill, { backgroundColor: c.amberBg }]}>
                <Text style={[styles.verifiedText, { color: c.amberText }]}>Occupied</Text>
              </View>
            ) : null}
          </View>

          <View style={styles.topRightActions}>
            <Pressable
              onPress={handleCompare}
              accessibilityLabel={isCompared ? "Remove from compare" : "Compare listing"}
              hitSlop={6}
              style={styles.actionCircle}
            >
              <Animated.View style={compareIconStyle}>
                <Ionicons
                  name={isCompared ? "git-compare" : "git-compare-outline"}
                  size={16}
                  color={isCompared ? c.goldDark : "#141413"}
                />
              </Animated.View>
            </Pressable>
            <Pressable
              onPress={handleSave}
              accessibilityLabel={isSaved ? "Remove from saved" : "Save listing"}
              hitSlop={6}
              style={styles.actionCircle}
            >
              <Animated.View style={saveIconStyle}>
                <Ionicons
                  name={isSaved ? "bookmark" : "bookmark-outline"}
                  size={16}
                  color={isSaved ? c.aubergine : "#141413"}
                />
              </Animated.View>
            </Pressable>
          </View>
        </View>

        {/* Clean 3-line editorial metadata (zero clutter, zero heavy borders) */}
        <View style={styles.meta}>
          <View style={styles.rowBetween}>
            <Text style={[styles.title, { color: c.text }]} numberOfLines={1}>
              {listing.title}
            </Text>
            <Text style={[styles.typeTag, { color: c.textMuted }]}>
              {TYPE_LABELS[listing.type]}
            </Text>
          </View>

          <Text style={[styles.subtitle, { color: c.textMuted }]} numberOfLines={1}>
            {listing.area}, {listing.city}
            {`  ·  ${listing.genderPref === "any" ? "Co-living" : listing.genderPref}, ${listing.sharing}`}
            {keyPerks.length > 0 ? `  ·  ${keyPerks.join(", ")}` : ""}
          </Text>

          <View style={styles.priceRow}>
            <Text style={[styles.rent, { color: c.text }]}>
              ₹{listing.rent.toLocaleString("en-IN")}
            </Text>
            <Text style={[styles.perMonth, { color: c.textMuted }]}> / month</Text>
            <Text style={[styles.deposit, { color: c.textSubtle }]}>
              {"   "}₹{listing.deposit.toLocaleString("en-IN")} deposit
            </Text>
          </View>
        </View>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: {
    marginBottom: 24,
  },
  imageWrap: {
    height: 212,
    width: "100%",
    borderRadius: 18,
    overflow: "hidden",
    position: "relative",
  },
  image: {
    width: "100%",
    height: "100%",
  },
  topLeftBadges: {
    position: "absolute",
    top: 12,
    left: 12,
    flexDirection: "row",
    gap: 6,
  },
  verifiedPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "rgba(255,255,255,0.94)",
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  verifiedText: {
    ...TYPOGRAPHY.badge,
    fontFamily: FONT_FAMILY.semiBold,
  },
  topRightActions: {
    position: "absolute",
    top: 12,
    right: 12,
    flexDirection: "row",
    gap: 8,
  },
  actionCircle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: "rgba(255,255,255,0.92)",
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 5,
    elevation: 2,
  },
  meta: {
    paddingTop: 11,
    paddingHorizontal: 2,
    gap: 3,
  },
  rowBetween: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
  },
  title: {
    flex: 1,
    ...TYPOGRAPHY.cardTitle,
    fontFamily: FONT_FAMILY.semiBold,
    fontSize: 15.5,
  },
  typeTag: {
    ...TYPOGRAPHY.caption,
    fontFamily: FONT_FAMILY.medium,
  },
  subtitle: {
    ...TYPOGRAPHY.caption,
    fontFamily: FONT_FAMILY.regular,
    textTransform: "capitalize",
  },
  priceRow: {
    flexDirection: "row",
    alignItems: "baseline",
    marginTop: 3,
  },
  rent: {
    ...TYPOGRAPHY.price,
    fontSize: 15,
    lineHeight: 20,
    fontFamily: FONT_FAMILY.bold,
  },
  perMonth: {
    ...TYPOGRAPHY.caption,
    fontFamily: FONT_FAMILY.regular,
  },
  deposit: {
    ...TYPOGRAPHY.badge,
    fontFamily: FONT_FAMILY.regular,
  },
});
