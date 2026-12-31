import React, { useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";
import Animated, {
  Easing,
  FadeIn,
  FadeInDown,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from "react-native-reanimated";
import { StayFinderLogoAssemble } from "@/components/stayfinder-logo-assemble";
import { PulseDot } from "@/components/ui/kinetic";
import { DISPLAY_FONT, FONT_FAMILY, useAppColors } from "@/theme/tokens";

interface PostLoginLoaderProps {
  role: "seeker" | "owner";
  onDone: () => void;
}

const SEEKER_STEPS = [
  "Setting up your space",
  "Finding verified rooms near you",
  "Ready to explore",
];

const OWNER_STEPS = [
  "Setting up your workspace",
  "Loading your listings & leads",
  "Ready to manage",
];

/**
 * Full cinematic 3D motion-graphics brand intro:
 * - Soft radial breathing brass & teal studio halo
 * - 3 glass light-orb particles orbiting the PBR emblem
 * - Smooth camera dolly-in settle on the StayFinder 3D emblem
 * - Living PulseDot status indicator
 */
export function PostLoginLoader({ role, onDone }: PostLoginLoaderProps) {
  const c = useAppColors();
  const [stepIdx, setStepIdx] = useState(0);
  const messages = role === "owner" ? OWNER_STEPS : SEEKER_STEPS;

  const orbit = useSharedValue(0);
  const dolly = useSharedValue(0);
  const halo = useSharedValue(0);

  useEffect(() => {
    orbit.value = withRepeat(
      withTiming(Math.PI * 2, { duration: 4800, easing: Easing.linear }),
      -1,
      false,
    );
    dolly.value = withTiming(1, { duration: 900, easing: Easing.out(Easing.cubic) });
    halo.value = withRepeat(
      withTiming(1, { duration: 2200, easing: Easing.inOut(Easing.sin) }),
      -1,
      true,
    );

    const t1 = setTimeout(() => setStepIdx(1), 900);
    const t2 = setTimeout(() => setStepIdx(2), 1800);
    const doneTimer = setTimeout(() => onDone(), 2650);

    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(doneTimer);
    };
  }, [onDone, orbit, dolly, halo]);

  const stageStyle = useAnimatedStyle(() => ({
    transform: [
      { scale: interpolate(dolly.value, [0, 1], [0.86, 1]) },
      { translateY: interpolate(dolly.value, [0, 1], [16, 0]) },
    ],
    opacity: interpolate(dolly.value, [0, 0.35, 1], [0, 1, 1]),
  }));

  const outerHaloStyle = useAnimatedStyle(() => ({
    transform: [{ scale: interpolate(halo.value, [0, 1], [0.92, 1.18]) }],
    opacity: interpolate(halo.value, [0, 1], [0.22, 0.42]),
  }));

  const innerHaloStyle = useAnimatedStyle(() => ({
    transform: [{ scale: interpolate(halo.value, [0, 1], [1.08, 0.90]) }],
    opacity: interpolate(halo.value, [0, 1], [0.18, 0.34]),
  }));

  const orb1Style = useAnimatedStyle(() => ({
    transform: [
      { translateX: Math.cos(orbit.value) * 112 },
      { translateY: Math.sin(orbit.value) * 42 },
      { scale: interpolate(Math.sin(orbit.value), [-1, 1], [0.65, 1.15]) },
    ],
    opacity: interpolate(Math.sin(orbit.value), [-1, 1], [0.35, 0.95]),
  }));

  const orb2Style = useAnimatedStyle(() => ({
    transform: [
      { translateX: Math.cos(orbit.value + (2 * Math.PI) / 3) * 124 },
      { translateY: Math.sin(orbit.value + (2 * Math.PI) / 3) * 52 },
      { scale: interpolate(Math.sin(orbit.value + 2.1), [-1, 1], [0.6, 1.1]) },
    ],
    opacity: interpolate(Math.sin(orbit.value + 2.1), [-1, 1], [0.3, 0.85]),
  }));

  const orb3Style = useAnimatedStyle(() => ({
    transform: [
      { translateX: Math.cos(orbit.value + (4 * Math.PI) / 3) * 96 },
      { translateY: Math.sin(orbit.value + (4 * Math.PI) / 3) * 68 },
      { scale: interpolate(Math.sin(orbit.value + 4.2), [-1, 1], [0.65, 1.05]) },
    ],
    opacity: interpolate(Math.sin(orbit.value + 4.2), [-1, 1], [0.35, 0.9]),
  }));

  return (
    <View style={[styles.container, { backgroundColor: c.aubergineDark }]}>
      {/* Cinematic Studio Light Halos */}
      <Animated.View
        pointerEvents="none"
        style={[styles.haloOuter, { backgroundColor: c.gold }, outerHaloStyle]}
      />
      <Animated.View
        pointerEvents="none"
        style={[styles.haloInner, { backgroundColor: c.emerald }, innerHaloStyle]}
      />

      {/* Orbiting Glass Light Particles */}
      <View pointerEvents="none" style={styles.orbitStage}>
        <Animated.View style={[styles.orbBrass, { backgroundColor: c.gold }, orb1Style]} />
        <Animated.View style={[styles.orbTeal, { backgroundColor: "#14B8A6" }, orb2Style]} />
        <Animated.View style={[styles.orbGlass, orb3Style]} />
      </View>

      <Animated.View style={stageStyle}>
        <StayFinderLogoAssemble
          size={156}
          showWordmark
          layout="stack"
          variant="light"
          playKey={role}
          subtitle={
            role === "owner" ? "Owner Studio Workspace" : "Verified PGs & Rooms"
          }
        />
      </Animated.View>

      <Animated.View
        key={stepIdx}
        entering={FadeInDown.duration(240).springify().damping(18)}
        style={styles.statusPill}
      >
        <PulseDot color={role === "owner" ? c.gold : "#10B981"} size={6} />
        <Animated.Text entering={FadeIn.duration(200)} style={styles.statusText}>
          {messages[stepIdx]}
        </Animated.Text>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 32,
    overflow: "hidden",
  },
  haloOuter: {
    position: "absolute",
    width: 260,
    height: 260,
    borderRadius: 130,
    top: "30%",
  },
  haloInner: {
    position: "absolute",
    width: 190,
    height: 190,
    borderRadius: 95,
    top: "34%",
  },
  orbitStage: {
    position: "absolute",
    width: 280,
    height: 200,
    top: "33%",
    alignItems: "center",
    justifyContent: "center",
  },
  orbBrass: {
    position: "absolute",
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  orbTeal: {
    position: "absolute",
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  orbGlass: {
    position: "absolute",
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: "rgba(255,255,255,0.45)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.7)",
  },
  statusPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginTop: 34,
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 999,
    backgroundColor: "rgba(255,255,255,0.10)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.16)",
  },
  statusText: {
    fontFamily: FONT_FAMILY.medium,
    fontSize: 13,
    color: "#EDEBF0",
    letterSpacing: -0.1,
  },
});

export { DISPLAY_FONT };
