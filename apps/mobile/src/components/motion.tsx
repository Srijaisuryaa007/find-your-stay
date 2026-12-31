import React from "react";
import { Pressable, type PressableProps, type StyleProp, type ViewStyle } from "react-native";
import Animated, {
  Extrapolation,
  FadeInDown,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  type SharedValue,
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

interface TiltCard3DProps extends Omit<PressableProps, "style"> {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  tiltDeg?: number;
  scaleTo?: number;
  haptic?: boolean;
}

/**
 * Physical 3D card press with GPU perspective tilt (`rotateX` + `scale`).
 * Zero JS-thread overhead — runs entirely in Reanimated worklets.
 */
export function TiltCard3D({
  children,
  style,
  tiltDeg = 2.6,
  scaleTo = 0.98,
  haptic = false,
  onPressIn,
  onPressOut,
  onPress,
  ...rest
}: TiltCard3DProps) {
  const pressed = useSharedValue(0);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [
      { perspective: 900 },
      { scale: interpolate(pressed.value, [0, 1], [1, scaleTo]) },
      { rotateX: `${interpolate(pressed.value, [0, 1], [0, tiltDeg])}deg` },
      { translateY: interpolate(pressed.value, [0, 1], [0, 2]) },
    ],
  }));

  return (
    <AnimatedPressable
      {...rest}
      style={[animatedStyle, style]}
      onPressIn={(e) => {
        pressed.value = withSpring(1, MOTION.springSnappy);
        onPressIn?.(e);
      }}
      onPressOut={(e) => {
        pressed.value = withSpring(0, MOTION.springSnappy);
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

interface ParallaxHeroProps {
  scrollY: SharedValue<number>;
  height: number;
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}

/**
 * Scroll-linked 3D depth parallax container for hero imagery on detail screens.
 */
export function ParallaxHero({ scrollY, height, children, style }: ParallaxHeroProps) {
  const animatedStyle = useAnimatedStyle(() => {
    const translateY = interpolate(
      scrollY.value,
      [-height, 0, height],
      [-height * 0.35, 0, height * 0.28],
      Extrapolation.CLAMP,
    );
    const scale = interpolate(
      scrollY.value,
      [-height, 0, height],
      [1.22, 1, 1.04],
      Extrapolation.CLAMP,
    );
    return {
      transform: [{ translateY }, { scale }],
    };
  });

  return <Animated.View style={[style, animatedStyle]}>{children}</Animated.View>;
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
        .duration(240)
        .springify()
        .damping(MOTION.springGentle.damping)
        .stiffness(MOTION.springGentle.stiffness)}
      style={style}
    >
      {children}
    </Animated.View>
  );
}
