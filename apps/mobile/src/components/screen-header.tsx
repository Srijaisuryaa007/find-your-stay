import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AeroShardsBg } from "@/components/aero-shards-bg";
import { SplitText } from "@/components/ui/kinetic";
import { TYPOGRAPHY, useAppColors } from "@/theme/tokens";

interface ScreenHeaderProps {
  eyebrow: string;
  title: string;
  rightSlot?: React.ReactNode;
  children?: React.ReactNode;
}

export function ScreenHeader({ eyebrow, title, rightSlot, children }: ScreenHeaderProps) {
  const c = useAppColors();
  const insets = useSafeAreaInsets();

  return (
    <View
      style={[
        styles.wrapper,
        {
          backgroundColor: c.aubergine,
          paddingTop: insets.top + 8,
          shadowColor: c.aubergineDark,
        },
      ]}
    >
      <AeroShardsBg shardColor="#896ABD" accentColor="#A855F7" />
      <View style={styles.topRow}>
        <View style={{ flex: 1, paddingRight: 12 }}>
          <Text style={[styles.eyebrow, { color: c.headerSubtle }]}>{eyebrow}</Text>
          <SplitText key={title} text={title} style={styles.title} staggerMs={36} />
        </View>
        {rightSlot ? <View style={styles.rightSlot}>{rightSlot}</View> : null}
      </View>
      {children ? <View style={styles.body}>{children}</View> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    paddingHorizontal: 20,
    paddingBottom: 20,
    borderBottomLeftRadius: 30,
    borderBottomRightRadius: 30,
    overflow: "hidden",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.16,
    shadowRadius: 18,
    elevation: 6,
    zIndex: 10,
  },
  topRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  eyebrow: {
    ...TYPOGRAPHY.eyebrow,
    marginBottom: 3,
  },
  title: {
    ...TYPOGRAPHY.display,
    color: "#FFFFFF",
  },
  rightSlot: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  body: {
    marginTop: 14,
  },
});
