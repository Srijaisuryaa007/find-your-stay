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
import { StayFinderLogoAssemble } from "@/components/stayfinder-logo-assemble";
import { DISPLAY_FONT, FONT_FAMILY, useAppColors } from "@/theme/tokens";

interface PostLoginLoaderProps {
  role: "seeker" | "owner";
  onDone: () => void;
}

/**
 * Clean, calm luxury post-login transition:
 * - Seamless alabaster #FFFFFF surface (zero harsh dark-to-light jump)
 * - 60fps Blender Cycles 3D champagne-gold ribbon & smoked-teal glass emblem
 * - Subtle soft floor shadow anchoring the floating 3D object
 * - Plus Jakarta Sans wordmark + hairline progress bar + crisp "All set" confirm
 */
export function PostLoginLoader({ role, onDone }: PostLoginLoaderProps) {
  const c = useAppColors();
  const [ready, setReady] = useState(false);

  const progress = useSharedValue(0);
  const heroOpacity = useSharedValue(0);
  const heroScale = useSharedValue(0.90);
  const checkScale = useSharedValue(0.75);

  useEffect(() => {
    heroOpacity.value = withTiming(1, { duration: 300, easing: Easing.out(Easing.cubic) });
    heroScale.value = withSpring(1, { damping: 18, stiffness: 200, mass: 0.9 });
    progress.value = withTiming(1, {
      duration: 1850,
      easing: Easing.bezier(0.22, 1, 0.36, 1),
    });

    const readyTimer = setTimeout(() => {
      setReady(true);
      checkScale.value = withSpring(1, { damping: 15, stiffness: 260 });
    }, 1700);

    const doneTimer = setTimeout(() => onDone(), 2250);

    return () => {
      clearTimeout(readyTimer);
      clearTimeout(doneTimer);
    };
  }, [onDone, progress, heroOpacity, heroScale, checkScale]);

  const heroStyle = useAnimatedStyle(() => ({
    opacity: heroOpacity.value,
    transform: [{ scale: heroScale.value }],
  }));

  const barStyle = useAnimatedStyle(() => ({
    width: `${Math.round(progress.value * 100)}%`,
  }));

  const checkStyle = useAnimatedStyle(() => ({
    transform: [{ scale: checkScale.value }],
  }));

  const accent = role === "owner" ? c.goldDark : c.emeraldText;

  return (
    <View style={[styles.container, { backgroundColor: c.card }]}>
      <Animated.View style={[styles.heroWrap, heroStyle]}>
        {/* 60fps Blender Cycles 3D emblem on clean white canvas */}
        <StayFinderLogoAssemble
          size={158}
          showWordmark
          layout="stack"
          variant="dark"
          playKey={`post-login-${role}`}
        />
        {/* Subtle soft contact shadow anchoring the 3D floating emblem */}
        <View style={styles.shadowDisc} />
      </Animated.View>

      <Animated.View
        entering={FadeInDown.delay(180).duration(300).springify().damping(20)}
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
  heroWrap: {
    alignItems: "center",
    justifyContent: "center",
  },
  shadowDisc: {
    width: 84,
    height: 10,
    borderRadius: 999,
    backgroundColor: "rgba(36, 27, 47, 0.08)",
    position: "absolute",
    top: 156,
  },
  copyWrap: {
    alignItems: "center",
    marginTop: 22,
    gap: 6,
  },
  title: {
    fontFamily: DISPLAY_FONT.bold,
    fontSize: 19,
    letterSpacing: -0.35,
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
    width: 184,
    height: 3.5,
    borderRadius: 999,
    overflow: "hidden",
    marginTop: 24,
  },
  fill: {
    height: "100%",
    borderRadius: 999,
  },
});
