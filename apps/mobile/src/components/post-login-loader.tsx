import React, { useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";
import Animated, { FadeIn, FadeInDown } from "react-native-reanimated";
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

export function PostLoginLoader({ role, onDone }: PostLoginLoaderProps) {
  const c = useAppColors();
  const [stepIdx, setStepIdx] = useState(0);
  const messages = role === "owner" ? OWNER_STEPS : SEEKER_STEPS;

  useEffect(() => {
    const t1 = setTimeout(() => setStepIdx(1), 900);
    const t2 = setTimeout(() => setStepIdx(2), 1800);
    const doneTimer = setTimeout(() => onDone(), 2550);

    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(doneTimer);
    };
  }, [onDone]);

  return (
    <View style={[styles.container, { backgroundColor: c.aubergine }]}>
      <StayFinderLogoAssemble
        size={148}
        showWordmark
        layout="stack"
        variant="light"
        playKey={role}
        subtitle={
          role === "owner" ? "Owner Studio Workspace" : "Verified PGs & Rooms"
        }
      />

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
    borderColor: "rgba(255,255,255,0.14)",
  },
  statusText: {
    fontFamily: FONT_FAMILY.medium,
    fontSize: 13,
    color: "#EDEBF0",
    letterSpacing: -0.1,
  },
});

export { DISPLAY_FONT };
