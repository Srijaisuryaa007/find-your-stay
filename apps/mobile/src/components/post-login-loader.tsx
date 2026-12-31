import React, { useEffect, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import Animated, {
  Easing,
  FadeIn,
  FadeInDown,
  FadeOut,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import Ionicons from "@expo/vector-icons/Ionicons";
import Svg, { Path } from "react-native-svg";
import { DISPLAY_FONT, FONT_FAMILY, useAppColors } from "@/theme/tokens";

interface PostLoginLoaderProps {
  role: "seeker" | "owner";
  onDone: () => void;
}

/**
 * Clean, calm, Linear/Airbnb-style post-login transition:
 * - Warm crisp light surface (zero jarring dark-to-light flash)
 * - Minimal geometric StayFinder arch mark (clean SVG, razor-sharp at every DPI)
 * - Plus Jakarta Sans wordmark & calm welcome copy
 * - Single hairline 3px progress bar sweeping smoothly across 1.5s
 * - Crisp emerald checkmark confirm right before entering the app
 */
export function PostLoginLoader({ role, onDone }: PostLoginLoaderProps) {
  const c = useAppColors();
  const [ready, setReady] = useState(false);

  const progress = useSharedValue(0);
  const markScale = useSharedValue(0.92);
  const markOpacity = useSharedValue(0);
  const checkScale = useSharedValue(0.7);

  useEffect(() => {
    markOpacity.value = withTiming(1, { duration: 280, easing: Easing.out(Easing.cubic) });
    markScale.value = withSpring(1, { damping: 18, stiffness: 220, mass: 0.9 });
    progress.value = withTiming(1, {
      duration: 1300,
      easing: Easing.bezier(0.22, 1, 0.36, 1),
    });

    const readyTimer = setTimeout(() => {
      setReady(true);
      checkScale.value = withSpring(1, { damping: 15, stiffness: 260 });
    }, 1150);

    const doneTimer = setTimeout(() => onDone(), 1650);

    return () => {
      clearTimeout(readyTimer);
      clearTimeout(doneTimer);
    };
  }, [onDone, progress, markScale, markOpacity, checkScale]);

  const markStyle = useAnimatedStyle(() => ({
    opacity: markOpacity.value,
    transform: [{ scale: markScale.value }],
  }));

  const barStyle = useAnimatedStyle(() => ({
    width: `${Math.round(progress.value * 100)}%`,
  }));

  const checkStyle = useAnimatedStyle(() => ({
    transform: [{ scale: checkScale.value }],
  }));

  const accent = role === "owner" ? c.gold : c.emerald;

  return (
    <View style={[styles.container, { backgroundColor: c.card }]}>
      <Animated.View style={[styles.markWrap, markStyle]}>
        {/* Clean crisp vector arch-pin brand mark */}
        <View
          style={[
            styles.iconTile,
            {
              backgroundColor: c.aubergine,
              shadowColor: c.aubergineDark,
            },
          ]}
        >
          <Svg width={32} height={32} viewBox="0 0 32 32" fill="none">
            <Path
              d="M16 4.5C10.753 4.5 6.5 8.753 6.5 14C6.5 20.6 16 27.5 16 27.5C16 27.5 25.5 20.6 25.5 14C25.5 8.753 21.247 4.5 16 4.5Z"
              stroke={c.gold}
              strokeWidth={2.4}
              strokeLinejoin="round"
            />
            <Path
              d="M12.2 14.5C12.2 12.401 13.901 10.7 16 10.7C18.099 10.7 19.8 12.401 19.8 14.5V17.4H12.2V14.5Z"
              fill="#FFFFFF"
            />
          </Svg>
        </View>

        <Text style={[styles.wordmark, { color: c.aubergine }]}>
          Stay<Text style={{ color: c.gold }}>Finder</Text>
        </Text>
      </Animated.View>

      <Animated.View
        entering={FadeInDown.delay(140).duration(280).springify().damping(20)}
        style={styles.copyWrap}
      >
        <Text style={[styles.title, { color: c.text }]}>
          {role === "owner" ? "Owner Studio" : "Welcome back"}
        </Text>
        <View style={styles.statusRow}>
          {ready ? (
            <Animated.View
              key="ready"
              entering={FadeIn.duration(180)}
              style={[styles.readyRow, checkStyle]}
            >
              <Ionicons name="checkmark-circle" size={16} color={accent} />
              <Text style={[styles.statusText, { color: accent, fontFamily: FONT_FAMILY.semiBold }]}>
                All set
              </Text>
            </Animated.View>
          ) : (
            <Animated.Text
              key="loading"
              exiting={FadeOut.duration(120)}
              style={[styles.statusText, { color: c.textMuted }]}
            >
              {role === "owner"
                ? "Preparing your listings & leads"
                : "Loading verified stays near you"}
            </Animated.Text>
          )}
        </View>
      </Animated.View>

      {/* Ultra-clean hairline progress bar */}
      <View style={[styles.track, { backgroundColor: c.borderSoft }]}>
        <Animated.View
          style={[
            styles.fill,
            { backgroundColor: role === "owner" ? c.gold : c.aubergine },
            barStyle,
          ]}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 36,
  },
  markWrap: {
    alignItems: "center",
    gap: 14,
  },
  iconTile: {
    width: 68,
    height: 68,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.16,
    shadowRadius: 20,
    elevation: 6,
  },
  wordmark: {
    fontFamily: DISPLAY_FONT.extraBold,
    fontSize: 26,
    letterSpacing: -0.7,
  },
  copyWrap: {
    alignItems: "center",
    marginTop: 22,
    gap: 6,
  },
  title: {
    fontFamily: DISPLAY_FONT.bold,
    fontSize: 18,
    letterSpacing: -0.3,
  },
  statusRow: {
    height: 22,
    alignItems: "center",
    justifyContent: "center",
  },
  readyRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  statusText: {
    fontFamily: FONT_FAMILY.regular,
    fontSize: 13.5,
  },
  track: {
    width: 176,
    height: 3.5,
    borderRadius: 999,
    overflow: "hidden",
    marginTop: 28,
  },
  fill: {
    height: "100%",
    borderRadius: 999,
  },
});
