import React from "react";
import { ActivityIndicator, StyleSheet, Text, type StyleProp, type ViewStyle } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import { SpringPressable } from "@/components/motion";
import { FONT_FAMILY, RADIUS, useAppColors } from "@/theme/tokens";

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
  style,
}: AppButtonProps) {
  const c = useAppColors();

  const palette = {
    primary: { bg: c.aubergine, fg: "#FFFFFF", border: c.aubergine },
    accent: { bg: c.gold, fg: "#FFFFFF", border: c.gold },
    secondary: { bg: c.secondaryBg, fg: c.text, border: c.borderSoft },
    outline: { bg: c.card, fg: c.aubergine, border: c.border },
    danger: { bg: c.dangerBg, fg: c.danger, border: c.danger },
    ghost: { bg: "transparent", fg: c.aubergine, border: "transparent" },
  }[variant];

  const isDisabled = disabled || loading;

  return (
    <SpringPressable
      haptic={!isDisabled}
      disabled={isDisabled}
      onPress={onPress}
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
  },
  label: {
    fontFamily: FONT_FAMILY.semiBold,
    letterSpacing: -0.15,
  },
});
