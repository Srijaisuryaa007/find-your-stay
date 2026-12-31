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

const LOADER_FRAMES = [
  require("../../assets/loader_frames/frame_00.png"),
  require("../../assets/loader_frames/frame_01.png"),
  require("../../assets/loader_frames/frame_02.png"),
  require("../../assets/loader_frames/frame_03.png"),
  require("../../assets/loader_frames/frame_04.png"),
  require("../../assets/loader_frames/frame_05.png"),
  require("../../assets/loader_frames/frame_06.png"),
  require("../../assets/loader_frames/frame_07.png"),
  require("../../assets/loader_frames/frame_08.png"),
  require("../../assets/loader_frames/frame_09.png"),
  require("../../assets/loader_frames/frame_10.png"),
  require("../../assets/loader_frames/frame_11.png"),
  require("../../assets/loader_frames/frame_12.png"),
  require("../../assets/loader_frames/frame_13.png"),
  require("../../assets/loader_frames/frame_14.png"),
  require("../../assets/loader_frames/frame_15.png"),
  require("../../assets/loader_frames/frame_16.png"),
  require("../../assets/loader_frames/frame_17.png"),
  require("../../assets/loader_frames/frame_18.png"),
  require("../../assets/loader_frames/frame_19.png"),
  require("../../assets/loader_frames/frame_20.png"),
  require("../../assets/loader_frames/frame_21.png"),
  require("../../assets/loader_frames/frame_22.png"),
  require("../../assets/loader_frames/frame_23.png"),
  require("../../assets/loader_frames/frame_24.png"),
  require("../../assets/loader_frames/frame_25.png"),
  require("../../assets/loader_frames/frame_26.png"),
  require("../../assets/loader_frames/frame_27.png"),
  require("../../assets/loader_frames/frame_28.png"),
  require("../../assets/loader_frames/frame_29.png"),
  require("../../assets/loader_frames/frame_30.png"),
  require("../../assets/loader_frames/frame_31.png"),
  require("../../assets/loader_frames/frame_32.png"),
  require("../../assets/loader_frames/frame_33.png"),
  require("../../assets/loader_frames/frame_34.png"),
  require("../../assets/loader_frames/frame_35.png"),
  require("../../assets/loader_frames/frame_36.png"),
  require("../../assets/loader_frames/frame_37.png"),
  require("../../assets/loader_frames/frame_38.png"),
  require("../../assets/loader_frames/frame_39.png"),
  require("../../assets/loader_frames/frame_40.png"),
  require("../../assets/loader_frames/frame_41.png"),
  require("../../assets/loader_frames/frame_42.png"),
  require("../../assets/loader_frames/frame_43.png"),
  require("../../assets/loader_frames/frame_44.png"),
  require("../../assets/loader_frames/frame_45.png"),
  require("../../assets/loader_frames/frame_46.png"),
  require("../../assets/loader_frames/frame_47.png"),
  require("../../assets/loader_frames/frame_48.png"),
  require("../../assets/loader_frames/frame_49.png"),
  require("../../assets/loader_frames/frame_50.png"),
  require("../../assets/loader_frames/frame_51.png"),
  require("../../assets/loader_frames/frame_52.png"),
  require("../../assets/loader_frames/frame_53.png"),
  require("../../assets/loader_frames/frame_54.png"),
  require("../../assets/loader_frames/frame_55.png"),
  require("../../assets/loader_frames/frame_56.png"),
  require("../../assets/loader_frames/frame_57.png"),
  require("../../assets/loader_frames/frame_58.png"),
  require("../../assets/loader_frames/frame_59.png"),
];

const FRAME_COUNT = LOADER_FRAMES.length;
const LOOP_DURATION_MS = 1800; // 60 frames @ 33.3fps (butter-smooth UI thread loop)

const LoaderFrame = React.memo(function LoaderFrame({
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
    return {
      opacity: current === index ? 1 : 0,
    };
  });

  return (
    <Animated.Image
      source={src}
      resizeMode="contain"
      fadeDuration={0}
      renderToHardwareTextureAndroid
      style={[
        styles.img,
        { width: size, height: size },
        animatedStyle,
      ]}
    />
  );
});

export function StayFinderLoader3D({ size = 220 }: { size?: number }) {
  const progress = useSharedValue(0);

  useEffect(() => {
    progress.value = withRepeat(
      withTiming(FRAME_COUNT, {
        duration: LOOP_DURATION_MS,
        easing: Easing.linear,
      }),
      -1,
      false,
    );
  }, [progress]);

  // Subtle GPU-only float so motion feels silky at 60fps even between PNG frames
  const floatStyle = useAnimatedStyle(() => {
    const theta = (progress.value / FRAME_COUNT) * Math.PI * 2;
    return {
      transform: [{ translateY: Math.sin(theta) * 3.5 }],
    };
  });

  return (
    <Animated.View style={[styles.wrap, { width: size, height: size }, floatStyle]}>
      {LOADER_FRAMES.map((src, i) => (
        <LoaderFrame
          key={i}
          src={src}
          index={i}
          progress={progress}
          size={size}
        />
      ))}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: "relative",
    alignItems: "center",
    justifyContent: "center",
  },
  img: {
    position: "absolute",
  },
});
