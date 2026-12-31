import React, { useRef, useState } from "react";
import { Dimensions, Pressable, StyleSheet, Text, View } from "react-native";
import Animated, {
  Extrapolation,
  interpolate,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useSharedValue,
  type SharedValue,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { BookingKey3D } from "@/components/booking-key-3d";
import { IsometricRoom3D } from "@/components/isometric-room-3d";
import { ShimmerButton } from "@/components/ui/kinetic";
import { EmptyLeads3D } from "@/components/ui/webp-loop-3d";
import { DISPLAY_FONT, FONT_FAMILY, useAppColors } from "@/theme/tokens";

const { width: W } = Dimensions.get("window");

interface SlideData {
  key: string;
  eyebrow: string;
  title: string;
  subtitle: string;
  renderVisual: () => React.ReactNode;
}

const SLIDES: SlideData[] = [
  {
    key: "discover",
    eyebrow: "DISCOVER",
    title: "Verified stays,\nzero brokers.",
    subtitle: "Explore PGs, hostels & single rooms near your college or office with real rent transparency.",
    renderVisual: () => <IsometricRoom3D size={236} />,
  },
  {
    key: "connect",
    eyebrow: "CONNECT",
    title: "Chat directly\nwith owners.",
    subtitle: "Send visit requests, ask about WiFi & meals inside Ticket Chat, and get quick approvals.",
    renderVisual: () => <EmptyLeads3D size={210} />,
  },
  {
    key: "book",
    eyebrow: "BOOK SAFELY",
    title: "Pay only after\nyou approve.",
    subtitle: "Every booking unlocks only after owner confirmation, complete with your digital thermal receipt.",
    renderVisual: () => <BookingKey3D size={210} />,
  },
];

function SlideItem({
  item,
  index,
  scrollX,
}: {
  item: SlideData;
  index: number;
  scrollX: SharedValue<number>;
}) {
  const c = useAppColors();

  const visualStyle = useAnimatedStyle(() => {
    const input = [(index - 1) * W, index * W, (index + 1) * W];
    return {
      opacity: interpolate(scrollX.value, input, [0.35, 1, 0.35], Extrapolation.CLAMP),
      transform: [
        { perspective: 900 },
        { translateX: interpolate(scrollX.value, input, [48, 0, -48], Extrapolation.CLAMP) },
        { scale: interpolate(scrollX.value, input, [0.78, 1, 0.78], Extrapolation.CLAMP) },
        { rotateY: `${interpolate(scrollX.value, input, [-18, 0, 18], Extrapolation.CLAMP)}deg` },
      ],
    };
  });

  const textStyle = useAnimatedStyle(() => {
    const input = [(index - 1) * W, index * W, (index + 1) * W];
    return {
      opacity: interpolate(scrollX.value, input, [0, 1, 0], Extrapolation.CLAMP),
      transform: [
        { translateY: interpolate(scrollX.value, input, [20, 0, 20], Extrapolation.CLAMP) },
      ],
    };
  });

  return (
    <View style={[styles.slide, { width: W }]}>
      <Animated.View style={[styles.visualWrap, visualStyle]}>
        {item.renderVisual()}
      </Animated.View>
      <Animated.View style={[styles.copyWrap, textStyle]}>
        <Text style={[styles.eyebrow, { color: c.gold }]}>{item.eyebrow}</Text>
        <Text style={[styles.title, { color: c.text }]}>{item.title}</Text>
        <Text style={[styles.subtitle, { color: c.textMuted }]}>{item.subtitle}</Text>
      </Animated.View>
    </View>
  );
}

function PaginationDot({
  index,
  scrollX,
}: {
  index: number;
  scrollX: SharedValue<number>;
}) {
  const c = useAppColors();

  const dotStyle = useAnimatedStyle(() => {
    const input = [(index - 1) * W, index * W, (index + 1) * W];
    const width = interpolate(scrollX.value, input, [8, 26, 8], Extrapolation.CLAMP);
    const opacity = interpolate(scrollX.value, input, [0.35, 1, 0.35], Extrapolation.CLAMP);
    return {
      width,
      opacity,
      backgroundColor: width > 14 ? c.aubergine : c.textSubtle,
    };
  });

  return <Animated.View style={[styles.dot, dotStyle]} />;
}

/**
 * 3D parallax swipeable onboarding carousel driven 100% by Reanimated UI worklets.
 */
export function OnboardingCarousel3D({ onDone }: { onDone: () => void }) {
  const c = useAppColors();
  const insets = useSafeAreaInsets();
  const scrollX = useSharedValue(0);
  const [pageIdx, setPageIdx] = useState(0);
  const listRef = useRef<React.ComponentRef<typeof Animated.ScrollView>>(null);

  const onScroll = useAnimatedScrollHandler({
    onScroll: (e) => {
      scrollX.value = e.contentOffset.x;
    },
  });

  const isLast = pageIdx === SLIDES.length - 1;

  function handleNext() {
    if (isLast) {
      onDone();
      return;
    }
    const nextIdx = pageIdx + 1;
    listRef.current?.scrollTo({ x: nextIdx * W, animated: true });
    setPageIdx(nextIdx);
  }

  return (
    <View style={[styles.screen, { backgroundColor: c.card }]}>
      <View style={[styles.topBar, { paddingTop: insets.top + 12 }]}>
        <Text style={[styles.brand, { color: c.aubergine }]}>
          Stay<Text style={{ color: c.gold }}>Finder</Text>
        </Text>
        <Pressable onPress={onDone} hitSlop={10} style={styles.skipBtn}>
          <Text style={[styles.skipText, { color: c.textMuted }]}>Skip</Text>
        </Pressable>
      </View>

      <Animated.ScrollView
        ref={listRef}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onScroll={onScroll}
        scrollEventThrottle={16}
        onMomentumScrollEnd={(e) => {
          setPageIdx(Math.round(e.nativeEvent.contentOffset.x / W));
        }}
        contentContainerStyle={{ alignItems: "center" }}
      >
        {SLIDES.map((slide, idx) => (
          <SlideItem key={slide.key} item={slide} index={idx} scrollX={scrollX} />
        ))}
      </Animated.ScrollView>

      <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom + 20, 28) }]}>
        <View style={styles.dotsRow}>
          {SLIDES.map((s, idx) => (
            <PaginationDot key={s.key} index={idx} scrollX={scrollX} />
          ))}
        </View>

        <ShimmerButton
          label={isLast ? "Get Started" : "Next"}
          onPress={handleNext}
          rightIcon="arrow-forward"
          backgroundColor={isLast ? c.aubergine : c.gold}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 24,
    paddingBottom: 8,
  },
  brand: {
    fontFamily: DISPLAY_FONT.extraBold,
    fontSize: 21,
    letterSpacing: -0.6,
  },
  skipBtn: {
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  skipText: {
    fontFamily: FONT_FAMILY.semiBold,
    fontSize: 13.5,
  },
  slide: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 28,
  },
  visualWrap: {
    height: 256,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
  },
  copyWrap: {
    alignItems: "center",
    gap: 10,
  },
  eyebrow: {
    fontFamily: FONT_FAMILY.bold,
    fontSize: 11.5,
    letterSpacing: 1.4,
    textTransform: "uppercase",
  },
  title: {
    fontFamily: DISPLAY_FONT.extraBold,
    fontSize: 30,
    lineHeight: 36,
    letterSpacing: -0.8,
    textAlign: "center",
  },
  subtitle: {
    fontFamily: FONT_FAMILY.regular,
    fontSize: 14.5,
    lineHeight: 22,
    textAlign: "center",
    maxWidth: 310,
  },
  footer: {
    paddingHorizontal: 24,
    gap: 20,
  },
  dotsRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 7,
  },
  dot: {
    height: 8,
    borderRadius: 999,
  },
});
