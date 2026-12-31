import React, { useEffect } from "react";
import { Modal, Pressable, StyleSheet, Text, View } from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import Ionicons from "@expo/vector-icons/Ionicons";
import * as Haptics from "expo-haptics";
import { create } from "zustand";
import { SpringPressable } from "@/components/motion";
import { DISPLAY_FONT, FONT_FAMILY, RADIUS, SHADOW, useAppColors } from "@/theme/tokens";

export type AppAlertTone = "default" | "locked" | "success" | "danger";

export interface AppAlertButton {
  text: string;
  style?: "default" | "cancel" | "destructive";
  onPress?: () => void;
}

interface AppAlertPayload {
  title: string;
  message?: string;
  buttons: AppAlertButton[];
  tone: AppAlertTone;
  icon?: React.ComponentProps<typeof Ionicons>["name"];
}

interface AppAlertState {
  visible: boolean;
  payload: AppAlertPayload | null;
  show: (payload: AppAlertPayload) => void;
  hide: () => void;
}

const useAppAlertStore = create<AppAlertState>((set) => ({
  visible: false,
  payload: null,
  show: (payload) => set({ visible: true, payload }),
  hide: () => set({ visible: false }),
}));

function inferTone(title: string, buttons: AppAlertButton[]): AppAlertTone {
  if (buttons.some((b) => b.style === "destructive")) return "danger";
  const lower = title.toLowerCase();
  if (lower.includes("protected") || lower.includes("locked") || lower.includes("required")) {
    return "locked";
  }
  if (lower.includes("delete") || lower.includes("failed") || lower.includes("error")) {
    return "danger";
  }
  if (lower.includes("requested") || lower.includes("saved") || lower.includes("verified") || lower.includes("sent") || lower.includes("success")) {
    return "success";
  }
  return "default";
}

/**
 * Drop-in editorial replacement for React Native's plain `Alert.alert`.
 * Matches `Alert.alert(title, message, buttons)` signature with automatic
 * semantic icon tinting, haptic feedback, and Emil Kowalski spring/exit timing.
 */
export function appAlert(
  title: string,
  message?: string,
  buttons?: AppAlertButton[],
  options?: { tone?: AppAlertTone; icon?: React.ComponentProps<typeof Ionicons>["name"] },
) {
  const resolvedButtons: AppAlertButton[] =
    buttons && buttons.length > 0 ? buttons : [{ text: "OK", style: "default" }];
  const tone = options?.tone ?? inferTone(title, resolvedButtons);

  if (tone === "danger") {
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
  } else if (tone === "success") {
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  } else {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  }

  useAppAlertStore.getState().show({
    title,
    message,
    buttons: resolvedButtons,
    tone,
    icon: options?.icon,
  });
}

const TONE_META: Record<
  AppAlertTone,
  { icon: React.ComponentProps<typeof Ionicons>["name"]; bg: string; fg: string }
> = {
  default: { icon: "information-circle-outline", bg: "#F2EFF6", fg: "#241B2F" },
  locked: { icon: "lock-closed-outline", bg: "#F6EFE0", fg: "#8A5E0A" },
  success: { icon: "checkmark-circle-outline", bg: "#E6F2F0", fg: "#0F6259" },
  danger: { icon: "alert-circle-outline", bg: "#F8ECEC", fg: "#B91C1C" },
};

/**
 * Global host mounted once in `app/_layout.tsx`.
 * Uses `scale(0.94)` -> `1` spring entrance and faster `140ms` ease-out exit.
 */
export function AppAlertHost() {
  const c = useAppColors();
  const visible = useAppAlertStore((s) => s.visible);
  const payload = useAppAlertStore((s) => s.payload);
  const hide = useAppAlertStore((s) => s.hide);

  const backdrop = useSharedValue(0);
  const cardScale = useSharedValue(0.94);
  const cardOpacity = useSharedValue(0);

  useEffect(() => {
    if (visible) {
      backdrop.value = withTiming(1, { duration: 180, easing: Easing.out(Easing.cubic) });
      cardOpacity.value = withTiming(1, { duration: 160, easing: Easing.out(Easing.cubic) });
      cardScale.value = withSpring(1, { damping: 20, stiffness: 320, mass: 0.85 });
    } else {
      backdrop.value = withTiming(0, { duration: 130, easing: Easing.out(Easing.cubic) });
      cardOpacity.value = withTiming(0, { duration: 120, easing: Easing.out(Easing.cubic) });
      cardScale.value = withTiming(0.95, { duration: 130, easing: Easing.out(Easing.cubic) });
    }
  }, [visible, backdrop, cardScale, cardOpacity]);

  const backdropStyle = useAnimatedStyle(() => ({
    opacity: backdrop.value,
  }));

  const cardStyle = useAnimatedStyle(() => ({
    opacity: cardOpacity.value,
    transform: [{ scale: cardScale.value }],
  }));

  if (!payload) return null;

  const meta = TONE_META[payload.tone];
  const iconName = payload.icon ?? meta.icon;
  const isStacked = payload.buttons.length > 2;

  function handlePress(btn: AppAlertButton) {
    hide();
    if (btn.onPress) {
      setTimeout(() => btn.onPress?.(), 90);
    }
  }

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      statusBarTranslucent
      onRequestClose={hide}
    >
      <View style={styles.root}>
        <Animated.View style={[styles.backdrop, backdropStyle]}>
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={() => {
              const cancelBtn = payload.buttons.find((b) => b.style === "cancel");
              if (cancelBtn || payload.buttons.length === 1) {
                handlePress(cancelBtn ?? payload.buttons[0]);
              }
            }}
          />
        </Animated.View>

        <Animated.View
          style={[
            styles.card,
            SHADOW.lg,
            { backgroundColor: c.card, borderColor: c.borderSoft },
            cardStyle,
          ]}
        >
          <View style={[styles.iconBadge, { backgroundColor: meta.bg }]}>
            <Ionicons name={iconName} size={22} color={meta.fg} />
          </View>

          <Text style={[styles.title, { color: c.text }]}>{payload.title}</Text>
          {payload.message ? (
            <Text style={[styles.message, { color: c.textMuted }]}>{payload.message}</Text>
          ) : null}

          <View style={[styles.btnRow, isStacked && styles.btnCol]}>
            {payload.buttons.map((btn, idx) => {
              const isCancel = btn.style === "cancel";
              const isDestructive = btn.style === "destructive";
              const bg = isDestructive
                ? c.danger
                : isCancel
                  ? c.secondaryBg
                  : payload.tone === "locked"
                    ? c.aubergine
                    : c.aubergine;
              const fg = isCancel ? c.text : "#FFFFFF";

              return (
                <SpringPressable
                  key={`${btn.text}-${idx}`}
                  haptic
                  scaleTo={0.965}
                  onPress={() => handlePress(btn)}
                  style={[
                    styles.btn,
                    !isStacked && { flex: 1 },
                    {
                      backgroundColor: bg,
                      borderColor: isCancel ? c.borderSoft : bg,
                      borderWidth: 1,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.btnText,
                      {
                        color: fg,
                        fontFamily: isCancel ? FONT_FAMILY.semiBold : DISPLAY_FONT.bold,
                      },
                    ]}
                    numberOfLines={1}
                    adjustsFontSizeToFit
                  >
                    {btn.text}
                  </Text>
                </SpringPressable>
              );
            })}
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 24,
  },
  backdrop: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: "rgba(25, 18, 33, 0.56)",
  },
  card: {
    width: "100%",
    maxWidth: 356,
    borderRadius: 24,
    borderWidth: 1,
    padding: 22,
  },
  iconBadge: {
    width: 44,
    height: 44,
    borderRadius: RADIUS.md,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 14,
  },
  title: {
    fontFamily: DISPLAY_FONT.bold,
    fontSize: 19,
    lineHeight: 24,
    letterSpacing: -0.35,
  },
  message: {
    fontFamily: FONT_FAMILY.regular,
    fontSize: 14,
    lineHeight: 21,
    marginTop: 7,
  },
  btnRow: {
    flexDirection: "row",
    gap: 10,
    marginTop: 22,
  },
  btnCol: {
    flexDirection: "column",
  },
  btn: {
    height: 48,
    borderRadius: RADIUS.md,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 14,
  },
  btnText: {
    fontSize: 14,
    letterSpacing: -0.15,
  },
});
