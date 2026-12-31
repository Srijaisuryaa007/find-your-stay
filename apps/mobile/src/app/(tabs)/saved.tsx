import React from "react";
import { FlatList, StyleSheet, Text, View } from "react-native";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { router } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";
import { ListingCard } from "@/components/listing-card";
import { SpringPressable } from "@/components/motion";
import { ScreenHeader } from "@/components/screen-header";
import { StayFinderLoader3D } from "@/components/stayfinder-loader-3d";
import { fetchListingsApi, type MobileListing } from "@/services/api";
import { useAppStore } from "@/stores/app-store";
import { useTabBarScroll } from "@/stores/tab-bar-store";
import { FONT_FAMILY, TYPOGRAPHY, useAppColors } from "@/theme/tokens";

function getCachedPool(queryClient: ReturnType<typeof useQueryClient>): MobileListing[] | undefined {
  const byId = new Map<string, MobileListing>();
  const cachedGroups = [
    ...queryClient.getQueriesData<{ items: MobileListing[]; total: number }>({
      queryKey: ["mobile-listings"],
    }),
    ...queryClient.getQueriesData<{ items: MobileListing[]; total: number }>({
      queryKey: ["compare-pool"],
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

export default function SavedScreen() {
  const c = useAppColors();
  const queryClient = useQueryClient();
  const savedIds = useAppStore((s) => s.savedIds);
  const tabBarScroll = useTabBarScroll();
  const compareIds = useAppStore((s) => s.compareIds);

  const { data, isLoading } = useQuery({
    queryKey: ["saved-pool"],
    queryFn: () => fetchListingsApi({}),
    staleTime: 60_000,
    placeholderData: () => {
      const items = getCachedPool(queryClient);
      return items ? { items, total: items.length } : undefined;
    },
  });

  const savedItems = (data?.items ?? []).filter((item) => savedIds.includes(item.id));
  const showLoader = isLoading && savedItems.length === 0 && savedIds.length > 0;

  return (
    <View style={[styles.screen, { backgroundColor: c.bg }]}>
      <ScreenHeader eyebrow="SHORTLIST" title="Saved Rooms">
        <Text style={{ color: c.headerSubtle, ...TYPOGRAPHY.bodyMedium }}>
          {savedItems.length} {savedItems.length === 1 ? "room" : "rooms"} shortlisted
        </Text>
      </ScreenHeader>

      <FlatList
        data={savedItems}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => <ListingCard listing={item} />}
        onScroll={tabBarScroll.onScroll}
        scrollEventThrottle={tabBarScroll.scrollEventThrottle}
        contentContainerStyle={{ padding: 16, paddingBottom: 156 }}
        ListEmptyComponent={
          showLoader ? (
            <View
              style={[
                styles.empty,
                { backgroundColor: "#FFFFFF", borderColor: c.borderSoft, shadowColor: c.aubergine },
              ]}
            >
              <StayFinderLoader3D size={120} />
              <Text style={[styles.emptySub, { color: c.textMuted }]}>Loading saved rooms...</Text>
            </View>
          ) : (
            <View
              style={[
                styles.empty,
                { backgroundColor: c.card, borderColor: c.borderSoft, shadowColor: c.aubergine },
              ]}
            >
              <View style={[styles.emptyIcon, { backgroundColor: c.secondaryBg }]}>
                <Ionicons name="bookmark-outline" size={24} color={c.aubergine} />
              </View>
              <Text style={[styles.emptyTitle, { color: c.text }]}>No saved rooms yet</Text>
              <Text style={[styles.emptySub, { color: c.textMuted }]}>
                Tap the bookmark icon on any room card to keep your top options in one place.
              </Text>
              <SpringPressable
                haptic
                onPress={() => router.push("/(tabs)")}
                style={[styles.exploreBtn, { backgroundColor: c.aubergine }]}
              >
                <Text style={{ color: "#FFFFFF", ...TYPOGRAPHY.bodyMedium, fontFamily: FONT_FAMILY.bold }}>
                  Browse Locations
                </Text>
              </SpringPressable>
            </View>
          )
        }
      />

      {/* Thumb-Zone Floating Compare Pill */}
      {compareIds.length > 0 || savedItems.length >= 2 ? (
        <View style={styles.fabWrap} pointerEvents="box-none">
          <SpringPressable
            haptic
            onPress={() => {
              if (compareIds.length === 0 && savedItems.length >= 2) {
                savedItems.slice(0, 3).forEach((s) => useAppStore.getState().toggleCompare(s.id));
              }
              router.push("/compare");
            }}
            style={[
              styles.floatingCta,
              { backgroundColor: c.aubergine, shadowColor: c.aubergineDark },
            ]}
          >
            <Ionicons name="git-compare-outline" size={16} color={c.gold} />
            <Text style={{ ...TYPOGRAPHY.bodyMedium, fontFamily: FONT_FAMILY.bold, color: "#FFFFFF" }}>
              {compareIds.length > 0
                ? `Compare (${compareIds.length}/3)`
                : "Compare Saved"}
            </Text>
            <Ionicons name="arrow-forward" size={15} color="#FFFFFF" />
          </SpringPressable>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  fabWrap: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 92,
    alignItems: "center",
  },
  floatingCta: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    height: 48,
    paddingHorizontal: 22,
    borderRadius: 999,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.18,
    shadowRadius: 16,
    elevation: 6,
  },
  compareBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
  },
  compareBtnText: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "700",
  },
  empty: {
    padding: 28,
    borderRadius: 22,
    borderWidth: 1,
    alignItems: "center",
    gap: 8,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.08,
    shadowRadius: 18,
    elevation: 3,
  },
  emptyIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 4,
  },
  emptyTitle: { fontSize: 16, fontWeight: "700" },
  emptySub: { fontSize: 13, textAlign: "center", lineHeight: 19 },
  exploreBtn: {
    marginTop: 8,
    paddingHorizontal: 18,
    paddingVertical: 11,
    borderRadius: 12,
  },
});
