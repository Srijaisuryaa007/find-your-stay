import React, { useEffect } from "react";
import { StyleSheet, View } from "react-native";
import Animated, {
  Easing,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from "react-native-reanimated";
import { RADIUS, useAppColors } from "@/theme/tokens";

/**
 * Silky Airbnb-style shimmering skeleton placeholder for room cards while fetching.
 */
export function RoomSkeletonCard() {
  const c = useAppColors();
  const pulse = useSharedValue(0);

  useEffect(() => {
    pulse.value = withRepeat(
      withTiming(1, { duration: 1050, easing: Easing.inOut(Easing.sin) }),
      -1,
      true,
    );
  }, [pulse]);

  const shimmerStyle = useAnimatedStyle(() => ({
    opacity: interpolate(pulse.value, [0, 1], [0.45, 0.92]),
  }));

  return (
    <View style={styles.card}>
      <Animated.View
        style={[styles.image, { backgroundColor: c.borderSoft }, shimmerStyle]}
      />
      <View style={styles.meta}>
        <View style={styles.rowBetween}>
          <Animated.View
            style={[
              styles.bar,
              { width: "68%", height: 15, backgroundColor: c.borderSoft },
              shimmerStyle,
            ]}
          />
          <Animated.View
            style={[
              styles.bar,
              { width: "16%", height: 13, backgroundColor: c.borderSoft },
              shimmerStyle,
            ]}
          />
        </View>
        <Animated.View
          style={[
            styles.bar,
            { width: "84%", height: 12, backgroundColor: c.borderSoft },
            shimmerStyle,
          ]}
        />
        <Animated.View
          style={[
            styles.bar,
            { width: "42%", height: 16, marginTop: 4, backgroundColor: c.borderSoft },
            shimmerStyle,
          ]}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    marginBottom: 22,
  },
  image: {
    width: "100%",
    aspectRatio: 16 / 10,
    borderRadius: RADIUS.lg,
  },
  meta: {
    marginTop: 10,
    gap: 8,
  },
  rowBetween: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  bar: {
    borderRadius: 8,
  },
});
