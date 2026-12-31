import React, { useEffect } from "react";
import { ActivityIndicator, StyleSheet, Text, type StyleProp, type ViewStyle } from "react-native";
import Animated, {
  Easing,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from "react-native-reanimated";
import Ionicons from "@expo/vector-icons/Ionicons";
import { SpringPressable } from "@/components/motion";
import { DISPLAY_FONT, RADIUS, useAppColors } from "@/theme/tokens";

export type AppButtonVariant = "primary" | "accent" | "secondary" | "outline" | "danger" | "ghost";
export type AppButtonSize = "sm" | "md" | "lg";

interface AppButtonProps {
  label: string;
  onPress: () => void;
  variant?: AppButtonVariant;
  size?: AppButtonSize;
  leftIcon?: React.ComponentProps<typeof Ionicons>["name"];
  rightIcon?: React.ComponentProps<typeof Ionicons>["name"];
  loading?: boolean;
  disabled?: boolean;
  fullWidth?: boolean;
  shimmer?: boolean;
  style?: StyleProp<ViewStyle>;
}

const HEIGHT_MAP: Record<AppButtonSize, number> = {
  sm: 40,
  md: 48,
  lg: 52,
};

const FONT_SIZE_MAP: Record<AppButtonSize, number> = {
  sm: 13,
  md: 14.5,
  lg: 15,
};

export function AppButton({
  label,
  onPress,
  variant = "primary",
  size = "md",
  leftIcon,
  rightIcon,
  loading = false,
  disabled = false,
  fullWidth = false,
  shimmer = variant === "primary" || variant === "accent",
  style,
}: AppButtonProps) {
  const c = useAppColors();
  const sweep = useSharedValue(-1);

  const palette = {
    primary: { bg: c.aubergine, fg: "#FFFFFF", border: c.aubergine },
    accent: { bg: c.gold, fg: "#FFFFFF", border: c.gold },
    secondary: { bg: c.secondaryBg, fg: c.text, border: c.borderSoft },
    outline: { bg: c.card, fg: c.aubergine, border: c.border },
    danger: { bg: c.dangerBg, fg: c.danger, border: c.danger },
    ghost: { bg: "transparent", fg: c.aubergine, border: "transparent" },
  }[variant];

  const isDisabled = disabled || loading;

  useEffect(() => {
    if (!shimmer || isDisabled) return;
    sweep.value = withRepeat(
      withSequence(
        withDelay(2200, withTiming(1.6, { duration: 820, easing: Easing.inOut(Easing.cubic) })),
        withTiming(-1, { duration: 0 }),
      ),
      -1,
      false,
    );
  }, [shimmer, isDisabled, sweep]);

  const sheenStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: interpolate(sweep.value, [-1, 1.6], [-160, 380]) },
      { rotate: "22deg" },
    ],
    opacity: interpolate(sweep.value, [-1, -0.4, 0.5, 1.3, 1.6], [0, 0.22, 0.28, 0.1, 0]),
  }));

  return (
    <SpringPressable
      haptic={!isDisabled}
      disabled={isDisabled}
      onPress={onPress}
      scaleTo={0.965}
      style={[
        styles.base,
        {
          height: HEIGHT_MAP[size],
          backgroundColor: palette.bg,
          borderColor: palette.border,
          borderWidth: variant === "ghost" ? 0 : 1,
          opacity: isDisabled ? 0.55 : 1,
          width: fullWidth ? "100%" : undefined,
        },
        style,
      ]}
    >
      {shimmer && !isDisabled ? (
        <Animated.View pointerEvents="none" style={[styles.sheen, sheenStyle]} />
      ) : null}
      {loading ? (
        <ActivityIndicator size="small" color={palette.fg} />
      ) : (
        <>
          {leftIcon ? <Ionicons name={leftIcon} size={16} color={palette.fg} /> : null}
          <Text
            style={[
              styles.label,
              {
                color: palette.fg,
                fontSize: FONT_SIZE_MAP[size],
              },
            ]}
            numberOfLines={1}
          >
            {label}
          </Text>
          {rightIcon ? <Ionicons name={rightIcon} size={16} color={palette.fg} /> : null}
        </>
      )}
    </SpringPressable>
  );
}

const styles = StyleSheet.create({
  base: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 7,
    paddingHorizontal: 18,
    borderRadius: RADIUS.md,
    overflow: "hidden",
    position: "relative",
  },
  sheen: {
    position: "absolute",
    top: -30,
    left: 0,
    width: 38,
    height: 120,
    backgroundColor: "rgba(255, 255, 255, 0.36)",
  },
  label: {
    fontFamily: DISPLAY_FONT.semiBold,
    letterSpacing: -0.15,
  },
});
