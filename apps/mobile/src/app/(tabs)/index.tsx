import React, { useMemo, useState } from "react";
import {
  Alert,
  FlatList,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from "react-native";
import * as Location from "expo-location";
import { Image } from "expo-image";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { router } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";
import { HUBS, type SeedListingRecord } from "@stayfinder/db/seed-catalog";
import { ListingCard } from "@/components/listing-card";
import { SpringPressable } from "@/components/motion";
import { ScreenHeader } from "@/components/screen-header";
import { LocationPin3D } from "@/components/ui/webp-loop-3d";
import {
  createSavedSearchApi,
  fetchListingsApi,
  fetchRecommendationsApi,
} from "@/services/api";
import { useAppStore } from "@/stores/app-store";
import { useTabBarScroll } from "@/stores/tab-bar-store";
import { FONT_FAMILY, TYPOGRAPHY, useAppColors } from "@/theme/tokens";

const CITIES = ["", "Chennai", "Bengaluru", "Coimbatore", "Hyderabad", "Pune"];

const CITY_LANDMARKS: Record<string, string> = {
  chennai: "https://images.unsplash.com/photo-1582510003544-4d00b7f74220?auto=format&fit=crop&w=800&q=80",
  bengaluru: "https://images.unsplash.com/photo-1596176530529-78163a4f7af2?auto=format&fit=crop&w=800&q=80",
  hyderabad: "https://images.unsplash.com/photo-1572445271230-a78b5944a659?auto=format&fit=crop&w=800&q=80",
  pune: "https://images.unsplash.com/photo-1595658658481-d53d3f999875?auto=format&fit=crop&w=800&q=80",
  coimbatore: "https://images.unsplash.com/photo-1602216056096-3b40cc0c9944?auto=format&fit=crop&w=800&q=80",
};

function getLocalityLandmark(city: string, fallback: string): string {
  return CITY_LANDMARKS[city.trim().toLowerCase()] ?? fallback;
}
const PROPERTY_TYPES: { key: SeedListingRecord["type"] | ""; label: string }[] = [
  { key: "", label: "All" },
  { key: "pg", label: "PG" },
  { key: "single_room", label: "Single" },
  { key: "one_rk", label: "1RK" },
  { key: "one_bhk", label: "1BHK" },
  { key: "hostel", label: "Hostel" },
];

export default function ExploreScreen() {
  const c = useAppColors();
  const queryClient = useQueryClient();
  const tabBarScroll = useTabBarScroll();
  const filters = useAppStore((s) => s.filters);
  const setFilters = useAppStore((s) => s.setFilters);
  const resetFilters = useAppStore((s) => s.resetFilters);
  const compareCount = useAppStore((s) => s.compareIds.length);
  const user = useAppStore((s) => s.user);
  const onboardingIntent = useAppStore((s) => s.onboardingIntent);

  const [filterOpen, setFilterOpen] = useState(false);
  const [viewMode, setViewMode] = useState<"list" | "map">("list");
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [locating, setLocating] = useState(false);

  const effectiveBudget = filters.maxRent ?? user?.budgetMax ?? undefined;
  const effectiveCity = filters.city || user?.preferredCity || undefined;

  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (filters.city) count += 1;
    if (filters.type) count += 1;
    if (filters.genderPref) count += 1;
    if (filters.maxRent) count += 1;
    if (filters.foodIncluded) count += 1;
    if (filters.ac) count += 1;
    if (filters.wifi) count += 1;
    if (filters.attachedBathroom) count += 1;
    if (filters.parking) count += 1;
    return count;
  }, [filters]);

  const { data, isLoading, refetch, isRefetching } = useQuery({
    queryKey: ["mobile-listings", filters],
    queryFn: () => fetchListingsApi(filters),
  });

  const { data: recommended = [] } = useQuery({
    queryKey: [
      "mobile-recommendations",
      effectiveBudget,
      effectiveCity,
      coords?.lat,
      coords?.lng,
      user?.occupation,
      filters.foodIncluded,
      filters.ac,
      filters.wifi,
      filters.attachedBathroom,
      filters.parking,
    ],
    queryFn: () =>
      fetchRecommendationsApi({
        budgetMax: effectiveBudget,
        lat: coords?.lat,
        lng: coords?.lng,
        preferredCity: effectiveCity,
        occupation: user?.occupation,
        foodIncluded: filters.foodIncluded,
        ac: filters.ac,
        wifi: filters.wifi,
        attachedBathroom: filters.attachedBathroom,
        parking: filters.parking,
      }),
  });

  async function handleNearMe() {
    setLocating(true);
    try {
      const perm = await Location.requestForegroundPermissionsAsync();
      if (perm.status !== "granted") {
        Alert.alert("Location Permission", "Allow location access to find rooms closest to you.");
        return;
      }
      const pos = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });
      setCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude });
    } catch {
      Alert.alert("Location Unavailable", "Could not fetch GPS coordinates right now.");
    } finally {
      setLocating(false);
    }
  }

  function handleResetAll() {
    resetFilters();
    setCoords(null);
  }

  const items = data?.items ?? [];

  const visibleHubs = useMemo(() => {
    if (filters.city) {
      const cityMatches = HUBS.filter(
        (h) => h.city.toLowerCase() === filters.city.toLowerCase(),
      );
      if (cityMatches.length > 0) return cityMatches;
    }
    const seenCities = new Set<string>();
    const diverse: typeof HUBS = [];
    for (const h of HUBS) {
      if (!seenCities.has(h.city)) {
        seenCities.add(h.city);
        diverse.push(h);
      }
    }
    return diverse;
  }, [filters.city]);

  const areaGroups = useMemo(() => {
    const map = new Map<
      string,
      { area: string; city: string; count: number; minRent: number; sample: SeedListingRecord }
    >();
    for (const item of items) {
      const key = `${item.city}:${item.area}`;
      const existing = map.get(key);
      if (!existing) {
        map.set(key, {
          area: item.area,
          city: item.city,
          count: 1,
          minRent: item.rent,
          sample: item,
        });
      } else {
        existing.count += 1;
        existing.minRent = Math.min(existing.minRent, item.rent);
      }
    }
    return Array.from(map.values());
  }, [items]);

  const headingTitle = "Explore Locations";

  return (
    <View style={[styles.screen, { backgroundColor: c.bg }]}>
      <ScreenHeader
        eyebrow="FIND STAY"
        title={headingTitle}
        rightSlot={
          <>
            {compareCount > 0 ? (
              <Pressable
                onPress={() => router.push("/compare")}
                style={[styles.headerActionPill, { backgroundColor: c.gold }]}
              >
                <Ionicons name="git-compare-outline" size={14} color="#FFFFFF" />
                <Text style={styles.headerActionPillText}>{compareCount}</Text>
              </Pressable>
            ) : null}
            <Pressable
              onPress={() => setViewMode((v) => (v === "list" ? "map" : "list"))}
              accessibilityLabel="Toggle area view"
              style={[styles.headerIconBtn, { backgroundColor: c.headerPillBg }]}
            >
              {viewMode === "list" ? (
                <Ionicons name="grid-outline" size={18} color="#FFFFFF" />
              ) : (
                <Ionicons name="list-outline" size={18} color="#FFFFFF" />
              )}
            </Pressable>
          </>
        }
      >
        {/* Aubergine Frosted Search Bar + Single Separate Filter Button */}
        <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
          <View
            style={[
              styles.searchBar,
              {
                backgroundColor: "rgba(255,255,255,0.12)",
                borderWidth: 1,
                borderColor: "rgba(255,255,255,0.16)",
                flex: 1,
              },
            ]}
          >
            <LocationPin3D size={24} />
            <TextInput
              value={filters.q}
              onChangeText={(q) => setFilters({ q })}
              placeholder="City, area, or college..."
              placeholderTextColor={c.headerMuted}
              style={styles.searchInput}
              returnKeyType="search"
            />
            {filters.q ? (
              <Pressable onPress={() => setFilters({ q: "" })} hitSlop={8}>
                <Ionicons name="close-circle" size={15} color={c.headerMuted} />
              </Pressable>
            ) : null}
            <Pressable
              onPress={() => void handleNearMe()}
              accessibilityLabel="Locate me"
              style={styles.locateBtn}
            >
              <Ionicons name={coords ? "navigate" : "navigate-outline"} size={16} color={c.gold} />
            </Pressable>
          </View>

          <Pressable
            onPress={() => setFilterOpen(true)}
            accessibilityLabel="Open filters"
            style={[
              styles.headerFilterBtn,
              {
                backgroundColor: activeFilterCount > 0 ? c.gold : "rgba(255,255,255,0.12)",
                borderWidth: 1,
                borderColor: activeFilterCount > 0 ? c.gold : "rgba(255,255,255,0.16)",
              },
            ]}
          >
            <Ionicons name="options-outline" size={18} color="#FFFFFF" />
            {activeFilterCount > 0 ? (
              <View style={[styles.headerFilterBadge, { backgroundColor: c.aubergine }]}>
                <Text style={styles.countBadgeText}>{activeFilterCount}</Text>
              </View>
            ) : null}
          </Pressable>
        </View>
      </ScreenHeader>

      {/* Airbnb-style Horizontal Category Icon Strip */}
      <View
        style={{
          backgroundColor: c.card,
          borderBottomWidth: 1,
          borderBottomColor: c.borderSoft,
        }}
      >
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ paddingHorizontal: 16, gap: 22 }}
        >
          {(
            [
              { key: "", label: "All", icon: "apps-outline", activeIcon: "apps" },
              { key: "pg", label: "PG", icon: "bed-outline", activeIcon: "bed" },
              { key: "single_room", label: "Single", icon: "person-outline", activeIcon: "person" },
              { key: "one_rk", label: "1RK", icon: "home-outline", activeIcon: "home" },
              { key: "one_bhk", label: "1BHK", icon: "business-outline", activeIcon: "business" },
              { key: "two_bhk_shared", label: "2BHK", icon: "people-outline", activeIcon: "people" },
              { key: "hostel", label: "Hostel", icon: "layers-outline", activeIcon: "layers" },
            ] as const
          ).map((cat) => {
            const active = filters.type === cat.key;
            return (
              <Pressable
                key={cat.key || "all"}
                onPress={() => setFilters({ type: cat.key })}
                style={{
                  alignItems: "center",
                  paddingTop: 12,
                  paddingBottom: 10,
                  gap: 4,
                  borderBottomWidth: 2,
                  borderBottomColor: active ? c.aubergine : "transparent",
                }}
              >
                <Ionicons
                  name={active ? cat.activeIcon : cat.icon}
                  size={20}
                  color={active ? c.aubergine : c.textSubtle}
                />
                <Text
                  style={{
                    ...TYPOGRAPHY.badge,
                    fontFamily: active ? FONT_FAMILY.semiBold : FONT_FAMILY.medium,
                    color: active ? c.aubergine : c.textMuted,
                  }}
                >
                  {cat.label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      {viewMode === "map" ? (
        <ScrollView contentContainerStyle={[styles.listContent, { gap: 14 }]}>
          <View
            style={{
              flexDirection: "row",
              alignItems: "baseline",
              justifyContent: "space-between",
            }}
          >
            <Text style={{ ...TYPOGRAPHY.title, color: c.text }}>
              Explore by Locality
            </Text>
            <Text style={{ ...TYPOGRAPHY.badge, color: c.textMuted }}>
              {areaGroups.length} {areaGroups.length === 1 ? "area" : "areas"}
            </Text>
          </View>

          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 12 }}>
            {areaGroups.map((g) => (
              <SpringPressable
                key={`${g.city}:${g.area}`}
                haptic
                onPress={() => {
                  setFilters({ city: g.city, q: g.area });
                  setViewMode("list");
                }}
                style={{
                  width: "48%",
                  height: 196,
                  borderRadius: 18,
                  overflow: "hidden",
                  backgroundColor: c.secondaryBg,
                  position: "relative",
                  shadowColor: c.aubergineDark,
                  shadowOffset: { width: 0, height: 6 },
                  shadowOpacity: 0.08,
                  shadowRadius: 14,
                  elevation: 3,
                }}
              >
                <Image
                  source={{ uri: getLocalityLandmark(g.city, g.sample.images[0] ?? "") }}
                  style={{ width: "100%", height: "100%" }}
                  contentFit="cover"
                  transition={200}
                />

                {/* Top-left count pill */}
                <View
                  style={{
                    position: "absolute",
                    top: 10,
                    left: 10,
                    backgroundColor: "rgba(255,255,255,0.92)",
                    paddingHorizontal: 9,
                    paddingVertical: 4,
                    borderRadius: 999,
                  }}
                >
                  <Text
                    style={{
                      ...TYPOGRAPHY.badge,
                      fontFamily: FONT_FAMILY.semiBold,
                      color: c.text,
                    }}
                  >
                    {g.count} {g.count === 1 ? "stay" : "stays"}
                  </Text>
                </View>

                {/* Subtle dark bottom scrim + crisp text */}
                <View
                  style={{
                    position: "absolute",
                    left: 0,
                    right: 0,
                    bottom: 0,
                    paddingHorizontal: 12,
                    paddingTop: 28,
                    paddingBottom: 12,
                    backgroundColor: "rgba(20, 20, 19, 0.62)",
                    gap: 1,
                  }}
                >
                  <Text
                    style={{
                      ...TYPOGRAPHY.cardTitle,
                      fontFamily: FONT_FAMILY.bold,
                      color: "#FFFFFF",
                    }}
                    numberOfLines={1}
                  >
                    {g.area}
                  </Text>
                  <Text
                    style={{
                      ...TYPOGRAPHY.badge,
                      color: "rgba(255,255,255,0.78)",
                    }}
                    numberOfLines={1}
                  >
                    {g.city}
                  </Text>
                  <Text
                    style={{
                      ...TYPOGRAPHY.price,
                      fontSize: 12,
                      color: "#F0CE86",
                      marginTop: 4,
                    }}
                  >
                    From ₹{g.minRent.toLocaleString("en-IN")}/mo
                  </Text>
                </View>
              </SpringPressable>
            ))}
          </View>
        </ScrollView>
      ) : (
        <FlatList
          data={items}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => <ListingCard listing={item} />}
          refreshing={isRefetching}
          onRefresh={() => void refetch()}
          onScroll={tabBarScroll.onScroll}
          scrollEventThrottle={tabBarScroll.scrollEventThrottle}
          initialNumToRender={6}
          maxToRenderPerBatch={6}
          windowSize={5}
          removeClippedSubviews
          contentContainerStyle={styles.listContent}
          ListHeaderComponent={
            <View style={{ marginBottom: 14 }}>
              {/* Recommended for You Rail */}
              {recommended.length > 0 ? (
                <View style={{ marginBottom: 20 }}>
                  <View style={styles.recHeader}>
                    <View style={styles.recHeaderLeft}>
                      <View style={[styles.recAccentDot, { backgroundColor: c.gold }]} />
                      <Text style={[styles.recTitle, { color: c.text }]}>
                        Recommended for You
                      </Text>
                    </View>
                    <Text style={[styles.recHeaderSub, { color: c.textSubtle }]}>
                      {recommended.length} {recommended.length === 1 ? "pick" : "picks"}
                    </Text>
                  </View>
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={{ gap: 12, paddingRight: 4 }}
                  >
                    {recommended.map((rec) => (
                      <SpringPressable
                        key={rec.id}
                        haptic
                        onPress={() => router.push(`/listings/${rec.id}`)}
                        style={[
                          styles.recCard,
                          {
                            backgroundColor: c.card,
                            borderColor: c.borderSoft,
                            shadowColor: c.aubergine,
                          },
                        ]}
                      >
                        <View style={styles.recTopRow}>
                          <View style={[styles.matchPill, { backgroundColor: c.emeraldBg }]}>
                            <View style={[styles.matchDot, { backgroundColor: c.emerald }]} />
                            <Text style={[styles.matchText, { color: c.emeraldText }]}>
                              {rec.matchScore}% match
                            </Text>
                          </View>
                          <Ionicons name="arrow-up-outline" size={14} color={c.textSubtle} style={{ transform: [{ rotate: "45deg" }] }} />
                        </View>

                        <View style={{ gap: 3, marginTop: 2 }}>
                          <Text style={[styles.recCardTitle, { color: c.text }]} numberOfLines={1}>
                            {rec.title}
                          </Text>
                          <Text style={[styles.recReason, { color: c.textMuted }]} numberOfLines={1}>
                            {rec.matchReasons.join(" · ") || `${rec.area}, ${rec.city}`}
                          </Text>
                        </View>

                        <View style={[styles.recFooter, { borderTopColor: c.borderSoft }]}>
                          <View style={styles.recPriceRow}>
                            <Text style={[styles.recPriceVal, { color: c.text }]}>
                              ₹{rec.rent.toLocaleString("en-IN")}
                            </Text>
                            <Text style={[styles.recPriceUnit, { color: c.textSubtle }]}>
                              /mo
                            </Text>
                          </View>
                          <Text style={[styles.recViewLink, { color: c.aubergine }]}>
                            View
                          </Text>
                        </View>
                      </SpringPressable>
                    ))}
                  </ScrollView>
                </View>
              ) : null}

              {/* Main Spots for Selected City */}
              <View style={{ marginBottom: 14 }}>
                <Text style={[styles.sectionLabel, { color: c.textMuted, marginBottom: 8 }]}>
                  {filters.city
                    ? `MAIN SPOTS IN ${filters.city.toUpperCase()}`
                    : "POPULAR SPOTS"}
                </Text>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={{ gap: 8 }}
                >
                  <Pressable
                    onPress={() => void handleNearMe()}
                    style={[
                      styles.hubCard,
                      {
                        backgroundColor: coords ? c.emeraldBg : c.card,
                        borderColor: coords ? c.emerald : c.border,
                      },
                    ]}
                  >
                    <Ionicons name={coords ? "navigate" : "navigate-outline"} size={13} color={coords ? c.emeraldText : c.aubergine} />
                    <Text
                      style={[
                        styles.hubName,
                        { color: coords ? c.emeraldText : c.aubergine },
                      ]}
                    >
                      {locating ? "Locating..." : coords ? "GPS Active" : "Near Me"}
                    </Text>
                  </Pressable>

                  {activeFilterCount > 0 || coords ? (
                    <Pressable
                      onPress={handleResetAll}
                      style={[
                        styles.hubCard,
                        { backgroundColor: c.card, borderColor: c.border },
                      ]}
                    >
                      <Ionicons name="refresh-outline" size={13} color={c.textMuted} />
                      <Text style={[styles.hubName, { color: c.textMuted }]}>
                        Reset
                      </Text>
                    </Pressable>
                  ) : null}

                  {visibleHubs.map((hub) => {
                    const active = filters.q.toLowerCase() === hub.area.toLowerCase();
                    return (
                      <Pressable
                        key={hub.slug}
                        onPress={() =>
                          setFilters({
                            q: active ? "" : hub.area,
                            city: hub.city,
                          })
                        }
                        style={[
                          styles.hubCard,
                          {
                            backgroundColor: active ? c.aubergine : c.card,
                            borderColor: active ? c.aubergine : c.border,
                          },
                        ]}
                      >
                        <Ionicons name="location" size={13} color={active ? c.gold : c.aubergine} />
                        <Text
                          style={[
                            styles.hubName,
                            { color: active ? "#FFFFFF" : c.text },
                          ]}
                          numberOfLines={1}
                        >
                          {hub.name}
                        </Text>
                      </Pressable>
                    );
                  })}
                </ScrollView>
              </View>

              <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 16 }}>
                <Text style={[styles.countText, { color: c.textMuted, paddingHorizontal: 0 }]}>
                  {isLoading ? "Searching rooms..." : `${data?.total ?? 0} vacant rooms available`}
                </Text>
                <Pressable
                  onPress={() => {
                    void createSavedSearchApi({
                      city: filters.city || undefined,
                      type: filters.type || undefined,
                      maxRent: filters.maxRent ?? undefined,
                    })
                      .then(async () => {
                        await queryClient.invalidateQueries({ queryKey: ["mobile-saved-searches"] });
                        Alert.alert("Search Alert Saved", "View matching rooms anytime in your Profile.");
                      })
                      .catch((err) => {
                        Alert.alert("Alert", err instanceof Error ? err.message : "Could not save alert");
                      });
                  }}
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    gap: 4,
                    paddingHorizontal: 10,
                    paddingVertical: 5,
                    borderRadius: 999,
                    backgroundColor: c.card,
                    borderWidth: 1,
                    borderColor: c.borderSoft,
                  }}
                >
                  <Ionicons name="notifications-outline" size={13} color={c.aubergine} />
                  <Text style={{ color: c.aubergine, fontSize: 11, fontWeight: "700" }}>
                    Save Alert
                  </Text>
                </Pressable>
              </View>
            </View>
          }
          ListEmptyComponent={
            isLoading ? (
              <View style={{ gap: 14 }}>
                {[0, 1].map((idx) => (
                  <View
                    key={idx}
                    style={[
                      styles.emptyBox,
                      {
                        backgroundColor: c.card,
                        borderColor: c.borderSoft,
                        alignItems: "stretch",
                        padding: 16,
                      },
                    ]}
                  >
                    <View
                      style={{ height: 160, borderRadius: 14, backgroundColor: c.secondaryBg }}
                    />
                    <View
                      style={{
                        height: 18,
                        width: "55%",
                        borderRadius: 6,
                        backgroundColor: c.secondaryBg,
                        marginTop: 10,
                      }}
                    />
                    <View
                      style={{
                        height: 14,
                        width: "80%",
                        borderRadius: 6,
                        backgroundColor: c.secondaryBg,
                      }}
                    />
                  </View>
                ))}
              </View>
            ) : (
              <View
                style={[
                  styles.emptyBox,
                  { backgroundColor: c.card, borderColor: c.borderSoft, shadowColor: c.aubergine },
                ]}
              >
                <View
                  style={{
                    width: 52,
                    height: 52,
                    borderRadius: 16,
                    backgroundColor: c.secondaryBg,
                    alignItems: "center",
                    justifyContent: "center",
                    marginBottom: 4,
                  }}
                >
                  {onboardingIntent === "owner" ? (
                    <Ionicons name="business-outline" size={24} color={c.aubergine} />
                  ) : (
                    <Ionicons name="search-outline" size={24} color={c.aubergine} />
                  )}
                </View>
                <Text style={[styles.emptyTitle, { color: c.text }]}>No vacant rooms yet</Text>
                <Text style={[styles.emptySub, { color: c.textMuted }]}>
                  {activeFilterCount > 0
                    ? "No rooms match your current filters. Reset filters or save an alert."
                    : "Verified rooms posted by owners will appear here automatically."}
                </Text>
                <View style={{ flexDirection: "row", gap: 10, marginTop: 10 }}>
                  {activeFilterCount > 0 ? (
                    <Pressable
                      onPress={handleResetAll}
                      style={[styles.resetBtn, { backgroundColor: c.aubergine }]}
                    >
                      <Text style={{ color: "#FFFFFF", fontWeight: "600", fontSize: 13 }}>
                        Reset Filters
                      </Text>
                    </Pressable>
                  ) : null}
                  {onboardingIntent === "owner" ? (
                    <Pressable
                      onPress={() => router.push("/(tabs)/owner")}
                      style={[styles.resetBtn, { backgroundColor: c.gold }]}
                    >
                      <Text style={{ color: "#FFFFFF", fontWeight: "700", fontSize: 13 }}>
                        List a Room
                      </Text>
                    </Pressable>
                  ) : null}
                </View>
              </View>
            )
          }
        />
      )}

      {/* Unified Filter Bottom Sheet */}
      <Modal
        visible={filterOpen}
        animationType="slide"
        transparent
        onRequestClose={() => setFilterOpen(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={[styles.sheet, { backgroundColor: c.card, borderColor: c.borderSoft }]}>
            <View style={styles.sheetHeader}>
              <Text style={[styles.sheetTitle, { color: c.text }]}>Filter Rooms</Text>
              <Pressable onPress={() => setFilterOpen(false)}>
                <Ionicons name="close" size={22} color={c.textMuted} />
              </Pressable>
            </View>

            <ScrollView style={{ maxHeight: 480 }} showsVerticalScrollIndicator={false}>
              <Text style={[styles.filterLabel, { color: c.textMuted }]}>City</Text>
              <View style={styles.pillRow}>
                {CITIES.map((city) => (
                  <Pressable
                    key={city || "all-c"}
                    onPress={() => setFilters({ city })}
                    style={[
                      styles.pill,
                      {
                        backgroundColor: filters.city === city ? c.aubergine : c.secondaryBg,
                      },
                    ]}
                  >
                    <Text
                      style={{
                        color: filters.city === city ? "#FFFFFF" : c.text,
                        fontSize: 12,
                        fontWeight: "600",
                      }}
                    >
                      {city || "All Cities"}
                    </Text>
                  </Pressable>
                ))}
              </View>

              <Text style={[styles.filterLabel, { color: c.textMuted }]}>Room Type</Text>
              <View style={styles.pillRow}>
                {PROPERTY_TYPES.map((t) => (
                  <Pressable
                    key={t.key || "all-t"}
                    onPress={() => setFilters({ type: t.key })}
                    style={[
                      styles.pill,
                      {
                        backgroundColor: filters.type === t.key ? c.aubergine : c.secondaryBg,
                      },
                    ]}
                  >
                    <Text
                      style={{
                        color: filters.type === t.key ? "#FFFFFF" : c.text,
                        fontSize: 12,
                        fontWeight: "600",
                      }}
                    >
                      {t.label}
                    </Text>
                  </Pressable>
                ))}
              </View>

              <Text style={[styles.filterLabel, { color: c.textMuted }]}>Gender Preference</Text>
              <View style={styles.pillRow}>
                {(["", "boys", "girls", "any"] as const).map((g) => (
                  <Pressable
                    key={g || "all-g"}
                    onPress={() => setFilters({ genderPref: g })}
                    style={[
                      styles.pill,
                      {
                        backgroundColor: filters.genderPref === g ? c.aubergine : c.secondaryBg,
                      },
                    ]}
                  >
                    <Text
                      style={{
                        color: filters.genderPref === g ? "#FFFFFF" : c.text,
                        fontSize: 12,
                        fontWeight: "600",
                        textTransform: "capitalize",
                      }}
                    >
                      {g === "any" ? "Co-living" : g || "Any"}
                    </Text>
                  </Pressable>
                ))}
              </View>

              <Text style={[styles.filterLabel, { color: c.textMuted }]}>Max Monthly Rent</Text>
              <View style={styles.pillRow}>
                {[8000, 12000, 16000, 22000, null].map((cap) => (
                  <Pressable
                    key={String(cap)}
                    onPress={() => setFilters({ maxRent: cap })}
                    style={[
                      styles.pill,
                      { backgroundColor: filters.maxRent === cap ? c.gold : c.secondaryBg },
                    ]}
                  >
                    <Text
                      style={{
                        color: filters.maxRent === cap ? "#FFFFFF" : c.text,
                        fontSize: 12,
                        fontWeight: "600",
                      }}
                    >
                      {cap ? `Up to ₹${cap / 1000}k` : "Any"}
                    </Text>
                  </Pressable>
                ))}
              </View>

              <Text style={[styles.filterLabel, { color: c.textMuted }]}>Amenities</Text>
              {(
                [
                  ["foodIncluded", "Food Included"],
                  ["ac", "Air Conditioning (AC)"],
                  ["wifi", "High-Speed WiFi"],
                  ["attachedBathroom", "Attached Bathroom"],
                  ["parking", "Parking"],
                ] as const
              ).map(([key, label]) => (
                <View key={key} style={styles.switchRow}>
                  <Text style={{ color: c.text, fontSize: 14, fontWeight: "500" }}>{label}</Text>
                  <Switch
                    value={Boolean(filters[key])}
                    onValueChange={(val) => setFilters({ [key]: val })}
                    trackColor={{ false: c.border, true: c.aubergine }}
                    thumbColor="#FFFFFF"
                  />
                </View>
              ))}
            </ScrollView>

            <View style={styles.sheetFooter}>
              <Pressable
                onPress={() => {
                  handleResetAll();
                  setFilterOpen(false);
                }}
                style={[styles.footerBtn, { borderColor: c.border, borderWidth: 1 }]}
              >
                <Text style={{ color: c.text, fontWeight: "600" }}>Reset</Text>
              </Pressable>
              <Pressable
                onPress={() => setFilterOpen(false)}
                style={[styles.footerBtn, { backgroundColor: c.aubergine, flex: 1 }]}
              >
                <Text style={{ color: "#FFFFFF", fontWeight: "700" }}>
                  Show {data?.total ?? 0} Rooms
                </Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      {/* Thumb-Zone Floating Compare Pill */}
      {compareCount > 0 ? (
        <View
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            bottom: 92,
            alignItems: "center",
          }}
          pointerEvents="box-none"
        >
          <SpringPressable
            haptic
            onPress={() => router.push("/compare")}
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: 8,
              height: 48,
              paddingHorizontal: 22,
              borderRadius: 999,
              backgroundColor: c.aubergine,
              shadowColor: c.aubergineDark,
              shadowOffset: { width: 0, height: 8 },
              shadowOpacity: 0.2,
              shadowRadius: 16,
              elevation: 7,
            }}
          >
            <Ionicons name="git-compare-outline" size={16} color={c.gold} />
            <Text style={{ ...TYPOGRAPHY.bodyMedium, fontFamily: FONT_FAMILY.bold, color: "#FFFFFF" }}>
              Compare ({compareCount}/3)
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
  headerIconBtn: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  headerActionPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 10,
    height: 34,
    borderRadius: 12,
  },
  headerActionPillText: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "700",
  },
  searchBar: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    borderRadius: 14,
    paddingHorizontal: 14,
    height: 44,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    color: "#FFFFFF",
  },
  locateBtn: {
    paddingLeft: 6,
    paddingVertical: 4,
  },
  headerChipsRow: {
    gap: 8,
    paddingTop: 14,
  },
  headerFilterBtn: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    position: "relative",
  },
  headerFilterBadge: {
    position: "absolute",
    top: -4,
    right: -4,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 4,
  },
  headerChip: {
    paddingHorizontal: 16,
    paddingVertical: 7,
    borderRadius: 999,
  },
  headerChipText: {
    fontSize: 12,
    fontWeight: "600",
  },
  listContent: {
    padding: 16,
    paddingBottom: 108,
  },
  filterBar: {
    flexDirection: "row",
    gap: 8,
    marginBottom: 14,
  },
  smartPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
  },
  countBadge: {
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 4,
  },
  countBadgeText: {
    color: "#FFFFFF",
    fontSize: 10,
    fontWeight: "700",
  },
  recHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 11,
  },
  recHeaderLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  recAccentDot: {
    width: 6,
    height: 6,
    borderRadius: 999,
  },
  recTitle: {
    fontFamily: FONT_FAMILY.bold,
    fontSize: 16,
    lineHeight: 21,
    letterSpacing: -0.3,
  },
  recHeaderSub: {
    fontFamily: FONT_FAMILY.medium,
    fontSize: 12,
    letterSpacing: -0.1,
  },
  recCard: {
    width: 248,
    padding: 15,
    borderRadius: 18,
    borderWidth: 1,
    gap: 10,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.05,
    shadowRadius: 14,
    elevation: 2,
  },
  recTopRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  matchPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
  },
  matchDot: {
    width: 5,
    height: 5,
    borderRadius: 999,
  },
  matchText: {
    fontFamily: FONT_FAMILY.semiBold,
    fontSize: 11,
    letterSpacing: 0.05,
    fontVariant: ["tabular-nums"],
  },
  recCardTitle: {
    fontFamily: FONT_FAMILY.semiBold,
    fontSize: 15,
    lineHeight: 20,
    letterSpacing: -0.2,
  },
  recReason: {
    fontFamily: FONT_FAMILY.regular,
    fontSize: 12,
    lineHeight: 16,
  },
  recFooter: {
    flexDirection: "row",
    alignItems: "baseline",
    justifyContent: "space-between",
    paddingTop: 10,
    borderTopWidth: 1,
  },
  recPriceRow: {
    flexDirection: "row",
    alignItems: "baseline",
    gap: 2,
  },
  recPriceVal: {
    fontFamily: FONT_FAMILY.bold,
    fontSize: 16,
    lineHeight: 20,
    letterSpacing: -0.3,
    fontVariant: ["tabular-nums"],
  },
  recPriceUnit: {
    fontFamily: FONT_FAMILY.regular,
    fontSize: 12,
  },
  recViewLink: {
    fontFamily: FONT_FAMILY.semiBold,
    fontSize: 12,
    letterSpacing: -0.05,
  },
  hubCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1,
  },
  hubName: {
    ...TYPOGRAPHY.caption,
    fontFamily: FONT_FAMILY.semiBold,
  },
  countText: {
    ...TYPOGRAPHY.caption,
    fontFamily: FONT_FAMILY.semiBold,
  },
  sectionLabel: {
    ...TYPOGRAPHY.eyebrow,
    marginBottom: 10,
  },
  areaCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 14,
    borderRadius: 20,
    borderWidth: 1,
    marginBottom: 10,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.04,
    shadowRadius: 12,
    elevation: 2,
  },
  areaIcon: {
    width: 42,
    height: 42,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  areaTitle: {
    ...TYPOGRAPHY.cardTitle,
    fontFamily: FONT_FAMILY.bold,
  },
  areaSub: {
    fontSize: 12,
    marginTop: 2,
  },
  emptyBox: {
    padding: 28,
    borderRadius: 22,
    borderWidth: 1,
    alignItems: "center",
    gap: 8,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: "700",
  },
  emptySub: {
    fontSize: 13,
    textAlign: "center",
    lineHeight: 19,
  },
  resetBtn: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 12,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: "rgba(46, 30, 60, 0.45)",
    justifyContent: "flex-end",
  },
  sheet: {
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    padding: 20,
    borderTopWidth: 1,
  },
  sheetHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  sheetTitle: {
    fontSize: 18,
    fontWeight: "700",
  },
  filterLabel: {
    fontSize: 12,
    fontWeight: "700",
    marginTop: 14,
    marginBottom: 8,
  },
  pillRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  pill: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
  },
  switchRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 8,
  },
  sheetFooter: {
    flexDirection: "row",
    gap: 10,
    marginTop: 18,
  },
  footerBtn: {
    paddingVertical: 13,
    paddingHorizontal: 18,
    borderRadius: 14,
    alignItems: "center",
  },
});
