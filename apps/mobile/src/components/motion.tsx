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

interface FlipCard3DProps {
  flipped: boolean;
  front: React.ReactNode;
  back: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}

/**
 * Interactive 3D Y-axis card flip (`perspective: 1100`, `rotateY: 0 -> 180deg`).
 * Both faces run strictly on the native UI thread via Reanimated worklets.
 */
export function FlipCard3D({ flipped, front, back, style }: FlipCard3DProps) {
  const progress = useSharedValue(flipped ? 1 : 0);

  React.useEffect(() => {
    progress.value = withSpring(flipped ? 1 : 0, {
      damping: 18,
      stiffness: 180,
      mass: 0.9,
    });
  }, [flipped, progress]);

  const frontStyle = useAnimatedStyle(() => ({
    transform: [
      { perspective: 1100 },
      { rotateY: `${interpolate(progress.value, [0, 1], [0, 180])}deg` },
    ],
    opacity: progress.value < 0.5 ? 1 : 0,
    backfaceVisibility: "hidden",
  }));

  const backStyle = useAnimatedStyle(() => ({
    transform: [
      { perspective: 1100 },
      { rotateY: `${interpolate(progress.value, [0, 1], [-180, 0])}deg` },
    ],
    opacity: progress.value >= 0.5 ? 1 : 0,
    backfaceVisibility: "hidden",
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
  }));

  return (
    <Animated.View style={[{ position: "relative" }, style]}>
      <Animated.View pointerEvents={flipped ? "none" : "auto"} style={frontStyle}>
        {front}
      </Animated.View>
      <Animated.View pointerEvents={flipped ? "auto" : "none"} style={backStyle}>
        {back}
      </Animated.View>
    </Animated.View>
  );
}
