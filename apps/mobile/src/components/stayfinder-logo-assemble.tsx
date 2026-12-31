import React, { useEffect } from "react";
import { StyleSheet, View } from "react-native";
import Animated, {
  Easing,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import { DISPLAY_FONT, FONT_FAMILY, useAppColors } from "@/theme/tokens";

interface StayFinderLogoAssembleProps {
  /** Emblem box size in px (default 76 for splash, 40 for headers) */
  size?: number;
  /** Show the animated "StayFinder" wordmark beside or below the emblem */
  showWordmark?: boolean;
  /** Layout direction when wordmark is visible */
  layout?: "stack" | "row";
  /** Use light ink for dark aubergine backgrounds */
  variant?: "dark" | "light";
  /** Replay trigger key if you want to re-run the assembly */
  playKey?: string | number;
  /** Subtitle line shown beneath the wordmark in stack mode */
  subtitle?: string;
}

const WORDMARK = "StayFinder".split("");

/**
 * Spotify-style logo assembly animation:
 * 5 segregated geometric pieces fly in from offset angles and magnetize together
 * with spring physics to form the StayFinder roof + doorway emblem, followed by
 * a brass light-sheen sweep and staggered letter-by-letter wordmark reveal.
 */
export function StayFinderLogoAssemble({
  size = 76,
  showWordmark = true,
  layout = "stack",
  variant = "dark",
  playKey = 0,
  subtitle,
}: StayFinderLogoAssembleProps) {
  const c = useAppColors();

  // Individual piece progress values (0 = segregated/scattered, 1 = assembled)
  const pLeftRoof = useSharedValue(0);
  const pRightRoof = useSharedValue(0);
  const pLeftPillar = useSharedValue(0);
  const pRightPillar = useSharedValue(0);
  const pDoorDot = useSharedValue(0);
  const pBadgeGlow = useSharedValue(0);
  const pSheen = useSharedValue(-1);
  const pWord = useSharedValue(0);

  useEffect(() => {
    pLeftRoof.value = 0;
    pRightRoof.value = 0;
    pLeftPillar.value = 0;
    pRightPillar.value = 0;
    pDoorDot.value = 0;
    pBadgeGlow.value = 0;
    pSheen.value = -1;
    pWord.value = 0;

    const springCfg = { damping: 14, stiffness: 190, mass: 0.9 };
    const snapCfg = { damping: 13, stiffness: 260, mass: 0.75 };

    pLeftPillar.value = withDelay(60, withSpring(1, springCfg));
    pRightPillar.value = withDelay(130, withSpring(1, springCfg));
    pLeftRoof.value = withDelay(220, withSpring(1, springCfg));
    pRightRoof.value = withDelay(300, withSpring(1, springCfg));
    pDoorDot.value = withDelay(440, withSpring(1, snapCfg));
    pBadgeGlow.value = withDelay(480, withTiming(1, { duration: 420, easing: Easing.out(Easing.cubic) }));
    pSheen.value = withDelay(680, withTiming(1.4, { duration: 680, easing: Easing.inOut(Easing.cubic) }));
    pWord.value = withDelay(480, withTiming(1, { duration: 520, easing: Easing.out(Easing.cubic) }));
  }, [playKey, pLeftRoof, pRightRoof, pLeftPillar, pRightPillar, pDoorDot, pBadgeGlow, pSheen, pWord]);

  const ink = variant === "light" ? "#FFFFFF" : c.aubergine;
  const gold = c.gold;
  const badgeBg = variant === "light" ? "rgba(255,255,255,0.12)" : "#F4F1F8";
  const badgeBorder = variant === "light" ? "rgba(255,255,255,0.22)" : c.border;

  const s = size / 76;
  const stroke = Math.max(4, Math.round(7.5 * s));
  const spread = 34 * s;

  const leftPillarStyle = useAnimatedStyle(() => ({
    opacity: interpolate(pLeftPillar.value, [0, 0.25, 1], [0, 1, 1]),
    transform: [
      { translateX: interpolate(pLeftPillar.value, [0, 1], [-spread, 0]) },
      { translateY: interpolate(pLeftPillar.value, [0, 1], [spread * 0.7, 0]) },
      { rotate: `${interpolate(pLeftPillar.value, [0, 1], [-38, 0])}deg` },
      { scale: interpolate(pLeftPillar.value, [0, 1], [0.7, 1]) },
    ],
  }));

  const rightPillarStyle = useAnimatedStyle(() => ({
    opacity: interpolate(pRightPillar.value, [0, 0.25, 1], [0, 1, 1]),
    transform: [
      { translateX: interpolate(pRightPillar.value, [0, 1], [spread, 0]) },
      { translateY: interpolate(pRightPillar.value, [0, 1], [spread * 0.65, 0]) },
      { rotate: `${interpolate(pRightPillar.value, [0, 1], [38, 0])}deg` },
      { scale: interpolate(pRightPillar.value, [0, 1], [0.7, 1]) },
    ],
  }));

  const leftRoofStyle = useAnimatedStyle(() => ({
    opacity: interpolate(pLeftRoof.value, [0, 0.25, 1], [0, 1, 1]),
    transform: [
      { translateX: interpolate(pLeftRoof.value, [0, 1], [-spread * 0.9, 0]) },
      { translateY: interpolate(pLeftRoof.value, [0, 1], [-spread * 0.85, 0]) },
      { rotate: `${interpolate(pLeftRoof.value, [0, 1], [-44, -36])}deg` },
      { scale: interpolate(pLeftRoof.value, [0, 1], [0.65, 1]) },
    ],
  }));

  const rightRoofStyle = useAnimatedStyle(() => ({
    opacity: interpolate(pRightRoof.value, [0, 0.25, 1], [0, 1, 1]),
    transform: [
      { translateX: interpolate(pRightRoof.value, [0, 1], [spread * 0.9, 0]) },
      { translateY: interpolate(pRightRoof.value, [0, 1], [-spread * 0.85, 0]) },
      { rotate: `${interpolate(pRightRoof.value, [0, 1], [44, 36])}deg` },
      { scale: interpolate(pRightRoof.value, [0, 1], [0.65, 1]) },
    ],
  }));

  const dotStyle = useAnimatedStyle(() => ({
    opacity: interpolate(pDoorDot.value, [0, 0.3, 1], [0, 1, 1]),
    transform: [
      { translateY: interpolate(pDoorDot.value, [0, 1], [20 * s, 0]) },
      { scale: interpolate(pDoorDot.value, [0, 0.65, 1], [0.3, 1.22, 1]) },
    ],
  }));

  const containerGlowStyle = useAnimatedStyle(() => ({
    borderColor: badgeBorder,
    transform: [{ scale: interpolate(pBadgeGlow.value, [0, 0.5, 1], [0.94, 1.03, 1]) }],
  }));

  const sheenStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: interpolate(pSheen.value, [-1, 1.4], [-size * 1.3, size * 1.4]) },
      { rotate: "24deg" },
    ],
    opacity: interpolate(pSheen.value, [-1, -0.3, 0.5, 1.2, 1.4], [0, 0.45, 0.55, 0.2, 0]),
  }));

  const emblem = (
    <Animated.View
      style={[
        styles.badge,
        {
          width: size,
          height: size,
          borderRadius: Math.round(size * 0.28),
          backgroundColor: badgeBg,
        },
        containerGlowStyle,
      ]}
    >
      {/* Left Roof Beam */}
      <Animated.View
        style={[
          styles.piece,
          {
            width: 24 * s,
            height: stroke,
            borderRadius: stroke / 2,
            backgroundColor: ink,
            top: 23 * s,
            left: 17 * s,
          },
          leftRoofStyle,
        ]}
      />
      {/* Right Roof Beam */}
      <Animated.View
        style={[
          styles.piece,
          {
            width: 24 * s,
            height: stroke,
            borderRadius: stroke / 2,
            backgroundColor: ink,
            top: 23 * s,
            right: 17 * s,
          },
          rightRoofStyle,
        ]}
      />
      {/* Left Pillar */}
      <Animated.View
        style={[
          styles.piece,
          {
            width: stroke,
            height: 24 * s,
            borderRadius: stroke / 2,
            backgroundColor: ink,
            bottom: 18 * s,
            left: 20 * s,
          },
          leftPillarStyle,
        ]}
      />
      {/* Right Pillar */}
      <Animated.View
        style={[
          styles.piece,
          {
            width: stroke,
            height: 24 * s,
            borderRadius: stroke / 2,
            backgroundColor: ink,
            bottom: 18 * s,
            right: 20 * s,
          },
          rightPillarStyle,
        ]}
      />
      {/* Center Burnished-Brass Door / Key Node */}
      <Animated.View
        style={[
          styles.piece,
          {
            width: 11 * s,
            height: 15 * s,
            borderRadius: 5.5 * s,
            backgroundColor: gold,
            bottom: 18 * s,
            left: (size - 11 * s) / 2,
          },
          dotStyle,
        ]}
      />

      {/* Diagonal Light-Sheen Sweep */}
      <Animated.View
        pointerEvents="none"
        style={[
          styles.sheen,
          {
            width: size * 0.42,
            height: size * 2,
            top: -size * 0.5,
          },
          sheenStyle,
        ]}
      />
    </Animated.View>
  );

  return (
    <View style={layout === "row" ? styles.rowWrap : styles.stackWrap}>
      {emblem}
      {showWordmark ? (
        <View style={layout === "row" ? undefined : { alignItems: "center", marginTop: 14 }}>
          <View style={styles.wordRow}>
            {WORDMARK.map((ch, idx) => (
              <WordmarkChar
                key={`${playKey}-${idx}`}
                char={ch}
                index={idx}
                progress={pWord}
                color={idx >= 4 ? gold : ink}
                fontSize={layout === "row" ? 20 : 28}
              />
            ))}
          </View>
          {subtitle && layout === "stack" ? (
            <Animated.Text
              style={[
                styles.subtitle,
                { color: variant === "light" ? "rgba(255,255,255,0.72)" : c.textMuted },
              ]}
            >
              {subtitle}
            </Animated.Text>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

function WordmarkChar({
  char,
  index,
  progress,
  color,
  fontSize,
}: {
  char: string;
  index: number;
  progress: ReturnType<typeof useSharedValue<number>>;
  color: string;
  fontSize: number;
}) {
  const style = useAnimatedStyle(() => {
    const start = index * 0.06;
    const end = Math.min(start + 0.36, 1);
    const t = interpolate(progress.value, [start, end], [0, 1], "clamp");
    return {
      opacity: t,
      transform: [
        { translateY: interpolate(t, [0, 1], [12, 0]) },
        { scale: interpolate(t, [0, 1], [0.85, 1]) },
      ],
    };
  });

  return (
    <Animated.Text
      style={[
        {
          fontFamily: DISPLAY_FONT.extraBold,
          fontSize,
          color,
          letterSpacing: -0.7,
        },
        style,
      ]}
    >
      {char}
    </Animated.Text>
  );
}

const styles = StyleSheet.create({
  stackWrap: {
    alignItems: "center",
    justifyContent: "center",
  },
  rowWrap: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  badge: {
    borderWidth: 1,
    overflow: "hidden",
    position: "relative",
    alignItems: "center",
    justifyContent: "center",
  },
  piece: {
    position: "absolute",
  },
  sheen: {
    position: "absolute",
    backgroundColor: "rgba(255, 255, 255, 0.38)",
  },
  wordRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  subtitle: {
    fontFamily: FONT_FAMILY.medium,
    fontSize: 13,
    marginTop: 4,
    letterSpacing: 0.1,
  },
});
