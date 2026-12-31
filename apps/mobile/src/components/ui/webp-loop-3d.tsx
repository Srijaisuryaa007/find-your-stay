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

const SAVED_FRAMES = [
  require("../../../assets/empty_saved_frames/frame_00.webp"),
  require("../../../assets/empty_saved_frames/frame_01.webp"),
  require("../../../assets/empty_saved_frames/frame_02.webp"),
  require("../../../assets/empty_saved_frames/frame_03.webp"),
  require("../../../assets/empty_saved_frames/frame_04.webp"),
  require("../../../assets/empty_saved_frames/frame_05.webp"),
  require("../../../assets/empty_saved_frames/frame_06.webp"),
  require("../../../assets/empty_saved_frames/frame_07.webp"),
  require("../../../assets/empty_saved_frames/frame_08.webp"),
  require("../../../assets/empty_saved_frames/frame_09.webp"),
  require("../../../assets/empty_saved_frames/frame_10.webp"),
  require("../../../assets/empty_saved_frames/frame_11.webp"),
  require("../../../assets/empty_saved_frames/frame_12.webp"),
  require("../../../assets/empty_saved_frames/frame_13.webp"),
  require("../../../assets/empty_saved_frames/frame_14.webp"),
  require("../../../assets/empty_saved_frames/frame_15.webp"),
  require("../../../assets/empty_saved_frames/frame_16.webp"),
  require("../../../assets/empty_saved_frames/frame_17.webp"),
  require("../../../assets/empty_saved_frames/frame_18.webp"),
  require("../../../assets/empty_saved_frames/frame_19.webp"),
];

const LEADS_FRAMES = [
  require("../../../assets/empty_leads_frames/frame_00.webp"),
  require("../../../assets/empty_leads_frames/frame_01.webp"),
  require("../../../assets/empty_leads_frames/frame_02.webp"),
  require("../../../assets/empty_leads_frames/frame_03.webp"),
  require("../../../assets/empty_leads_frames/frame_04.webp"),
  require("../../../assets/empty_leads_frames/frame_05.webp"),
  require("../../../assets/empty_leads_frames/frame_06.webp"),
  require("../../../assets/empty_leads_frames/frame_07.webp"),
  require("../../../assets/empty_leads_frames/frame_08.webp"),
  require("../../../assets/empty_leads_frames/frame_09.webp"),
  require("../../../assets/empty_leads_frames/frame_10.webp"),
  require("../../../assets/empty_leads_frames/frame_11.webp"),
  require("../../../assets/empty_leads_frames/frame_12.webp"),
  require("../../../assets/empty_leads_frames/frame_13.webp"),
  require("../../../assets/empty_leads_frames/frame_14.webp"),
  require("../../../assets/empty_leads_frames/frame_15.webp"),
  require("../../../assets/empty_leads_frames/frame_16.webp"),
  require("../../../assets/empty_leads_frames/frame_17.webp"),
  require("../../../assets/empty_leads_frames/frame_18.webp"),
  require("../../../assets/empty_leads_frames/frame_19.webp"),
];

const PIN_FRAMES = [
  require("../../../assets/pin_3d_frames/frame_00.webp"),
  require("../../../assets/pin_3d_frames/frame_01.webp"),
  require("../../../assets/pin_3d_frames/frame_02.webp"),
  require("../../../assets/pin_3d_frames/frame_03.webp"),
  require("../../../assets/pin_3d_frames/frame_04.webp"),
  require("../../../assets/pin_3d_frames/frame_05.webp"),
  require("../../../assets/pin_3d_frames/frame_06.webp"),
  require("../../../assets/pin_3d_frames/frame_07.webp"),
  require("../../../assets/pin_3d_frames/frame_08.webp"),
  require("../../../assets/pin_3d_frames/frame_09.webp"),
  require("../../../assets/pin_3d_frames/frame_10.webp"),
  require("../../../assets/pin_3d_frames/frame_11.webp"),
  require("../../../assets/pin_3d_frames/frame_12.webp"),
  require("../../../assets/pin_3d_frames/frame_13.webp"),
  require("../../../assets/pin_3d_frames/frame_14.webp"),
  require("../../../assets/pin_3d_frames/frame_15.webp"),
  require("../../../assets/pin_3d_frames/frame_16.webp"),
  require("../../../assets/pin_3d_frames/frame_17.webp"),
  require("../../../assets/pin_3d_frames/frame_18.webp"),
  require("../../../assets/pin_3d_frames/frame_19.webp"),
];

const LoopFrame = React.memo(function LoopFrame({
  src,
  index,
  count,
  progress,
  size,
}: {
  src: number;
  index: number;
  count: number;
  progress: SharedValue<number>;
  size: number;
}) {
  const animatedStyle = useAnimatedStyle(() => {
    const current = Math.floor(progress.value) % count;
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

function WebPLoop3D({
  frames,
  size,
  loopMs,
}: {
  frames: number[];
  size: number;
  loopMs: number;
}) {
  const progress = useSharedValue(0);
  const count = frames.length;

  useEffect(() => {
    progress.value = withRepeat(
      withTiming(count, { duration: loopMs, easing: Easing.linear }),
      -1,
      false,
    );
  }, [progress, count, loopMs]);

  return (
    <View renderToHardwareTextureAndroid style={[styles.wrap, { width: size, height: size }]}>
      {frames.map((src, idx) => (
        <LoopFrame key={idx} src={src} index={idx} count={count} progress={progress} size={size} />
      ))}
    </View>
  );
}

export function EmptySaved3D({ size = 128 }: { size?: number }) {
  return <WebPLoop3D frames={SAVED_FRAMES} size={size} loopMs={2600} />;
}

export function EmptyLeads3D({ size = 132 }: { size?: number }) {
  return <WebPLoop3D frames={LEADS_FRAMES} size={size} loopMs={2800} />;
}

export function LocationPin3D({ size = 28 }: { size?: number }) {
  return <WebPLoop3D frames={PIN_FRAMES} size={size} loopMs={2400} />;
}

const styles = StyleSheet.create({
  wrap: {
    position: "relative",
    alignItems: "center",
    justifyContent: "center",
  },
  frame: {
    position: "absolute",
    top: 0,
    left: 0,
  },
});
