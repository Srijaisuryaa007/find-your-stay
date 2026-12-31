import React, { useEffect } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withTiming,
} from "react-native-reanimated";
import { Image } from "expo-image";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { router } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { SpringPressable } from "@/components/motion";
import { StayFinderLoader3D } from "@/components/stayfinder-loader-3d";
import { fetchListingsApi, type MobileListing } from "@/services/api";
import { useAppStore } from "@/stores/app-store";
import { FONT_FAMILY, TYPOGRAPHY, useAppColors } from "@/theme/tokens";

function getCachedPool(queryClient: ReturnType<typeof useQueryClient>): MobileListing[] | undefined {
  const byId = new Map<string, MobileListing>();
  const cachedGroups = [
    ...queryClient.getQueriesData<{ items: MobileListing[]; total: number }>({
      queryKey: ["mobile-listings"],
    }),
    ...queryClient.getQueriesData<{ items: MobileListing[]; total: number }>({
      queryKey: ["saved-pool"],
    }),
  ];
  for (const [, group] of cachedGroups) {
    if (!group?.items) continue;
    for (const item of group.items) {
      if (!byId.has(item.id)) byId.set(item.id, item);
    }
  }
  return byId.size > 0 ? Array.from(byId.values()) : undefined;
}

function amenityScore(item: {
  foodIncluded: boolean;
  ac: boolean;
  wifi: boolean;
  attachedBathroom: boolean;
  parking: boolean;
}) {
  return (
    Number(item.foodIncluded) +
    Number(item.ac) +
    Number(item.wifi) +
    Number(item.attachedBathroom) +
    Number(item.parking)
  );
}

export default function CompareScreen() {
  const c = useAppColors();
  const insets = useSafeAreaInsets();
  const queryClient = useQueryClient();
  const compareIds = useAppStore((s) => s.compareIds);
  const removeCompare = useAppStore((s) => s.removeCompare);
  const clearCompare = useAppStore((s) => s.clearCompare);

  const { data, isLoading } = useQuery({
    queryKey: ["compare-pool"],
    queryFn: () => fetchListingsApi({}),
    staleTime: 60_000,
    placeholderData: () => {
      const items = getCachedPool(queryClient);
      return items ? { items, total: items.length } : undefined;
    },
  });

  const selected = (data?.items ?? []).filter((x) => compareIds.includes(x.id));
  const showLoader = isLoading && selected.length === 0 && compareIds.length > 0;

  const minRent = selected.length > 0 ? Math.min(...selected.map((x) => x.rent)) : 0;
  const minDeposit = selected.length > 0 ? Math.min(...selected.map((x) => x.deposit)) : 0;
  const minMoveIn =
    selected.length > 0 ? Math.min(...selected.map((x) => x.rent + x.deposit)) : 0;
  const maxAmenity =
    selected.length > 0 ? Math.max(...selected.map((x) => amenityScore(x))) : 0;

  const lowestRentItem =
    selected.length >= 2 ? selected.find((x) => x.rent === minRent) ?? null : null;
  const lowestDepositItem =
    selected.length >= 2 ? selected.find((x) => x.deposit === minDeposit) ?? null : null;
  const bestAmenitiesItem =
    selected.length >= 2 ? selected.find((x) => amenityScore(x) === maxAmenity) ?? null : null;

  return (
    <View style={[styles.screen, { backgroundColor: c.bg }]}>
      <ScrollView
        style={styles.screen}
        contentContainerStyle={{ padding: 16, gap: 16, paddingBottom: selected.length >= 2 ? 104 : 40 }}
      >
        {showLoader ? (
          <View
            style={[
              styles.empty,
              { backgroundColor: "#FFFFFF", borderColor: c.borderSoft, shadowColor: c.aubergine },
            ]}
          >
            <StayFinderLoader3D size={120} />
            <Text style={[styles.emptySub, { color: c.textMuted }]}>Loading rooms to compare...</Text>
          </View>
        ) : selected.length === 0 ? (
        <View
          style={[
            styles.empty,
            { backgroundColor: c.card, borderColor: c.borderSoft, shadowColor: c.aubergine },
          ]}
        >
          <View style={styles.heroWrap}>
            <Image
              source={require("../../assets/images/stayfinder_room_hero.png")}
              style={{ width: 185, height: 185 }}
              contentFit="contain"
            />
            <FloatingZzz delay={0} size={13} startX={56} startY={58} color={c.aubergine} label="z" />
            <FloatingZzz delay={750} size={17} startX={46} startY={50} color={c.goldDark} label="Z" />
            <FloatingZzz delay={1500} size={21} startX={38} startY={42} color={c.aubergine} label="Z" />
          </View>
          <Text style={[styles.emptyTitle, { color: c.text }]}>No rooms to compare yet</Text>
          <Text style={[styles.emptySub, { color: c.textMuted }]}>
            Open any room and tap Full Table in Instant Compare, or tap the scale icon on up to 3
            rooms.
          </Text>
          <SpringPressable
            haptic
            onPress={() => router.push("/(tabs)")}
            style={[styles.browseBtn, { backgroundColor: c.aubergine }]}
          >
            <Text style={styles.browseBtnText}>Browse Rooms</Text>
          </SpringPressable>
        </View>
      ) : (
        <>
          {/* Quick Verdict — Clean Full-Width Tappable Rows (Easy Reading & Thumb Tap) */}
          {selected.length >= 2 && lowestRentItem && lowestDepositItem && bestAmenitiesItem ? (
            <View
              style={[
                styles.verdictCard,
                { backgroundColor: c.card, borderColor: c.borderSoft, borderWidth: 1, shadowColor: c.aubergine },
              ]}
            >
              <View style={styles.verdictHeader}>
                <Ionicons name="stats-chart" size={14} color={c.aubergine} />
                <Text style={[styles.verdictEyebrow, { color: c.aubergine }]}>
                  QUICK VERDICT
                </Text>
                <Text style={{ ...TYPOGRAPHY.badge, color: c.textSubtle, marginLeft: "auto" }}>
                  Tap a pick
                </Text>
              </View>

              {(
                [
                  {
                    key: "rent",
                    icon: "pricetag-outline" as const,
                    label: "Lowest Rent",
                    title: lowestRentItem.title,
                    stat: `₹${lowestRentItem.rent.toLocaleString("en-IN")}/mo`,
                    statColor: c.emeraldText,
                    id: lowestRentItem.id,
                  },
                  {
                    key: "deposit",
                    icon: "wallet-outline" as const,
                    label: "Lowest Deposit",
                    title: lowestDepositItem.title,
                    stat: `₹${lowestDepositItem.deposit.toLocaleString("en-IN")}`,
                    statColor: c.goldDark,
                    id: lowestDepositItem.id,
                  },
                  {
                    key: "amenities",
                    icon: "checkmark-circle-outline" as const,
                    label: "Best Amenities",
                    title: bestAmenitiesItem.title,
                    stat: `${maxAmenity}/5 included`,
                    statColor: c.aubergine,
                    id: bestAmenitiesItem.id,
                  },
                ]
              ).map((row, idx) => (
                <SpringPressable
                  key={row.key}
                  haptic
                  onPress={() => router.push(`/listings/${row.id}`)}
                  style={[
                    styles.verdictRow,
                    idx > 0 && { borderTopWidth: 1, borderTopColor: c.borderSoft },
                  ]}
                >
                  <View style={[styles.verdictIconBox, { backgroundColor: c.secondaryBg }]}>
                    <Ionicons name={row.icon} size={16} color={c.aubergine} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={{ ...TYPOGRAPHY.badge, color: c.textMuted }}>{row.label}</Text>
                    <Text
                      style={{ ...TYPOGRAPHY.caption, fontFamily: FONT_FAMILY.semiBold, color: c.text, marginTop: 1 }}
                      numberOfLines={1}
                    >
                      {row.title}
                    </Text>
                  </View>
                  <Text style={{ ...TYPOGRAPHY.price, color: row.statColor }}>{row.stat}</Text>
                  <Ionicons name="chevron-forward" size={16} color={c.textSubtle} />
                </SpringPressable>
              ))}
            </View>
          ) : null}

          <View style={styles.toolbarRow}>
            <Text style={[styles.countText, { color: c.textMuted }]}>
              Comparing {selected.length} {selected.length === 1 ? "room" : "rooms"}
            </Text>
            <Text style={{ ...TYPOGRAPHY.badge, color: c.textSubtle }}>
              Swipe cards sideways
            </Text>
          </View>

          {/* Horizontal Side-by-Side Comparison Cards */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ gap: 12, paddingRight: 8 }}
          >
            {selected.map((item) => {
              const moveIn = item.rent + item.deposit;
              const isBestRent = selected.length >= 2 && item.rent === minRent;
              const isBestDeposit = selected.length >= 2 && item.deposit === minDeposit;
              const isBestMoveIn = selected.length >= 2 && moveIn === minMoveIn;
              const amenities: Array<{ label: string; ok: boolean }> = [
                { label: "Food included", ok: item.foodIncluded },
                { label: "Air conditioning", ok: item.ac },
                { label: "High-speed WiFi", ok: item.wifi },
                { label: "Attached bathroom", ok: item.attachedBathroom },
                { label: "Parking", ok: item.parking },
              ];

              return (
                <View
                  key={item.id}
                  style={[
                    styles.col,
                    {
                      backgroundColor: c.card,
                      borderColor: isBestRent ? c.gold : c.borderSoft,
                      borderWidth: isBestRent ? 1.5 : 1,
                      shadowColor: c.aubergine,
                    },
                  ]}
                >
                  {/* Photo + Remove */}
                  <View style={styles.imgWrap}>
                    <Image
                      source={{ uri: item.images[0] }}
                      style={styles.img}
                      contentFit="cover"
                      transition={180}
                    />
                    <Pressable
                      onPress={() => removeCompare(item.id)}
                      accessibilityLabel="Remove from compare"
                      style={styles.removeCircle}
                    >
                      <Ionicons name="close" size={15} color="#141413" />
                    </Pressable>
                    {isBestRent ? (
                      <View style={[styles.winnerBadge, { backgroundColor: c.gold }]}>
                        <Text style={styles.winnerBadgeText}>Lowest Rent</Text>
                      </View>
                    ) : null}
                  </View>

                  {/* Title & Location */}
                  <View style={{ paddingHorizontal: 14, gap: 4 }}>
                    <Text style={[styles.colTitle, { color: c.text }]} numberOfLines={2}>
                      {item.title}
                    </Text>
                    <View style={styles.locRow}>
                      <Ionicons name="location" size={12} color={c.emerald} />
                      <Text style={[styles.locText, { color: c.textMuted }]} numberOfLines={1}>
                        {item.area}, {item.city}
                      </Text>
                    </View>
                  </View>

                  {/* Pricing Specs */}
                  <View style={[styles.section, { borderTopColor: c.borderSoft }]}>
                    <SpecRow
                      label="Monthly Rent"
                      value={`₹${item.rent.toLocaleString("en-IN")}`}
                      highlight={isBestRent}
                      c={c}
                    />
                    <SpecRow
                      label="Deposit"
                      value={`₹${item.deposit.toLocaleString("en-IN")}`}
                      highlight={isBestDeposit}
                      c={c}
                    />
                    <SpecRow
                      label="Move-In Total"
                      value={`₹${moveIn.toLocaleString("en-IN")}`}
                      highlight={isBestMoveIn}
                      c={c}
                    />
                    <SpecRow
                      label="Room Type"
                      value={`${item.sharing} / ${item.genderPref === "any" ? "Co-living" : item.genderPref}`}
                      highlight={false}
                      c={c}
                    />
                  </View>

                  {/* Amenities Checklist */}
                  <View style={[styles.section, { borderTopColor: c.borderSoft }]}>
                    {amenities.map((a) => (
                      <View key={a.label} style={styles.amenityRow}>
                        <View
                          style={[
                            styles.checkDot,
                            { backgroundColor: a.ok ? c.emeraldBg : c.secondaryBg },
                          ]}
                        >
                          {a.ok ? (
                            <Ionicons name="checkmark" size={12} color={c.emeraldText} />
                          ) : (
                            <Ionicons name="remove" size={12} color={c.textSubtle} />
                          )}
                        </View>
                        <Text
                          style={{
                            ...TYPOGRAPHY.caption,
                            color: a.ok ? c.text : c.textSubtle,
                            fontFamily: a.ok ? FONT_FAMILY.medium : FONT_FAMILY.regular,
                          }}
                        >
                          {a.label}
                        </Text>
                      </View>
                    ))}
                  </View>

                  {/* Action */}
                  <View style={{ paddingHorizontal: 14, paddingBottom: 14 }}>
                    <SpringPressable
                      haptic
                      onPress={() => router.push(`/listings/${item.id}`)}
                      style={[
                        styles.viewBtn,
                        { backgroundColor: isBestRent ? c.gold : c.aubergine },
                      ]}
                    >
                      <Text style={styles.viewBtnText}>View Room</Text>
                    </SpringPressable>
                  </View>
                </View>
              );
            })}
          </ScrollView>
        </>
      )}
      </ScrollView>

      {/* Thumb-Zone Bottom Action Bar */}
      {selected.length >= 2 && lowestRentItem ? (
        <View
          style={[
            styles.bottomBar,
            {
              backgroundColor: c.card,
              borderTopColor: c.borderSoft,
              paddingBottom: Math.max(insets.bottom, 14),
              shadowColor: c.aubergineDark,
            },
          ]}
        >
          <SpringPressable
            haptic
            onPress={clearCompare}
            style={[styles.clearBottomBtn, { backgroundColor: c.secondaryBg }]}
          >
            <Text style={{ ...TYPOGRAPHY.bodyMedium, fontFamily: FONT_FAMILY.semiBold, color: c.danger }}>
              Clear all
            </Text>
          </SpringPressable>
          <SpringPressable
            haptic
            onPress={() => router.push(`/listings/${lowestRentItem.id}`)}
            style={[styles.openWinnerBtn, { backgroundColor: c.aubergine }]}
          >
            <Text style={{ ...TYPOGRAPHY.bodyMedium, fontFamily: FONT_FAMILY.bold, color: "#FFFFFF" }}>
              Open Best Value
            </Text>
            <Ionicons name="arrow-forward" size={16} color="#FFFFFF" />
          </SpringPressable>
        </View>
      ) : null}
    </View>
  );
}

function FloatingZzz({
  delay,
  size,
  startX,
  startY,
  color,
  label,
}: {
  delay: number;
  size: number;
  startX: number;
  startY: number;
  color: string;
  label: string;
}) {
  const progress = useSharedValue(0);

  useEffect(() => {
    progress.value = withDelay(
      delay,
      withRepeat(
        withTiming(1, { duration: 2400, easing: Easing.out(Easing.cubic) }),
        -1,
        false,
      ),
    );
  }, [delay, progress]);

  const style = useAnimatedStyle(() => {
    const p = progress.value;
    const opacity = p < 0.18 ? p / 0.18 : p > 0.72 ? (1 - p) / 0.28 : 1;
    return {
      opacity,
      transform: [
        { translateY: -p * 42 },
        { translateX: Math.sin(p * Math.PI * 2) * 8 + p * 10 },
        { scale: 0.72 + p * 0.48 },
        { rotateZ: `${-8 + p * 16}deg` },
      ],
    };
  });

  return (
    <Animated.Text
      style={[
        {
          position: "absolute",
          left: startX,
          top: startY,
          fontSize: size,
          fontFamily: FONT_FAMILY.bold,
          color,
        },
        style,
      ]}
    >
      {label}
    </Animated.Text>
  );
}

function SpecRow({
  label,
  value,
  highlight,
  c,
}: {
  label: string;
  value: string;
  highlight: boolean;
  c: ReturnType<typeof useAppColors>;
}) {
  return (
    <View style={styles.specRow}>
      <Text style={{ ...TYPOGRAPHY.badge, color: c.textMuted }}>{label}</Text>
      <Text
        style={{
          ...TYPOGRAPHY.price,
          color: highlight ? c.emeraldText : c.text,
          textTransform: "capitalize",
        }}
      >
        {value}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  heroWrap: {
    width: 185,
    height: 185,
    position: "relative",
    alignItems: "center",
    justifyContent: "center",
  },
  empty: {
    padding: 32,
    borderRadius: 24,
    borderWidth: 1,
    alignItems: "center",
    gap: 10,
    marginTop: 24,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.06,
    shadowRadius: 16,
    elevation: 2,
  },
  emptyIconCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 4,
  },
  emptyTitle: { ...TYPOGRAPHY.title },
  emptySub: {
    ...TYPOGRAPHY.bodyMedium,
    textAlign: "center",
    maxWidth: 280,
  },
  browseBtn: {
    marginTop: 8,
    paddingHorizontal: 22,
    height: 44,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  browseBtnText: {
    ...TYPOGRAPHY.bodyMedium,
    fontFamily: FONT_FAMILY.bold,
    color: "#FFFFFF",
  },
  verdictCard: {
    borderRadius: 20,
    padding: 14,
    gap: 4,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.05,
    shadowRadius: 14,
    elevation: 2,
  },
  verdictHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingBottom: 6,
  },
  verdictEyebrow: {
    ...TYPOGRAPHY.eyebrow,
  },
  verdictRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingVertical: 11,
    minHeight: 54,
  },
  verdictIconBox: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  bottomBar: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 16,
    paddingTop: 12,
    borderTopWidth: 1,
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.06,
    shadowRadius: 12,
    elevation: 8,
  },
  clearBottomBtn: {
    height: 48,
    paddingHorizontal: 18,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  openWinnerBtn: {
    flex: 1,
    height: 48,
    borderRadius: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
  toolbarRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 2,
  },
  countText: {
    ...TYPOGRAPHY.caption,
    fontFamily: FONT_FAMILY.semiBold,
  },
  col: {
    width: 248,
    borderRadius: 22,
    overflow: "hidden",
    gap: 12,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.08,
    shadowRadius: 16,
    elevation: 3,
  },
  imgWrap: {
    height: 128,
    width: "100%",
    position: "relative",
    backgroundColor: "#E5E7EB",
  },
  img: {
    width: "100%",
    height: "100%",
  },
  removeCircle: {
    position: "absolute",
    top: 8,
    right: 8,
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: "rgba(255,255,255,0.92)",
    alignItems: "center",
    justifyContent: "center",
  },
  winnerBadge: {
    position: "absolute",
    bottom: 8,
    left: 10,
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 999,
  },
  winnerBadgeText: {
    ...TYPOGRAPHY.badge,
    color: "#FFFFFF",
    fontSize: 10,
  },
  colTitle: {
    ...TYPOGRAPHY.cardTitle,
    fontFamily: FONT_FAMILY.bold,
    minHeight: 40,
  },
  locRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  locText: {
    ...TYPOGRAPHY.badge,
    flex: 1,
  },
  section: {
    paddingHorizontal: 14,
    paddingTop: 12,
    borderTopWidth: 1,
    gap: 8,
  },
  specRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 8,
  },
  amenityRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  checkDot: {
    width: 18,
    height: 18,
    borderRadius: 9,
    alignItems: "center",
    justifyContent: "center",
  },
  viewBtn: {
    height: 40,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  viewBtnText: {
    ...TYPOGRAPHY.caption,
    fontFamily: FONT_FAMILY.bold,
    color: "#FFFFFF",
  },
});
