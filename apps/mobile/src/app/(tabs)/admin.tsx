import React from "react";
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Ban, CheckCircle2 } from "lucide-react-native";
import { ScreenHeader } from "@/components/screen-header";
import { fetchListingsApi, patchListingApi } from "@/services/api";
import { useAppColors } from "@/theme/tokens";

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
        <Text style={{ color: c.headerSubtle, fontSize: 13, fontWeight: "500" }}>
          Verify owner KYC and remove spam listings
        </Text>
      </ScreenHeader>

      <ScrollView contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: 108 }}>
        <Text style={{ color: c.textMuted, fontSize: 11, fontWeight: "700", letterSpacing: 0.8 }}>
          LISTINGS MODERATION QUEUE
        </Text>

        {items.map((item) => (
          <View
            key={item.id}
            style={[
              styles.card,
              { backgroundColor: c.card, borderColor: c.borderSoft, shadowColor: c.aubergine },
            ]}
          >
            <Text style={{ color: c.text, fontWeight: "700", fontSize: 15 }}>{item.title}</Text>
            <Text style={{ color: c.textMuted, fontSize: 12 }}>
              {item.ownerName} · {item.city} · {item.verified ? "KYC Verified" : "Pending KYC"}
            </Text>
            <View style={{ flexDirection: "row", gap: 8, marginTop: 8 }}>
              {!item.verified ? (
                <Pressable
                  onPress={() => void handleVerify(item.id)}
                  style={[styles.actionBtn, { borderColor: c.emerald, backgroundColor: c.emeraldBg }]}
                >
                  <CheckCircle2 size={14} color={c.emeraldText} />
                  <Text style={{ color: c.emeraldText, fontSize: 12, fontWeight: "700" }}>
                    Verify KYC
                  </Text>
                </Pressable>
              ) : null}
              <Pressable
                onPress={() => void handleBlock(item.id)}
                style={[styles.actionBtn, { borderColor: c.danger, backgroundColor: c.dangerBg }]}
              >
                <Ban size={14} color={c.danger} />
                <Text style={{ color: c.danger, fontSize: 12, fontWeight: "700" }}>Block</Text>
              </Pressable>
            </View>
          </View>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  card: {
    padding: 16,
    borderRadius: 22,
    borderWidth: 1,
    gap: 5,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.08,
    shadowRadius: 16,
    elevation: 3,
  },
  actionBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
    borderWidth: 1,
  },
});
