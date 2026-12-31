import React, { useEffect } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import * as Haptics from "expo-haptics";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAppStore } from "@/stores/app-store";
import { useTabBarStore } from "@/stores/tab-bar-store";
import { FONT_FAMILY, SHADOW, useAppColors } from "@/theme/tokens";

type RouteItem = { key: string; name: string; params?: object };
type DescriptorItem = {
  options: {
    tabBarActiveTintColor?: string;
    tabBarInactiveTintColor?: string;
    tabBarLabel?: unknown;
    title?: string;
    tabBarAccessibilityLabel?: string;
    tabBarIcon?: (props: { focused: boolean; color: string; size: number }) => React.ReactNode;
  };
};

interface FloatingTabBarProps {
  state: { index: number; routes: RouteItem[] };
  descriptors: Record<string, DescriptorItem>;
  navigation: {
    emit: (event: { type: "tabPress" | "tabLongPress"; target: string; canPreventDefault?: boolean }) => {
      defaultPrevented?: boolean;
    };
    navigate: (name: string, params?: object) => void;
  };
}

/**
 * YouTube-style auto-hiding floating pill bottom tab bar.
 * Smoothly slides down when scrolling through rooms and springs back up
 * when scrolling toward the top or switching tabs.
 */
export function FloatingTabBar({ state, descriptors, navigation }: FloatingTabBarProps) {
  const c = useAppColors();
  const insets = useSafeAreaInsets();
  const visible = useTabBarStore((s) => s.visible);
  const showTabBar = useTabBarStore((s) => s.show);
  const onboardingIntent = useAppStore((s) => s.onboardingIntent);
  const isOwnerMode = onboardingIntent === "owner";

  const bottomOffset = Math.max(insets.bottom, 14);
  const hideDistance = 64 + bottomOffset + 24;

  const translateY = useSharedValue(0);
  const opacity = useSharedValue(1);

  // Always reveal the tab bar whenever the active route changes
  useEffect(() => {
    showTabBar();
  }, [state.index, showTabBar]);

  useEffect(() => {
    if (visible) {
      translateY.value = withSpring(0, { damping: 20, stiffness: 280, mass: 0.85 });
      opacity.value = withTiming(1, { duration: 180, easing: Easing.out(Easing.cubic) });
    } else {
      translateY.value = withTiming(hideDistance, {
        duration: 220,
        easing: Easing.out(Easing.cubic),
      });
      opacity.value = withTiming(0, { duration: 160, easing: Easing.out(Easing.cubic) });
    }
  }, [visible, hideDistance, translateY, opacity]);

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: translateY.value }],
    opacity: opacity.value,
  }));

  return (
    <Animated.View
      pointerEvents={visible ? "box-none" : "none"}
      style={[
        styles.outer,
        { bottom: bottomOffset },
        animStyle,
      ]}
    >
      <View
        style={[
          styles.pill,
          SHADOW.lg,
          {
            backgroundColor: c.card,
            borderColor: c.borderSoft,
          },
        ]}
      >
        {state.routes.map((route: (typeof state.routes)[number], index: number) => {
          const { options } = descriptors[route.key];
          // Strictly separate Seeker & Owner tabs and hide admin route
          if (route.name === "admin") return null;
          if (isOwnerMode && route.name === "saved") return null;
          if (!isOwnerMode && route.name === "owner") return null;

          const isFocused = state.index === index;
          const color = isFocused
            ? (options.tabBarActiveTintColor ?? c.aubergine)
            : (options.tabBarInactiveTintColor ?? c.textSubtle);

          const label =
            typeof options.tabBarLabel === "string"
              ? options.tabBarLabel
              : typeof options.title === "string"
                ? options.title
                : route.name;

          const onPress = () => {
            const event = navigation.emit({
              type: "tabPress",
              target: route.key,
              canPreventDefault: true,
            });
            if (!isFocused && !event.defaultPrevented) {
              void Haptics.selectionAsync();
              navigation.navigate(route.name, route.params);
            }
          };

          const onLongPress = () => {
            navigation.emit({
              type: "tabLongPress",
              target: route.key,
            });
          };

          return (
            <Pressable
              key={route.key}
              accessibilityRole="button"
              accessibilityState={isFocused ? { selected: true } : {}}
              accessibilityLabel={options.tabBarAccessibilityLabel}
              onPress={onPress}
              onLongPress={onLongPress}
              style={styles.item}
            >
              {options.tabBarIcon?.({
                focused: isFocused,
                color: typeof color === "string" ? color : c.textSubtle,
                size: 23,
              })}
              <Text style={[styles.label, { color: typeof color === "string" ? color : c.textSubtle }]} numberOfLines={1}>
                {label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  outer: {
    position: "absolute",
    left: 20,
    right: 20,
    zIndex: 40,
  },
  pill: {
    flexDirection: "row",
    alignItems: "center",
    height: 64,
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 10,
  },
  item: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 8,
  },
  label: {
    fontFamily: FONT_FAMILY.semiBold,
    fontSize: 11,
    letterSpacing: 0.1,
    marginTop: 2,
  },
});
