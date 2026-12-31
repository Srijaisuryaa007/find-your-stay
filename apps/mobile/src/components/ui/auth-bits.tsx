import React, { useEffect, useRef, useState } from "react";
import {
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextInputProps,
} from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import Ionicons from "@expo/vector-icons/Ionicons";
import * as Haptics from "expo-haptics";
import { DISPLAY_FONT, FONT_FAMILY, RADIUS, useAppColors } from "@/theme/tokens";

/**
 * React Bits `ElasticSwitch`-inspired sliding segmented control.
 * Thumb glides elastically between Log In & Sign Up with spring physics.
 */
export function ElasticTabSwitch({
  options,
  value,
  onChange,
}: {
  options: [{ key: string; label: string }, { key: string; label: string }];
  value: string;
  onChange: (key: string) => void;
}) {
  const c = useAppColors();
  const [width, setWidth] = useState(0);
  const activeIdx = value === options[0].key ? 0 : 1;
  const x = useSharedValue(0);

  useEffect(() => {
    if (width <= 0) return;
    const half = (width - 8) / 2;
    x.value = withSpring(activeIdx === 0 ? 0 : half, {
      damping: 18,
      stiffness: 260,
      mass: 0.8,
    });
  }, [activeIdx, width, x]);

  const thumbStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: x.value }],
  }));

  return (
    <View
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
      style={[styles.switchTrack, { backgroundColor: c.secondaryBg }]}
    >
      {width > 0 ? (
        <Animated.View
          style={[
            styles.switchThumb,
            {
              width: (width - 8) / 2,
              backgroundColor: c.card,
              shadowColor: c.aubergine,
            },
            thumbStyle,
          ]}
        />
      ) : null}
      {options.map((opt) => {
        const active = value === opt.key;
        return (
          <Pressable
            key={opt.key}
            onPress={() => {
              if (!active) {
                void Haptics.selectionAsync();
                onChange(opt.key);
              }
            }}
            style={styles.switchOption}
          >
            <Text
              style={[
                styles.switchLabel,
                {
                  color: active ? c.aubergine : c.textMuted,
                  fontFamily: active ? DISPLAY_FONT.bold : FONT_FAMILY.medium,
                },
              ]}
            >
              {opt.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

/**
 * React Bits focus-highlight input field (`StarBorder` / clean border glow).
 * Highlights border & icon when focused and shows optional right validation slot.
 */
export function FocusField({
  label,
  icon,
  valid = false,
  badgeText,
  rightSlot,
  accentColor,
  ...inputProps
}: TextInputProps & {
  label: string;
  icon: React.ComponentProps<typeof Ionicons>["name"];
  valid?: boolean;
  badgeText?: string;
  rightSlot?: React.ReactNode;
  accentColor?: string;
}) {
  const c = useAppColors();
  const [focused, setFocused] = useState(false);
  const ring = useSharedValue(0);

  useEffect(() => {
    ring.value = withTiming(focused ? 1 : 0, {
      duration: 160,
      easing: Easing.out(Easing.cubic),
    });
  }, [focused, ring]);

  const activeColor = accentColor ?? c.aubergine;

  const boxStyle = useAnimatedStyle(() => ({
    borderColor: focused ? activeColor : valid ? c.emerald : c.border,
    backgroundColor: focused ? c.card : c.bg,
    borderWidth: focused ? 1.5 : 1,
  }));

  return (
    <View>
      <View style={styles.labelRow}>
        <Text style={[styles.label, { color: focused ? activeColor : c.textMuted }]}>
          {label}
        </Text>
        {badgeText ? (
          <View
            style={[
              styles.detectBadge,
              { backgroundColor: valid ? c.emeraldBg : c.secondaryBg },
            ]}
          >
            {valid ? <Ionicons name="checkmark" size={11} color={c.emeraldText} /> : null}
            <Text
              style={[
                styles.detectBadgeText,
                { color: valid ? c.emeraldText : c.textMuted },
              ]}
            >
              {badgeText}
            </Text>
          </View>
        ) : null}
      </View>
      <Animated.View style={[styles.inputRow, boxStyle]}>
        <Ionicons
          name={icon}
          size={17}
          color={focused ? activeColor : valid ? c.emeraldText : c.textSubtle}
          style={styles.inputIcon}
        />
        <TextInput
          {...inputProps}
          placeholderTextColor={c.textSubtle}
          onFocus={(e) => {
            setFocused(true);
            inputProps.onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            inputProps.onBlur?.(e);
          }}
          style={[styles.flexInput, { color: c.text }, inputProps.style]}
        />
        {rightSlot}
      </Animated.View>
    </View>
  );
}

/**
 * Logical real-time password strength indicator for Sign Up mode.
 * Animates 4 segments smoothly based on length, case, numbers, and symbols.
 */
export function PasswordStrengthMeter({ password }: { password: string }) {
  const c = useAppColors();
  if (!password) return null;

  let score = 0;
  if (password.length >= 6) score += 1;
  if (password.length >= 8 && /[A-Z]/.test(password)) score += 1;
  if (/\d/.test(password)) score += 1;
  if (/[^A-Za-z0-9]/.test(password)) score += 1;

  const meta =
    score <= 1
      ? { label: "Weak — add 6+ chars & numbers", color: "#DC2626" }
      : score === 2
        ? { label: "Fair — add uppercase or symbol", color: c.gold }
        : score === 3
          ? { label: "Good password", color: "#0D9488" }
          : { label: "Strong password", color: c.emeraldText };

  return (
    <View style={styles.strengthWrap}>
      <View style={styles.strengthBars}>
        {[1, 2, 3, 4].map((seg) => (
          <View
            key={seg}
            style={[
              styles.strengthSeg,
              {
                backgroundColor: seg <= score ? meta.color : c.borderSoft,
              },
            ]}
          />
        ))}
      </View>
      <Text style={[styles.strengthLabel, { color: meta.color }]}>{meta.label}</Text>
    </View>
  );
}

/**
 * Crisp 6-digit OTP pin box input with focus glow, digit pop, and hidden native keyboard input.
 */
export function OtpPinBoxes({
  value,
  onChangeText,
  length = 6,
  accentColor,
}: {
  value: string;
  onChangeText: (val: string) => void;
  length?: number;
  accentColor?: string;
}) {
  const c = useAppColors();
  const inputRef = useRef<React.ComponentRef<typeof TextInput>>(null);
  const [focused, setFocused] = useState(false);
  const activeColor = accentColor ?? c.aubergine;

  return (
    <Pressable onPress={() => inputRef.current?.focus()} style={styles.otpWrap}>
      <View style={styles.otpRow}>
        {Array.from({ length }).map((_, i) => {
          const digit = value[i] ?? "";
          const isCurrent = focused && i === Math.min(value.length, length - 1);
          return (
            <View
              key={i}
              style={[
                styles.otpBox,
                {
                  borderColor: isCurrent ? activeColor : digit ? c.aubergine : c.border,
                  backgroundColor: isCurrent || digit ? c.card : c.bg,
                  borderWidth: isCurrent ? 1.8 : 1,
                },
              ]}
            >
              <Text style={[styles.otpDigit, { color: c.text }]}>{digit}</Text>
            </View>
          );
        })}
      </View>
      <TextInput
        ref={inputRef}
        value={value}
        onChangeText={(txt) => onChangeText(txt.replace(/\D/g, "").slice(0, length))}
        keyboardType="number-pad"
        maxLength={length}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        style={styles.hiddenOtpInput}
        caretHidden
      />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  switchTrack: {
    flexDirection: "row",
    borderRadius: RADIUS.md,
    padding: 4,
    marginBottom: 18,
    position: "relative",
  },
  switchThumb: {
    position: "absolute",
    top: 4,
    left: 4,
    bottom: 4,
    borderRadius: 10,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 2,
  },
  switchOption: {
    flex: 1,
    paddingVertical: 10,
    alignItems: "center",
    justifyContent: "center",
    zIndex: 1,
  },
  switchLabel: {
    fontSize: 13.5,
    letterSpacing: -0.1,
  },
  labelRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 6,
  },
  label: {
    fontFamily: FONT_FAMILY.semiBold,
    fontSize: 12,
  },
  detectBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 999,
  },
  detectBadgeText: {
    fontFamily: FONT_FAMILY.semiBold,
    fontSize: 10.5,
  },
  inputRow: {
    height: 52,
    borderRadius: RADIUS.md,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
  },
  inputIcon: {
    marginRight: 10,
  },
  flexInput: {
    flex: 1,
    fontFamily: FONT_FAMILY.regular,
    fontSize: 15,
    paddingVertical: 0,
  },
  strengthWrap: {
    marginTop: 8,
    gap: 5,
  },
  strengthBars: {
    flexDirection: "row",
    gap: 5,
  },
  strengthSeg: {
    flex: 1,
    height: 3.5,
    borderRadius: 999,
  },
  strengthLabel: {
    fontFamily: FONT_FAMILY.medium,
    fontSize: 11.5,
  },
  otpWrap: {
    position: "relative",
    marginVertical: 4,
  },
  otpRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 8,
  },
  otpBox: {
    flex: 1,
    height: 54,
    borderRadius: RADIUS.md,
    alignItems: "center",
    justifyContent: "center",
  },
  otpDigit: {
    fontFamily: DISPLAY_FONT.bold,
    fontSize: 22,
    fontVariant: ["tabular-nums"],
  },
  hiddenOtpInput: {
    position: "absolute",
    opacity: 0.01,
    height: 54,
    width: "100%",
  },
});
