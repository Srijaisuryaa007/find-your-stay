import React from "react";
import { Alert, ScrollView, StyleSheet, Text, View } from "react-native";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import Ionicons from "@expo/vector-icons/Ionicons";
import { AppButton } from "@/components/ui/app-button";
import { ScreenHeader } from "@/components/screen-header";
import { fetchListingsApi, patchListingApi } from "@/services/api";
import { FONT_FAMILY, RADIUS, SHADOW, TYPOGRAPHY, useAppColors } from "@/theme/tokens";

export default function AdminScreen() {
  const c = useAppColors();
  const queryClient = useQueryClient();

  const { data } = useQuery({
    queryKey: ["mobile-admin-listings"],
    queryFn: () => fetchListingsApi({}),
  });

  async function handleVerify(id: string) {
    await patchListingApi(id, { verified: true });
    await queryClient.invalidateQueries({ queryKey: ["mobile-admin-listings"] });
    await queryClient.invalidateQueries({ queryKey: ["mobile-listings"] });
    Alert.alert("Verified", "Owner KYC badge enabled.");
  }

  async function handleBlock(id: string) {
    await patchListingApi(id, { status: "blocked" });
    await queryClient.invalidateQueries({ queryKey: ["mobile-admin-listings"] });
    await queryClient.invalidateQueries({ queryKey: ["mobile-listings"] });
    Alert.alert("Blocked", "Listing removed from public search.");
  }

  const items = (data?.items ?? []).slice(0, 12);

  return (
    <View style={[styles.screen, { backgroundColor: c.bg }]}>
      <ScreenHeader eyebrow="MODERATION" title="Review Queue">
        <Text style={[styles.headerSub, { color: c.headerSubtle }]}>
          Verify owner KYC and remove spam listings
        </Text>
      </ScreenHeader>

      <ScrollView
        contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: 108 }}
        showsVerticalScrollIndicator={false}
      >
        <Text style={[styles.sectionEyebrow, { color: c.textMuted }]}>
          LISTINGS MODERATION QUEUE · {items.length}
        </Text>

        {items.map((item) => (
          <View
            key={item.id}
            style={[
              styles.card,
              { backgroundColor: c.card, borderColor: c.borderSoft },
              SHADOW.sm,
            ]}
          >
            <View style={styles.cardTop}>
              <View style={{ flex: 1, gap: 3 }}>
                <Text style={[styles.itemTitle, { color: c.text }]} numberOfLines={1}>
                  {item.title}
                </Text>
                <Text style={[styles.itemMeta, { color: c.textMuted }]}>
                  {item.ownerName} · {item.city}
                </Text>
              </View>
              <View
                style={[
                  styles.statusBadge,
                  { backgroundColor: item.verified ? c.emeraldBg : c.amberBg },
                ]}
              >
                <Ionicons
                  name={item.verified ? "shield-checkmark" : "time-outline"}
                  size={12}
                  color={item.verified ? c.emeraldText : c.amberText}
                />
                <Text
                  style={[
                    styles.statusText,
                    { color: item.verified ? c.emeraldText : c.amberText },
                  ]}
                >
                  {item.verified ? "Verified" : "Pending"}
                </Text>
              </View>
            </View>

            <View style={{ flexDirection: "row", gap: 8, marginTop: 10 }}>
              {!item.verified ? (
                <AppButton
                  label="Verify KYC"
                  size="sm"
                  variant="primary"
                  leftIcon="checkmark-circle-outline"
                  onPress={() => void handleVerify(item.id)}
                  style={{ flex: 1 }}
                />
              ) : null}
              <AppButton
                label="Block"
                size="sm"
                variant="danger"
                leftIcon="ban-outline"
                onPress={() => void handleBlock(item.id)}
                style={!item.verified ? undefined : { flex: 1 }}
              />
            </View>
          </View>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  headerSub: {
    fontFamily: FONT_FAMILY.medium,
    fontSize: 13,
  },
  sectionEyebrow: {
    ...TYPOGRAPHY.eyebrow,
    marginBottom: 2,
  },
  card: {
    padding: 16,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
  },
  cardTop: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
  },
  itemTitle: {
    fontFamily: FONT_FAMILY.semiBold,
    fontSize: 15,
    letterSpacing: -0.2,
  },
  itemMeta: {
    fontFamily: FONT_FAMILY.regular,
    fontSize: 12.5,
  },
  statusBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: RADIUS.pill,
  },
  statusText: {
    fontFamily: FONT_FAMILY.semiBold,
    fontSize: 11,
  },
});
