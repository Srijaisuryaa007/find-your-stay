import React, { useEffect, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { StayFinderLoader3D } from "@/components/stayfinder-loader-3d";
import { FONT_FAMILY, TYPOGRAPHY, useAppColors } from "@/theme/tokens";

interface PostLoginLoaderProps {
  role: "seeker" | "owner";
  onDone: () => void;
}

const SEEKER_STEPS = [
  "Setting up your space",
  "Finding verified rooms near you",
  "Almost ready",
];

const OWNER_STEPS = [
  "Setting up your workspace",
  "Loading your listings & leads",
  "Almost ready",
];

export function PostLoginLoader({ role, onDone }: PostLoginLoaderProps) {
  const c = useAppColors();
  const [stepIdx, setStepIdx] = useState(0);
  const messages = role === "owner" ? OWNER_STEPS : SEEKER_STEPS;

  useEffect(() => {
    const t1 = setTimeout(() => setStepIdx(1), 850);
    const t2 = setTimeout(() => setStepIdx(2), 1700);
    const doneTimer = setTimeout(() => onDone(), 2600);

    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(doneTimer);
    };
  }, [onDone]);

  return (
    <View style={[styles.container, { backgroundColor: "#FFFFFF" }]}>
      <StayFinderLoader3D size={240} />

      <Text style={[styles.statusText, { color: c.text }]}>{messages[stepIdx]}</Text>
      <Text style={[styles.subText, { color: c.textMuted }]}>
        {role === "owner"
          ? "Preparing your publisher dashboard"
          : "Preparing verified stays near you"}
      </Text>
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
  statusText: {
    ...TYPOGRAPHY.title,
    fontFamily: FONT_FAMILY.semiBold,
    textAlign: "center",
    marginTop: 14,
  },
  subText: {
    ...TYPOGRAPHY.bodyMedium,
    marginTop: 6,
    textAlign: "center",
  },
});
