import React, { useEffect } from "react";
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type TextStyle,
  type ViewStyle,
} from "react-native";
import Animated, {
  Easing,
  FadeInDown,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import Ionicons from "@expo/vector-icons/Ionicons";
import { SpringPressable } from "@/components/motion";
import { DISPLAY_FONT, FONT_FAMILY, RADIUS, useAppColors } from "@/theme/tokens";

/**
 * React Bits-style SplitText word reveal for display headlines.
 * Each word rises smoothly into place with subtle stagger on the native UI thread.
 */
export function SplitText({
  text,
  style,
  delayStart = 0,
  staggerMs = 45,
}: {
  text: string;
  style?: StyleProp<TextStyle>;
  delayStart?: number;
  staggerMs?: number;
}) {
  const words = text.split(" ");
  return (
    <View style={styles.splitRow}>
      {words.map((word, i) => (
        <Animated.Text
          key={`${text}-${i}`}
          entering={FadeInDown.delay(delayStart + i * staggerMs)
            .duration(260)
            .springify()
            .damping(18)
            .stiffness(240)}
          style={style}
        >
          {word}
          {i < words.length - 1 ? " " : ""}
        </Animated.Text>
      ))}
    </View>
  );
}

/**
 * React Bits-inspired ShimmerButton:
 * Primary tactile button with spring press scale, haptic click, and a soft
 * diagonal light-sheen sweep that runs calmly every few seconds.
 */
export function ShimmerButton({
  label,
  onPress,
  backgroundColor,
  textColor = "#FFFFFF",
  leftIcon,
  rightIcon,
  loading = false,
  disabled = false,
  style,
  shimmer = true,
}: {
  label: string;
  onPress: () => void;
  backgroundColor?: string;
  textColor?: string;
  leftIcon?: React.ComponentProps<typeof Ionicons>["name"];
  rightIcon?: React.ComponentProps<typeof Ionicons>["name"];
  loading?: boolean;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  shimmer?: boolean;
}) {
  const c = useAppColors();
  const bg = backgroundColor ?? c.aubergine;
  const sweep = useSharedValue(-1);

  useEffect(() => {
    if (!shimmer || disabled) return;
    sweep.value = withRepeat(
      withSequence(
        withDelay(1800, withTiming(1.6, { duration: 850, easing: Easing.inOut(Easing.cubic) })),
        withTiming(-1, { duration: 0 }),
      ),
      -1,
      false,
    );
  }, [shimmer, disabled, sweep]);

  const sheenStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: interpolate(sweep.value, [-1, 1.6], [-180, 420]) },
      { rotate: "22deg" },
    ],
    opacity: interpolate(sweep.value, [-1, -0.4, 0.5, 1.3, 1.6], [0, 0.28, 0.34, 0.14, 0]),
  }));

  const isDisabled = disabled || loading;

  return (
    <SpringPressable
      haptic={!isDisabled}
      disabled={isDisabled}
      onPress={onPress}
      scaleTo={0.965}
      style={[
        styles.shimmerBtn,
        {
          backgroundColor: bg,
          opacity: isDisabled ? 0.55 : 1,
        },
        style,
      ]}
    >
      {shimmer && !isDisabled ? (
        <Animated.View pointerEvents="none" style={[styles.sheenStrip, sheenStyle]} />
      ) : null}

      {loading ? (
        <ActivityIndicator size="small" color={textColor} />
      ) : (
        <>
          {leftIcon ? <Ionicons name={leftIcon} size={17} color={textColor} /> : null}
          <Text style={[styles.shimmerLabel, { color: textColor }]} numberOfLines={1}>
            {label}
          </Text>
          {rightIcon ? <Ionicons name={rightIcon} size={17} color={textColor} /> : null}
        </>
      )}
    </SpringPressable>
  );
}

/**
 * Spring-pop tab bar icon wrapper: gives a crisp Spotify/Instagram bounce when tapped.
 */
export function TabIconPop({
  focused,
  children,
}: {
  focused: boolean;
  children: React.ReactNode;
}) {
  const scale = useSharedValue(focused ? 1 : 0.94);

  useEffect(() => {
    if (focused) {
      scale.value = withSequence(
        withSpring(1.18, { damping: 10, stiffness: 360 }),
        withSpring(1, { damping: 14, stiffness: 260 }),
      );
    } else {
      scale.value = withSpring(0.94, { damping: 16, stiffness: 260 });
    }
  }, [focused, scale]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  return <Animated.View style={animatedStyle}>{children}</Animated.View>;
}

/**
 * Soft breathing status dot (verified, live demand, online).
 */
export function PulseDot({ color, size = 7 }: { color: string; size?: number }) {
  const pulse = useSharedValue(0);

  useEffect(() => {
    pulse.value = withRepeat(
      withTiming(1, { duration: 1500, easing: Easing.out(Easing.cubic) }),
      -1,
      false,
    );
  }, [pulse]);

  const ringStyle = useAnimatedStyle(() => ({
    transform: [{ scale: interpolate(pulse.value, [0, 1], [1, 2.3]) }],
    opacity: interpolate(pulse.value, [0, 0.4, 1], [0.55, 0.25, 0]),
  }));

  return (
    <View style={{ width: size * 2, height: size * 2, alignItems: "center", justifyContent: "center" }}>
      <Animated.View
        style={[
          {
            position: "absolute",
            width: size,
            height: size,
            borderRadius: size / 2,
            backgroundColor: color,
          },
          ringStyle,
        ]}
      />
      <View
        style={{
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: color,
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  splitRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
  },
  shimmerBtn: {
    height: 52,
    borderRadius: RADIUS.md,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingHorizontal: 20,
    overflow: "hidden",
    position: "relative",
  },
  shimmerLabel: {
    fontFamily: DISPLAY_FONT.bold,
    fontSize: 15,
    letterSpacing: -0.2,
  },
  sheenStrip: {
    position: "absolute",
    top: -30,
    left: 0,
    width: 44,
    height: 140,
    backgroundColor: "rgba(255, 255, 255, 0.42)",
  },
});

export { FONT_FAMILY };

/**
 * React Bits `CountUp`-inspired animated numeric odometer for KPI stats.
 */
export function CountUpText({
  value,
  prefix = "",
  suffix = "",
  durationMs = 520,
  style,
}: {
  value: number;
  prefix?: string;
  suffix?: string;
  durationMs?: number;
  style?: StyleProp<TextStyle>;
}) {
  const [display, setDisplay] = React.useState(0);

  useEffect(() => {
    const start = Date.now();
    const target = Math.max(0, Math.round(value));
    if (target === 0) {
      setDisplay(0);
      return;
    }
    const id = setInterval(() => {
      const elapsed = Date.now() - start;
      const t = Math.min(1, elapsed / durationMs);
      const eased = 1 - Math.pow(1 - t, 3);
      setDisplay(Math.round(target * eased));
      if (t >= 1) clearInterval(id);
    }, 16);
    return () => clearInterval(id);
  }, [value, durationMs]);

  return (
    <Text style={style}>
      {prefix}
      {display.toLocaleString("en-IN")}
      {suffix}
    </Text>
  );
}
