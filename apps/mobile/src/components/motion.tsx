import React from "react";
import { Pressable, type PressableProps, type StyleProp, type ViewStyle } from "react-native";
import Animated, {
  FadeInDown,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from "react-native-reanimated";
import * as Haptics from "expo-haptics";
import { MOTION } from "@/theme/tokens";

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

interface SpringPressableProps extends Omit<PressableProps, "style"> {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  scaleTo?: number;
  haptic?: boolean;
}

/**
 * Tactile pressable inspired by Framer Motion `whileTap` & GSAP spring curves.
 * Runs 100% on the native UI thread via Reanimated worklets.
 */
export function SpringPressable({
  children,
  style,
  scaleTo = MOTION.pressScale,
  haptic = false,
  onPressIn,
  onPressOut,
  onPress,
  ...rest
}: SpringPressableProps) {
  const scale = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  return (
    <AnimatedPressable
      {...rest}
      style={[animatedStyle, style]}
      onPressIn={(e) => {
        scale.value = withSpring(scaleTo, MOTION.springSnappy);
        onPressIn?.(e);
      }}
      onPressOut={(e) => {
        scale.value = withSpring(1, MOTION.springSnappy);
        onPressOut?.(e);
      }}
      onPress={(e) => {
        if (haptic) {
          void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        }
        onPress?.(e);
      }}
    >
      {children}
    </AnimatedPressable>
  );
}

interface StaggerCardProps {
  children: React.ReactNode;
  index?: number;
  style?: StyleProp<ViewStyle>;
}

/**
 * Subtle staggered card entrance inspired by GSAP ScrollTrigger stagger & React Bits reveals.
 * Capped delay so long lists never feel sluggish.
 */
export function StaggerCard({ children, index = 0, style }: StaggerCardProps) {
  const delay = Math.min(index, 6) * 45;
  return (
    <Animated.View
      entering={FadeInDown.delay(delay)
        .duration(260)
        .springify()
        .damping(MOTION.springGentle.damping)
        .stiffness(MOTION.springGentle.stiffness)}
      style={style}
    >
      {children}
    </Animated.View>
  );
}
