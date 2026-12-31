import React, { useEffect } from "react";
import { StyleSheet, View } from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
  type SharedValue,
} from "react-native-reanimated";

const HERO_FRAMES = [
  require("../../assets/hero_room_frames/frame_00.webp"),
  require("../../assets/hero_room_frames/frame_01.webp"),
  require("../../assets/hero_room_frames/frame_02.webp"),
  require("../../assets/hero_room_frames/frame_03.webp"),
  require("../../assets/hero_room_frames/frame_04.webp"),
  require("../../assets/hero_room_frames/frame_05.webp"),
  require("../../assets/hero_room_frames/frame_06.webp"),
  require("../../assets/hero_room_frames/frame_07.webp"),
  require("../../assets/hero_room_frames/frame_08.webp"),
  require("../../assets/hero_room_frames/frame_09.webp"),
  require("../../assets/hero_room_frames/frame_10.webp"),
  require("../../assets/hero_room_frames/frame_11.webp"),
  require("../../assets/hero_room_frames/frame_12.webp"),
  require("../../assets/hero_room_frames/frame_13.webp"),
  require("../../assets/hero_room_frames/frame_14.webp"),
  require("../../assets/hero_room_frames/frame_15.webp"),
  require("../../assets/hero_room_frames/frame_16.webp"),
  require("../../assets/hero_room_frames/frame_17.webp"),
  require("../../assets/hero_room_frames/frame_18.webp"),
  require("../../assets/hero_room_frames/frame_19.webp"),
  require("../../assets/hero_room_frames/frame_20.webp"),
  require("../../assets/hero_room_frames/frame_21.webp"),
  require("../../assets/hero_room_frames/frame_22.webp"),
  require("../../assets/hero_room_frames/frame_23.webp"),
];

const FRAME_COUNT = HERO_FRAMES.length;
const LOOP_MS = 2800;

const HeroFrame = React.memo(function HeroFrame({
  src,
  index,
  progress,
  size,
}: {
  src: number;
  index: number;
  progress: SharedValue<number>;
  size: number;
}) {
  const animatedStyle = useAnimatedStyle(() => {
    const current = Math.floor(progress.value) % FRAME_COUNT;
    return { opacity: current === index ? 1 : 0 };
  });

  return (
    <Animated.Image
      source={src}
      resizeMode="contain"
      fadeDuration={0}
      style={[styles.frame, { width: size, height: size }, animatedStyle]}
    />
  );
});

export function IsometricRoom3D({ size = 190 }: { size?: number }) {
  const progress = useSharedValue(0);
  const floatVal = useSharedValue(0);

  useEffect(() => {
    progress.value = withRepeat(
      withTiming(FRAME_COUNT, { duration: LOOP_MS, easing: Easing.linear }),
      -1,
      false,
    );
    floatVal.value = withRepeat(
      withTiming(1, { duration: 2400, easing: Easing.inOut(Easing.sin) }),
      -1,
      true,
    );
  }, [progress, floatVal]);

  const wrapperStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: -4 + floatVal.value * 8 }],
  }));

  return (
    <Animated.View
      renderToHardwareTextureAndroid
      style={[{ width: size, height: size }, styles.wrap, wrapperStyle]}
    >
      <View style={{ width: size, height: size }}>
        {HERO_FRAMES.map((src, idx) => (
          <HeroFrame key={idx} src={src} index={idx} progress={progress} size={size} />
        ))}
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    alignItems: "center",
    justifyContent: "center",
  },
  frame: {
    position: "absolute",
    top: 0,
    left: 0,
  },
});
