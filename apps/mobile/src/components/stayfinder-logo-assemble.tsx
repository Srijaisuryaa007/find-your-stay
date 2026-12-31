import React, { useEffect } from "react";
import { StyleSheet, View } from "react-native";
import Animated, {
  Easing,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withTiming,
  type SharedValue,
} from "react-native-reanimated";
import { DISPLAY_FONT, FONT_FAMILY, useAppColors } from "@/theme/tokens";

const LOGO_FRAMES = [
  require("../../assets/logo_3d_frames/frame_00.webp"),
  require("../../assets/logo_3d_frames/frame_01.webp"),
  require("../../assets/logo_3d_frames/frame_02.webp"),
  require("../../assets/logo_3d_frames/frame_03.webp"),
  require("../../assets/logo_3d_frames/frame_04.webp"),
  require("../../assets/logo_3d_frames/frame_05.webp"),
  require("../../assets/logo_3d_frames/frame_06.webp"),
  require("../../assets/logo_3d_frames/frame_07.webp"),
  require("../../assets/logo_3d_frames/frame_08.webp"),
  require("../../assets/logo_3d_frames/frame_09.webp"),
  require("../../assets/logo_3d_frames/frame_10.webp"),
  require("../../assets/logo_3d_frames/frame_11.webp"),
  require("../../assets/logo_3d_frames/frame_12.webp"),
  require("../../assets/logo_3d_frames/frame_13.webp"),
  require("../../assets/logo_3d_frames/frame_14.webp"),
  require("../../assets/logo_3d_frames/frame_15.webp"),
  require("../../assets/logo_3d_frames/frame_16.webp"),
  require("../../assets/logo_3d_frames/frame_17.webp"),
  require("../../assets/logo_3d_frames/frame_18.webp"),
  require("../../assets/logo_3d_frames/frame_19.webp"),
  require("../../assets/logo_3d_frames/frame_20.webp"),
  require("../../assets/logo_3d_frames/frame_21.webp"),
  require("../../assets/logo_3d_frames/frame_22.webp"),
  require("../../assets/logo_3d_frames/frame_23.webp"),
  require("../../assets/logo_3d_frames/frame_24.webp"),
  require("../../assets/logo_3d_frames/frame_25.webp"),
  require("../../assets/logo_3d_frames/frame_26.webp"),
  require("../../assets/logo_3d_frames/frame_27.webp"),
  require("../../assets/logo_3d_frames/frame_28.webp"),
  require("../../assets/logo_3d_frames/frame_29.webp"),
  require("../../assets/logo_3d_frames/frame_30.webp"),
  require("../../assets/logo_3d_frames/frame_31.webp"),
  require("../../assets/logo_3d_frames/frame_32.webp"),
  require("../../assets/logo_3d_frames/frame_33.webp"),
  require("../../assets/logo_3d_frames/frame_34.webp"),
  require("../../assets/logo_3d_frames/frame_35.webp"),
  require("../../assets/logo_3d_frames/frame_36.webp"),
  require("../../assets/logo_3d_frames/frame_37.webp"),
  require("../../assets/logo_3d_frames/frame_38.webp"),
  require("../../assets/logo_3d_frames/frame_39.webp"),
  require("../../assets/logo_3d_frames/frame_40.webp"),
  require("../../assets/logo_3d_frames/frame_41.webp"),
  require("../../assets/logo_3d_frames/frame_42.webp"),
  require("../../assets/logo_3d_frames/frame_43.webp"),
  require("../../assets/logo_3d_frames/frame_44.webp"),
  require("../../assets/logo_3d_frames/frame_45.webp"),
  require("../../assets/logo_3d_frames/frame_46.webp"),
  require("../../assets/logo_3d_frames/frame_47.webp"),
  require("../../assets/logo_3d_frames/frame_48.webp"),
  require("../../assets/logo_3d_frames/frame_49.webp"),
  require("../../assets/logo_3d_frames/frame_50.webp"),
  require("../../assets/logo_3d_frames/frame_51.webp"),
  require("../../assets/logo_3d_frames/frame_52.webp"),
  require("../../assets/logo_3d_frames/frame_53.webp"),
  require("../../assets/logo_3d_frames/frame_54.webp"),
  require("../../assets/logo_3d_frames/frame_55.webp"),
  require("../../assets/logo_3d_frames/frame_56.webp"),
  require("../../assets/logo_3d_frames/frame_57.webp"),
  require("../../assets/logo_3d_frames/frame_58.webp"),
  require("../../assets/logo_3d_frames/frame_59.webp"),
];

const FRAME_COUNT = LOGO_FRAMES.length;
const LOOP_MS = 1000; // 60 unique frames / 1.0s = true 60fps UI-thread playback
const WORDMARK = "StayFinder".split("");

const LogoFrame = React.memo(function LogoFrame({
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

interface StayFinderLogoAssembleProps {
  /** Rendered 3D medallion size in px */
  size?: number;
  /** Show the animated "StayFinder" wordmark beside or below the emblem */
  showWordmark?: boolean;
  /** Layout direction when wordmark is visible */
  layout?: "stack" | "row";
  /** Use light ink for dark aubergine backgrounds */
  variant?: "dark" | "light";
  /** Replay trigger key if you want to re-run the assembly */
  playKey?: string | number;
  /** Subtitle line shown beneath the wordmark in stack mode */
  subtitle?: string;
}

/**
 * Blender 5.2 Cycles-rendered minimalist sculptural 3D StayFinder emblem:
 * 60 transparent RGBA WebP frames driven at true 60fps on the native UI thread,
 * paired with a staggered Plus Jakarta Sans wordmark reveal.
 */
export function StayFinderLogoAssemble({
  size = 112,
  showWordmark = true,
  layout = "stack",
  variant = "dark",
  playKey = 0,
  subtitle,
}: StayFinderLogoAssembleProps) {
  const c = useAppColors();
  const progress = useSharedValue(0);
  const floatVal = useSharedValue(0);
  const pWord = useSharedValue(0);

  useEffect(() => {
    progress.value = 0;
    pWord.value = 0;
    progress.value = withRepeat(
      withTiming(FRAME_COUNT, {
        duration: LOOP_MS,
        easing: Easing.linear,
      }),
      -1,
      false,
    );
    pWord.value = withDelay(
      320,
      withTiming(1, { duration: 520, easing: Easing.out(Easing.cubic) }),
    );
    floatVal.value = withRepeat(
      withTiming(1, { duration: 2400, easing: Easing.inOut(Easing.sin) }),
      -1,
      true,
    );
  }, [playKey, progress, pWord, floatVal]);

  const ink = variant === "light" ? "#FFFFFF" : c.aubergine;
  const gold = c.gold;

  const floatStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: layout === "stack" ? -3 + floatVal.value * 6 : 0 }],
  }));

  return (
    <View style={layout === "row" ? styles.rowWrap : styles.stackWrap}>
      <Animated.View
        renderToHardwareTextureAndroid
        style={[{ width: size, height: size }, styles.emblemWrap, floatStyle]}
      >
        {LOGO_FRAMES.map((src, idx) => (
          <LogoFrame key={idx} src={src} index={idx} progress={progress} size={size} />
        ))}
      </Animated.View>

      {showWordmark ? (
        <View style={layout === "row" ? undefined : { alignItems: "center", marginTop: 10 }}>
          <View style={styles.wordRow}>
            {WORDMARK.map((ch, idx) => (
              <WordmarkChar
                key={`${playKey}-${idx}`}
                char={ch}
                index={idx}
                progress={pWord}
                color={idx >= 4 ? gold : ink}
                fontSize={layout === "row" ? 20 : 29}
              />
            ))}
          </View>
          {subtitle && layout === "stack" ? (
            <Animated.Text
              style={[
                styles.subtitle,
                { color: variant === "light" ? "rgba(255,255,255,0.74)" : c.textMuted },
              ]}
            >
              {subtitle}
            </Animated.Text>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

function WordmarkChar({
  char,
  index,
  progress,
  color,
  fontSize,
}: {
  char: string;
  index: number;
  progress: SharedValue<number>;
  color: string;
  fontSize: number;
}) {
  const style = useAnimatedStyle(() => {
    const start = index * 0.055;
    const end = Math.min(start + 0.36, 1);
    const t = interpolate(progress.value, [start, end], [0, 1], "clamp");
    return {
      opacity: t,
      transform: [
        { translateY: interpolate(t, [0, 1], [10, 0]) },
        { scale: interpolate(t, [0, 1], [0.88, 1]) },
      ],
    };
  });

  return (
    <Animated.Text
      style={[
        {
          fontFamily: DISPLAY_FONT.extraBold,
          fontSize,
          color,
          letterSpacing: -0.75,
        },
        style,
      ]}
    >
      {char}
    </Animated.Text>
  );
}

const styles = StyleSheet.create({
  stackWrap: {
    alignItems: "center",
    justifyContent: "center",
  },
  rowWrap: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  emblemWrap: {
    position: "relative",
    alignItems: "center",
    justifyContent: "center",
  },
  frame: {
    position: "absolute",
    top: 0,
    left: 0,
  },
  wordRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  subtitle: {
    fontFamily: FONT_FAMILY.medium,
    fontSize: 13.5,
    marginTop: 4,
    letterSpacing: 0.1,
  },
});
