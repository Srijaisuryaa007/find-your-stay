import React, { useEffect, useMemo } from "react";
import { StyleSheet, View } from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from "react-native-reanimated";
import Svg, {
  Defs,
  LinearGradient,
  Path,
  RadialGradient,
  Rect,
  Stop,
} from "react-native-svg";

interface AeroShardsBgProps {
  shardColor?: string;
  accentColor?: string;
}

const TILE_WIDTH = 420;
const SVG_HEIGHT = 170;

/**
 * Generates a seamless periodic wave ribbon path spanning 2x TILE_WIDTH
 * so translating by -TILE_WIDTH produces an unbroken infinite loop.
 */
function buildSeamlessWave(
  baselineY: number,
  amp1: number,
  amp2: number,
  phase: number,
): { fillPath: string; crestPath: string } {
  const steps = 48;
  const totalWidth = TILE_WIDTH * 2;
  const points: Array<{ x: number; y: number }> = [];

  for (let i = 0; i <= steps; i += 1) {
    const x = (i / steps) * totalWidth;
    const t = (x / TILE_WIDTH) * Math.PI * 2;
    const y =
      baselineY +
      Math.sin(t + phase) * amp1 +
      Math.cos(t * 2 - phase * 0.6) * amp2;
    points.push({ x, y });
  }

  let crestPath = `M ${points[0]!.x.toFixed(1)} ${points[0]!.y.toFixed(1)}`;
  for (let i = 1; i < points.length; i += 1) {
    const prev = points[i - 1]!;
    const curr = points[i]!;
    const midX = ((prev.x + curr.x) / 2).toFixed(1);
    const midY = ((prev.y + curr.y) / 2).toFixed(1);
    crestPath += ` Q ${prev.x.toFixed(1)} ${prev.y.toFixed(1)}, ${midX} ${midY}`;
  }
  const last = points[points.length - 1]!;
  crestPath += ` L ${last.x.toFixed(1)} ${last.y.toFixed(1)}`;

  const fillPath = `${crestPath} L ${totalWidth} ${SVG_HEIGHT} L 0 ${SVG_HEIGHT} Z`;
  return { fillPath, crestPath };
}

export function AeroShardsBg({
  shardColor = "#896ABD",
  accentColor = "#C084FC",
}: AeroShardsBgProps) {
  const farDrift = useSharedValue(0);
  const midDrift = useSharedValue(0);
  const nearDrift = useSharedValue(0);
  const breathe = useSharedValue(0);
  const sheen = useSharedValue(0);

  const farWave = useMemo(() => buildSeamlessWave(66, 18, 7, 0.2), []);
  const midWave = useMemo(() => buildSeamlessWave(92, 22, 9, 1.9), []);
  const nearWave = useMemo(() => buildSeamlessWave(118, 16, 6, 3.6), []);
  const fineContour = useMemo(() => buildSeamlessWave(78, 14, 5, 0.9), []);

  useEffect(() => {
    farDrift.value = withRepeat(
      withTiming(1, { duration: 16000, easing: Easing.linear }),
      -1,
      false,
    );
    midDrift.value = withRepeat(
      withTiming(1, { duration: 11500, easing: Easing.linear }),
      -1,
      false,
    );
    nearDrift.value = withRepeat(
      withTiming(1, { duration: 8500, easing: Easing.linear }),
      -1,
      false,
    );
    breathe.value = withRepeat(
      withTiming(1, { duration: 4200, easing: Easing.inOut(Easing.sin) }),
      -1,
      true,
    );
    sheen.value = withRepeat(
      withTiming(1, { duration: 6400, easing: Easing.inOut(Easing.sin) }),
      -1,
      false,
    );
  }, [farDrift, midDrift, nearDrift, breathe, sheen]);

  const farStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: -farDrift.value * TILE_WIDTH },
      { translateY: -3 + breathe.value * 6 },
    ],
  }));

  const midStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: -midDrift.value * TILE_WIDTH },
      { translateY: 3 - breathe.value * 6 },
    ],
  }));

  const nearStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: -nearDrift.value * TILE_WIDTH },
      { translateY: -2 + breathe.value * 4 },
    ],
  }));

  const sheenStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: -220 + sheen.value * 660 }],
  }));

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      {/* Soft ambient studio lighting */}
      <Svg
        width="100%"
        height="100%"
        viewBox={`0 0 390 ${SVG_HEIGHT}`}
        preserveAspectRatio="xMidYMid slice"
        style={StyleSheet.absoluteFill}
      >
        <Defs>
          <RadialGradient id="glowRight" cx="84%" cy="18%" r="60%">
            <Stop offset="0%" stopColor={accentColor} stopOpacity="0.26" />
            <Stop offset="55%" stopColor={shardColor} stopOpacity="0.1" />
            <Stop offset="100%" stopColor={shardColor} stopOpacity="0" />
          </RadialGradient>
          <RadialGradient id="glowWarm" cx="14%" cy="92%" r="55%">
            <Stop offset="0%" stopColor="#EBB036" stopOpacity="0.14" />
            <Stop offset="60%" stopColor="#EBB036" stopOpacity="0.04" />
            <Stop offset="100%" stopColor="#EBB036" stopOpacity="0" />
          </RadialGradient>
        </Defs>
        <Rect x="0" y="0" width="390" height={SVG_HEIGHT} fill="url(#glowRight)" />
        <Rect x="0" y="0" width="390" height={SVG_HEIGHT} fill="url(#glowWarm)" />
      </Svg>

      {/* Far silk wave layer */}
      <Animated.View
        style={[
          { position: "absolute", left: 0, top: 0, width: TILE_WIDTH * 2, height: "100%" },
          farStyle,
        ]}
      >
        <Svg
          width={TILE_WIDTH * 2}
          height="100%"
          viewBox={`0 0 ${TILE_WIDTH * 2} ${SVG_HEIGHT}`}
          preserveAspectRatio="none"
        >
          <Defs>
            <LinearGradient id="farWaveFill" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0%" stopColor={accentColor} stopOpacity="0.14" />
              <Stop offset="70%" stopColor={shardColor} stopOpacity="0.06" />
              <Stop offset="100%" stopColor="#2E1E3C" stopOpacity="0" />
            </LinearGradient>
            <LinearGradient id="farCrest" x1="0" y1="0" x2="1" y2="0">
              <Stop offset="0%" stopColor="#E9D5FF" stopOpacity="0.06" />
              <Stop offset="50%" stopColor="#E9D5FF" stopOpacity="0.24" />
              <Stop offset="100%" stopColor="#E9D5FF" stopOpacity="0.06" />
            </LinearGradient>
          </Defs>
          <Path d={farWave.fillPath} fill="url(#farWaveFill)" />
          <Path
            d={farWave.crestPath}
            stroke="url(#farCrest)"
            strokeWidth="1.2"
            fill="none"
          />
          <Path
            d={fineContour.crestPath}
            stroke="rgba(233, 213, 255, 0.09)"
            strokeWidth="0.9"
            fill="none"
          />
        </Svg>
      </Animated.View>

      {/* Mid translucent wave layer */}
      <Animated.View
        style={[
          { position: "absolute", left: 0, top: 0, width: TILE_WIDTH * 2, height: "100%" },
          midStyle,
        ]}
      >
        <Svg
          width={TILE_WIDTH * 2}
          height="100%"
          viewBox={`0 0 ${TILE_WIDTH * 2} ${SVG_HEIGHT}`}
          preserveAspectRatio="none"
        >
          <Defs>
            <LinearGradient id="midWaveFill" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0%" stopColor="#A78BFA" stopOpacity="0.18" />
              <Stop offset="65%" stopColor="#6D4B8E" stopOpacity="0.1" />
              <Stop offset="100%" stopColor="#2E1E3C" stopOpacity="0.02" />
            </LinearGradient>
            <LinearGradient id="midCrest" x1="0" y1="0" x2="1" y2="0">
              <Stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.04" />
              <Stop offset="35%" stopColor="#E9D5FF" stopOpacity="0.32" />
              <Stop offset="70%" stopColor="#FDE68A" stopOpacity="0.2" />
              <Stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.04" />
            </LinearGradient>
          </Defs>
          <Path d={midWave.fillPath} fill="url(#midWaveFill)" />
          <Path
            d={midWave.crestPath}
            stroke="url(#midCrest)"
            strokeWidth="1.4"
            fill="none"
          />
        </Svg>
      </Animated.View>

      {/* Near velvety wave layer with subtle gold rim */}
      <Animated.View
        style={[
          { position: "absolute", left: 0, top: 0, width: TILE_WIDTH * 2, height: "100%" },
          nearStyle,
        ]}
      >
        <Svg
          width={TILE_WIDTH * 2}
          height="100%"
          viewBox={`0 0 ${TILE_WIDTH * 2} ${SVG_HEIGHT}`}
          preserveAspectRatio="none"
        >
          <Defs>
            <LinearGradient id="nearWaveFill" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0%" stopColor="#4C3466" stopOpacity="0.46" />
              <Stop offset="100%" stopColor="#2E1E3C" stopOpacity="0.12" />
            </LinearGradient>
            <LinearGradient id="nearCrest" x1="0" y1="0" x2="1" y2="0">
              <Stop offset="0%" stopColor="#EBB036" stopOpacity="0.05" />
              <Stop offset="45%" stopColor="#F3C969" stopOpacity="0.28" />
              <Stop offset="85%" stopColor="#E9D5FF" stopOpacity="0.18" />
              <Stop offset="100%" stopColor="#EBB036" stopOpacity="0.05" />
            </LinearGradient>
          </Defs>
          <Path d={nearWave.fillPath} fill="url(#nearWaveFill)" />
          <Path
            d={nearWave.crestPath}
            stroke="url(#nearCrest)"
            strokeWidth="1.15"
            fill="none"
          />
        </Svg>
      </Animated.View>

      {/* Soft diagonal light sheen drifting slowly across the waves */}
      <Animated.View
        style={[
          {
            position: "absolute",
            top: -40,
            left: 0,
            width: 190,
            height: 260,
          },
          sheenStyle,
        ]}
      >
        <Svg width="190" height="260" viewBox="0 0 190 260">
          <Defs>
            <LinearGradient id="silkSheen" x1="0" y1="0" x2="1" y2="0">
              <Stop offset="0%" stopColor="#FFFFFF" stopOpacity="0" />
              <Stop offset="50%" stopColor="#F5EEFF" stopOpacity="0.085" />
              <Stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
            </LinearGradient>
          </Defs>
          <Rect
            x="0"
            y="0"
            width="190"
            height="260"
            fill="url(#silkSheen)"
            transform="skewX(-18)"
          />
        </Svg>
      </Animated.View>
    </View>
  );
}
