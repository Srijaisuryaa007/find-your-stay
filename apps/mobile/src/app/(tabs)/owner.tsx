import React, { useState } from "react";
import {
  Alert,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from "react-native";
import * as ImagePicker from "expo-image-picker";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { router } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";
import type { SeedListingRecord } from "@stayfinder/db/seed-catalog";
import { SpringPressable } from "@/components/motion";
import { ScreenHeader } from "@/components/screen-header";
import { TicketChatModal } from "@/components/ticket-chat-modal";
import { EmptyLeads3D } from "@/components/ui/webp-loop-3d";
import {
  confirmAvailabilityApi,
  createListingApi,
  deleteListingApi,
  fetchLeadsApi,
  fetchListingsApi,
  fetchMarketDemandApi,
  patchLeadApi,
  patchListingApi,
  verifyVisitCodeApi,
  type MobileLead,
  type MobileListing,
} from "@/services/api";
import { useAppStore } from "@/stores/app-store";
import { useTabBarScroll } from "@/stores/tab-bar-store";
import { FONT_FAMILY, useAppColors } from "@/theme/tokens";

const DEFAULT_RULES = [
  "ID proof mandatory at move-in",
  "No smoking indoors",
  "1-month notice period",
  "Quiet hours after 10:30 PM",
  "Visitors allowed until 9:00 PM",
  "No loud music or parties",
];

export default function OwnerScreen() {
  const c = useAppColors();
  const queryClient = useQueryClient();
  const tabBarScroll = useTabBarScroll();
  const user = useAppStore((s) => s.user);
  const authToken = useAppStore((s) => s.authToken);

  const [tab, setTab] = useState<"listings" | "leads">("listings");
  const [wizardOpen, setWizardOpen] = useState(false);
  const [step, setStep] = useState<1 | 2 | 3>(1);

  const [type, setType] = useState<SeedListingRecord["type"]>("pg");
  const [genderPref, setGenderPref] = useState<SeedListingRecord["genderPref"]>("any");
  const [sharing, setSharing] = useState<SeedListingRecord["sharing"]>("double");
  const [furnishing, setFurnishing] =
    useState<SeedListingRecord["furnishing"]>("fully_furnished");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [rent, setRent] = useState("9500");
  const [deposit, setDeposit] = useState("10000");
  const [totalBeds, setTotalBeds] = useState("1");
  const [contactPrivacy, setContactPrivacy] = useState<"public" | "on_request" | "on_approval">("public");
  const [chatLead, setChatLead] = useState<MobileLead | null>(null);
  const [city, setCity] = useState("Chennai");
  const [area, setArea] = useState("Velachery");
  const [address, setAddress] = useState("");
  const [foodIncluded, setFoodIncluded] = useState(true);
  const [ac, setAc] = useState(true);
  const [wifi, setWifi] = useState(true);
  const [attachedBathroom, setAttachedBathroom] = useState(true);
  const [parking, setParking] = useState(true);
  const [selectedRules, setSelectedRules] = useState<string[]>([
    "ID proof mandatory at move-in",
    "1-month notice period",
  ]);
  const [customRule, setCustomRule] = useState("");
  const [imageUri, setImageUri] = useState<string | undefined>(undefined);
  const [saving, setSaving] = useState(false);

  const [editingItem, setEditingItem] = useState<MobileListing | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editRent, setEditRent] = useState("");
  const [editDeposit, setEditDeposit] = useState("");
  const [editTotalBeds, setEditTotalBeds] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [savingEdit, setSavingEdit] = useState(false);

  const { data: listingsData } = useQuery({
    queryKey: ["mobile-owner-listings", user?.id],
    queryFn: () => fetchListingsApi({ ownerId: user?.id }),
    enabled: Boolean(user?.id),
  });

  const { data: leads = [] } = useQuery({
    queryKey: ["mobile-owner-leads"],
    queryFn: () => fetchLeadsApi(),
  });

  const { data: demand } = useQuery({
    queryKey: ["mobile-market-demand", city],
    queryFn: () => fetchMarketDemandApi(city),
  });

  async function handleLeadStatus(
    id: string,
    status: "visit_scheduled" | "approved" | "rejected" | "cancelled" | "closed",
  ) {
    const prevLeads = queryClient.getQueryData<MobileLead[]>(["mobile-owner-leads"]);
    queryClient.setQueryData<MobileLead[]>(["mobile-owner-leads"], (old) =>
      old?.map((l) => (l.id === id ? { ...l, status } : l)),
    );
    try {
      await patchLeadApi(id, status);
      void queryClient.invalidateQueries({ queryKey: ["mobile-owner-leads"] });
      void queryClient.invalidateQueries({ queryKey: ["mobile-my-visits"] });
    } catch (err) {
      if (prevLeads) queryClient.setQueryData(["mobile-owner-leads"], prevLeads);
      Alert.alert("Update Failed", err instanceof Error ? err.message : "Could not update lead");
    }
  }

  function toggleRule(rule: string) {
    setSelectedRules((prev) =>
      prev.includes(rule) ? prev.filter((r) => r !== rule) : [...prev, rule],
    );
  }

  function addCustomRule() {
    const trimmed = customRule.trim();
    if (trimmed.length < 3) return;
    if (!selectedRules.includes(trimmed)) {
      setSelectedRules((prev) => [...prev, trimmed]);
    }
    setCustomRule("");
  }

  async function pickPhoto() {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      Alert.alert("Permission required", "Allow photo access to upload room images.");
      return;
    }
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      quality: 0.8,
    });
    if (!res.canceled && res.assets[0]?.uri) {
      setImageUri(res.assets[0].uri);
    }
  }

  function optimisticPatchListing(id: string, patch: Partial<MobileListing>) {
    const key = ["mobile-owner-listings", user?.id] as const;
    const prev = queryClient.getQueryData<{ items: MobileListing[]; total: number }>(key);
    queryClient.setQueryData<{ items: MobileListing[]; total: number }>(key, (old) =>
      old
        ? {
            ...old,
            items: old.items.map((item) => (item.id === id ? { ...item, ...patch } : item)),
          }
        : old,
    );
    return () => {
      if (prev) queryClient.setQueryData(key, prev);
    };
  }

  async function handleToggle(item: MobileListing) {
    const next = item.status === "vacant" ? "occupied" : "vacant";
    const rollback = optimisticPatchListing(item.id, { status: next });
    try {
      await patchListingApi(item.id, { status: next });
      void queryClient.invalidateQueries({ queryKey: ["mobile-owner-listings"] });
      void queryClient.invalidateQueries({ queryKey: ["mobile-listings"] });
    } catch (err) {
      rollback();
      Alert.alert("Update Failed", err instanceof Error ? err.message : "Failed to update listing");
    }
  }

  async function handleDecrementBed(item: MobileListing) {
    const currentBeds = item.availableBeds ?? item.totalBeds ?? 1;
    const nextBeds = Math.max(0, currentBeds - 1);
    const rollback = optimisticPatchListing(item.id, {
      availableBeds: nextBeds,
      ...(nextBeds === 0 ? { status: "occupied" } : {}),
    });
    try {
      await patchListingApi(item.id, { availableBeds: nextBeds });
      void queryClient.invalidateQueries({ queryKey: ["mobile-owner-listings"] });
      void queryClient.invalidateQueries({ queryKey: ["mobile-listings"] });
      void queryClient.invalidateQueries({ queryKey: ["mobile-owner-leads"] });
    } catch (err) {
      rollback();
      Alert.alert("Update Failed", err instanceof Error ? err.message : "Failed to update beds");
    }
  }

  async function handleSetPrivacy(
    item: MobileListing,
    next: "public" | "on_request" | "on_approval",
  ) {
    if ((item.contactPrivacy ?? "public") === next) return;
    const rollback = optimisticPatchListing(item.id, { contactPrivacy: next });
    try {
      await patchListingApi(item.id, { contactPrivacy: next });
      void queryClient.invalidateQueries({ queryKey: ["mobile-owner-listings"] });
      void queryClient.invalidateQueries({ queryKey: ["mobile-listings"] });
      void queryClient.invalidateQueries({ queryKey: ["mobile-listing", item.id] });
    } catch (err) {
      rollback();
      Alert.alert("Privacy Update Failed", err instanceof Error ? err.message : "Failed to update privacy");
    }
  }

  function openEditModal(item: MobileListing) {
    setEditingItem(item);
    setEditTitle(item.title);
    setEditRent(String(item.rent));
    setEditDeposit(String(item.deposit));
    setEditTotalBeds(String(item.totalBeds ?? 1));
    setEditDescription(item.description);
  }

  async function handleSaveEdit() {
    if (!editingItem) return;
    const trimmedTitle = editTitle.trim();
    const trimmedDesc = editDescription.trim();
    const nextRent = Number(editRent);
    const nextDeposit = Number(editDeposit);
    const nextBeds = Number(editTotalBeds);

    if (trimmedTitle.length < 6) {
      Alert.alert("Invalid Title", "Title must be at least 6 characters.");
      return;
    }
    if (trimmedDesc.length < 15) {
      Alert.alert("Invalid Description", "Description must be at least 15 characters.");
      return;
    }
    if (!Number.isFinite(nextRent) || nextRent < 1000) {
      Alert.alert("Invalid Rent", "Enter a valid monthly rent (at least ₹1,000).");
      return;
    }
    if (!Number.isFinite(nextDeposit) || nextDeposit < 0) {
      Alert.alert("Invalid Deposit", "Enter a valid deposit amount (0 or more).");
      return;
    }
    if (!Number.isFinite(nextBeds) || nextBeds < 1 || nextBeds > 20) {
      Alert.alert("Invalid Beds", "Total beds must be between 1 and 20.");
      return;
    }

    const patch = {
      title: trimmedTitle,
      rent: Math.round(nextRent),
      deposit: Math.round(nextDeposit),
      totalBeds: Math.round(nextBeds),
      description: trimmedDesc,
    };
    const rollback = optimisticPatchListing(editingItem.id, patch);
    setSavingEdit(true);
    try {
      await patchListingApi(editingItem.id, patch);
      setEditingItem(null);
      void queryClient.invalidateQueries({ queryKey: ["mobile-owner-listings"] });
      void queryClient.invalidateQueries({ queryKey: ["mobile-listings"] });
      void queryClient.invalidateQueries({ queryKey: ["mobile-listing", editingItem.id] });
    } catch (err) {
      rollback();
      Alert.alert("Save Failed", err instanceof Error ? err.message : "Could not update property");
    } finally {
      setSavingEdit(false);
    }
  }

  function handleDeleteListing(item: MobileListing) {
    Alert.alert(
      "Delete Property?",
      `Remove "${item.title}" from StayFinder? Seekers will no longer see this listing.`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: () => {
            void (async () => {
              try {
                await deleteListingApi(item.id);
                // Immediately remove from all cached lists so it disappears in 0ms
                const filterOut = (old: { items: MobileListing[]; total: number } | undefined) =>
                  old
                    ? {
                        ...old,
                        items: old.items.filter((x) => x.id !== item.id),
                        total: Math.max(0, old.total - 1),
                      }
                    : old;
                queryClient.setQueryData<{ items: MobileListing[]; total: number }>(
                  ["mobile-owner-listings", user?.id],
                  filterOut,
                );
                queryClient.setQueriesData<{ items: MobileListing[]; total: number }>(
                  { queryKey: ["mobile-listings"] },
                  filterOut,
                );
                queryClient.setQueryData<{ items: MobileListing[]; total: number }>(
                  ["saved-pool"],
                  filterOut,
                );
                queryClient.setQueryData<{ items: MobileListing[]; total: number }>(
                  ["compare-pool"],
                  filterOut,
                );
                queryClient.removeQueries({ queryKey: ["mobile-listing", item.id] });
                void queryClient.invalidateQueries({ queryKey: ["mobile-owner-listings"] });
                void queryClient.invalidateQueries({ queryKey: ["mobile-listings"] });
                void queryClient.invalidateQueries({ queryKey: ["saved-pool"] });
                void queryClient.invalidateQueries({ queryKey: ["compare-pool"] });
                Alert.alert("Deleted", "Your listing has been removed.");
              } catch (err) {
                Alert.alert(
                  "Delete Failed",
                  err instanceof Error ? err.message : "Could not delete listing",
                );
              }
            })();
          },
        },
      ],
    );
  }

  async function handleVerifyVisitCode(leadId: string) {
    try {
      await verifyVisitCodeApi(leadId);
      await queryClient.invalidateQueries({ queryKey: ["mobile-owner-leads"] });
      Alert.alert("Visit Verified", "Doorstep visit verified. The seeker can now post a verified review.");
    } catch (err) {
      Alert.alert("Verification Failed", err instanceof Error ? err.message : "Could not verify visit");
    }
  }

  async function handlePublish() {
    if (!user || !authToken) {
      Alert.alert(
        "Sign in required",
        "Sign in as a Room Publisher to post verified rooms.",
        [
          { text: "Cancel", style: "cancel" },
          { text: "Sign In", onPress: () => router.push("/(tabs)/profile") },
        ],
      );
      return;
    }
    if (title.trim().length < 6) {
      Alert.alert("Incomplete Title", "Enter a clear room title (at least 6 characters).");
      return;
    }
    if (description.trim().length < 30) {
      Alert.alert(
        "Detailed Description Required",
        "Please write at least 30 characters describing room size, ventilation, water/power backup, and house rules.",
      );
      return;
    }
    if (!address.trim()) {
      Alert.alert("Address Required", "Enter the full street address for tenant verification.");
      return;
    }
    if (selectedRules.length === 0) {
      Alert.alert(
        "Rules & Regulations",
        "Select at least one house rule or regulation for clarity.",
      );
      return;
    }

    setSaving(true);
    try {
      await createListingApi({
        ownerPhone:
          user?.phone && user.phone.trim().length >= 10
            ? user.phone.trim()
            : "+919840000000",
        ownerName: user?.name ?? "Property Owner",
        title: title.trim(),
        description: description.trim(),
        type,
        genderPref,
        sharing,
        furnishing,
        rent: Number(rent) || 9500,
        deposit: Number(deposit) || 10000,
        city: city.trim() || "Chennai",
        area: area.trim() || "Velachery",
        address: address.trim(),
        foodIncluded,
        ac,
        wifi,
        attachedBathroom,
        parking,
        houseRules: selectedRules,
        contactPrivacy,
        totalBeds: Number(totalBeds) || 1,
        imageUri,
      });
      setWizardOpen(false);
      setStep(1);
      setTitle("");
      setDescription("");
      setAddress("");
      setImageUri(undefined);
      await queryClient.invalidateQueries({ queryKey: ["mobile-owner-listings"] });
      await queryClient.invalidateQueries({ queryKey: ["mobile-listings"] });
      Alert.alert("Published", "Your room listing is now live.");
    } catch (err) {
      Alert.alert("Publish Failed", err instanceof Error ? err.message : "Could not publish listing");
    } finally {
      setSaving(false);
    }
  }

  const listings = (listingsData?.items ?? []).slice(0, 12);

  return (
    <View style={[styles.screen, { backgroundColor: c.bg }]}>
      <ScreenHeader
        eyebrow="OWNER STUDIO"
        title="Manage Properties"
        rightSlot={
          <Pressable
            onPress={() => setWizardOpen(true)}
            style={[styles.addBtn, { backgroundColor: c.gold }]}
          >
            <Ionicons name="add" size={16} color="#FFFFFF" />
            <Text style={{ color: "#FFFFFF", fontWeight: "700", fontSize: 12 }}>Add Room</Text>
          </Pressable>
        }
      >
        <View style={styles.tabsRow}>
          <Pressable
            onPress={() => setTab("listings")}
            style={[
              styles.tabPill,
              { backgroundColor: tab === "listings" ? c.gold : c.headerPillBg },
            ]}
          >
            <Text
              style={{
                color: tab === "listings" ? "#FFFFFF" : c.headerSubtle,
                fontWeight: "600",
                fontSize: 12,
              }}
            >
              Properties ({listings.length})
            </Text>
          </Pressable>
          <Pressable
            onPress={() => setTab("leads")}
            style={[
              styles.tabPill,
              { backgroundColor: tab === "leads" ? c.gold : c.headerPillBg },
            ]}
          >
            <Ionicons name="mail-outline" size={13} color={tab === "leads" ? "#FFFFFF" : c.headerSubtle} />
            <Text
              style={{
                color: tab === "leads" ? "#FFFFFF" : c.headerSubtle,
                fontWeight: "600",
                fontSize: 12,
              }}
            >
              Leads ({leads.length})
            </Text>
          </Pressable>
        </View>
      </ScreenHeader>

      <ScrollView
        onScroll={tabBarScroll.onScroll}
        scrollEventThrottle={tabBarScroll.scrollEventThrottle}
        contentContainerStyle={{ padding: 16, gap: 14, paddingBottom: 108 }}
      >
        {/* Live Local Seeker Demand Card */}
        <View
          style={[
            styles.card,
            { backgroundColor: c.aubergine, borderColor: c.aubergine, shadowColor: c.aubergineDark },
          ]}
        >
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
            <Ionicons name="people-outline" size={15} color={c.gold} />
            <Text style={{ color: c.headerSubtle, fontSize: 11, fontWeight: "700", letterSpacing: 0.8 }}>
              LIVE SEEKER DEMAND ({city.toUpperCase()})
            </Text>
          </View>
          <Text style={{ color: "#FFFFFF", fontSize: 15, fontWeight: "700" }}>
            {demand?.activeSeekers
              ? `${demand.activeSeekers} active ${demand.activeSeekers === 1 ? "seeker" : "seekers"} looking in ${city}`
              : `Open demand in ${city}`}
          </Text>
          <Text style={{ color: c.headerSubtle, fontSize: 12 }}>
            {demand?.avgBudgetMax
              ? `Average seeker budget: ₹${demand.avgBudgetMax.toLocaleString("en-IN")}/mo`
              : "Publish a room with rules & photos to match incoming seekers."}
          </Text>
        </View>

        {tab === "listings" ? (
          listings.length === 0 ? (
            <View
              style={[
                styles.card,
                { backgroundColor: c.card, borderColor: c.borderSoft, shadowColor: c.aubergine },
              ]}
            >
              <Text style={[styles.cardTitle, { color: c.text }]}>No properties posted yet</Text>
              <Text style={{ color: c.textMuted, fontSize: 13, lineHeight: 19 }}>
                Tap Add Room above to publish your PG, single room, or apartment with rules and
                transparent pricing.
              </Text>
            </View>
          ) : (
            listings.map((item) => (
              <View
                key={item.id}
                style={[
                  styles.card,
                  { backgroundColor: c.card, borderColor: c.borderSoft, shadowColor: c.aubergine },
                ]}
              >
                <View style={styles.cardTop}>
                  <View
                    style={[
                      styles.badge,
                      { backgroundColor: item.status === "vacant" ? c.emeraldBg : c.amberBg },
                    ]}
                  >
                    <Text
                      style={{
                        fontSize: 11,
                        fontWeight: "700",
                        textTransform: "capitalize",
                        color: item.status === "vacant" ? c.emeraldText : c.amberText,
                      }}
                    >
                      {item.status}
                    </Text>
                  </View>
                  <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
                    <Ionicons name="eye-outline" size={13} color={c.textSubtle} />
                    <Text style={{ color: c.textMuted, fontSize: 12, fontWeight: "500" }}>
                      {item.viewsCount} views
                    </Text>
                  </View>
                </View>

                <View style={styles.titleRow}>
                  <Text style={[styles.cardTitle, { color: c.text }]} numberOfLines={1}>
                    {item.title}
                  </Text>
                  <View style={[styles.pricePill, { backgroundColor: c.gold }]}>
                    <Text style={styles.priceText}>₹{item.rent.toLocaleString("en-IN")}/mo</Text>
                  </View>
                </View>

                <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 4 }}>
                  <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
                    <Ionicons name="location-outline" size={12} color={c.emerald} />
                    <Text style={{ color: c.textMuted, fontSize: 12 }}>
                      {item.area}, {item.city}
                    </Text>
                  </View>
                  <Text style={{ color: c.aubergine, fontSize: 11, fontWeight: "700" }}>
                    {item.availableBeds ?? 1}/{item.totalBeds ?? 1} beds left
                  </Text>
                </View>

                {/* Contact Privacy — Explicit 3-Segment Selector (never blindly cycles) */}
                <View style={{ marginTop: 8, gap: 5 }}>
                  <Text
                    style={{
                      fontFamily: FONT_FAMILY.semiBold,
                      fontSize: 11,
                      letterSpacing: 0.4,
                      textTransform: "uppercase",
                      color: c.textMuted,
                    }}
                  >
                    Phone &amp; WhatsApp Visibility
                  </Text>
                  <View
                    style={{
                      flexDirection: "row",
                      padding: 3,
                      borderRadius: 12,
                      gap: 3,
                      backgroundColor: c.secondaryBg,
                    }}
                  >
                    {(
                      [
                        { key: "public" as const, label: "Public" },
                        { key: "on_request" as const, label: "On Request" },
                        { key: "on_approval" as const, label: "On Approval" },
                      ]
                    ).map((opt) => {
                      const active = (item.contactPrivacy ?? "public") === opt.key;
                      return (
                        <Pressable
                          key={opt.key}
                          onPress={() => void handleSetPrivacy(item, opt.key)}
                          style={[
                            {
                              flex: 1,
                              paddingVertical: 8,
                              borderRadius: 9,
                              alignItems: "center",
                              justifyContent: "center",
                            },
                            active && {
                              backgroundColor: c.card,
                              shadowColor: c.aubergine,
                              shadowOffset: { width: 0, height: 1 },
                              shadowOpacity: 0.08,
                              shadowRadius: 4,
                              elevation: 2,
                            },
                          ]}
                        >
                          <Text
                            style={{
                              fontFamily: active ? FONT_FAMILY.bold : FONT_FAMILY.medium,
                              fontSize: 11.5,
                              color: active ? c.aubergine : c.textMuted,
                            }}
                            numberOfLines={1}
                          >
                            {opt.label}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>
                </View>

                {/* Row 1: Availability & Bed Inventory */}
                <View style={{ flexDirection: "row", gap: 8, marginTop: 8 }}>
                  <SpringPressable
                    haptic
                    onPress={() => void handleToggle(item)}
                    style={[
                      styles.toggleBtn,
                      { flex: 1, marginTop: 0, height: 42, borderColor: c.border, backgroundColor: c.bg },
                    ]}
                  >
                    <Text style={{ fontFamily: FONT_FAMILY.semiBold, color: c.aubergine, fontSize: 12 }}>
                      {item.status === "vacant" ? "Mark Occupied" : "Mark Vacant"}
                    </Text>
                  </SpringPressable>
                  {(item.availableBeds ?? 1) > 0 ? (
                    <SpringPressable
                      haptic
                      onPress={() => void handleDecrementBed(item)}
                      style={[
                        styles.toggleBtn,
                        { flex: 1, marginTop: 0, height: 42, borderColor: c.gold, backgroundColor: c.amberBg },
                      ]}
                    >
                      <Text style={{ fontFamily: FONT_FAMILY.semiBold, color: c.goldDark, fontSize: 12 }}>
                        -1 Bed (Move-In)
                      </Text>
                    </SpringPressable>
                  ) : null}
                </View>

                {/* Row 2: Edit, Weekly Confirm, Delete */}
                <View style={{ flexDirection: "row", gap: 8, marginTop: 2 }}>
                  <SpringPressable
                    haptic
                    onPress={() => openEditModal(item)}
                    style={[
                      styles.toggleBtn,
                      {
                        flex: 1,
                        marginTop: 0,
                        height: 42,
                        flexDirection: "row",
                        gap: 5,
                        borderColor: c.aubergine,
                        backgroundColor: c.card,
                      },
                    ]}
                  >
                    <Ionicons name="create-outline" size={14} color={c.aubergine} />
                    <Text style={{ fontFamily: FONT_FAMILY.semiBold, color: c.aubergine, fontSize: 12 }}>
                      Edit Details
                    </Text>
                  </SpringPressable>
                  <SpringPressable
                    haptic
                    onPress={() => {
                      void (async () => {
                        try {
                          await confirmAvailabilityApi(item.id);
                          Alert.alert("Confirmed", "Room availability confirmed for this week.");
                          void queryClient.invalidateQueries({ queryKey: ["mobile-owner-listings"] });
                        } catch (err) {
                          Alert.alert(
                            "Error",
                            err instanceof Error ? err.message : "Could not confirm availability",
                          );
                        }
                      })();
                    }}
                    style={[
                      styles.toggleBtn,
                      {
                        flex: 1,
                        marginTop: 0,
                        height: 42,
                        flexDirection: "row",
                        gap: 5,
                        borderColor: c.emerald,
                        backgroundColor: c.emeraldBg,
                      },
                    ]}
                  >
                    <Ionicons name="checkmark-circle-outline" size={14} color={c.emeraldText} />
                    <Text style={{ fontFamily: FONT_FAMILY.semiBold, color: c.emeraldText, fontSize: 12 }} numberOfLines={1}>
                      Still Vacant
                    </Text>
                  </SpringPressable>
                  <SpringPressable
                    haptic
                    onPress={() => handleDeleteListing(item)}
                    accessibilityLabel={`Delete ${item.title}`}
                    style={[
                      styles.toggleBtn,
                      {
                        marginTop: 0,
                        width: 42,
                        height: 42,
                        paddingHorizontal: 0,
                        borderColor: c.border,
                        backgroundColor: c.dangerBg,
                      },
                    ]}
                  >
                    <Ionicons name="trash-outline" size={16} color={c.danger} />
                  </SpringPressable>
                </View>
              </View>
            ))
          )
        ) : leads.length === 0 ? (
          <View
            style={[
              styles.card,
              {
                backgroundColor: c.card,
                borderColor: c.borderSoft,
                shadowColor: c.aubergine,
                alignItems: "center",
                paddingVertical: 26,
              },
            ]}
          >
            <EmptyLeads3D size={124} />
            <Text style={[styles.cardTitle, { color: c.text, textAlign: "center" }]}>
              No visit requests yet
            </Text>
            <Text style={{ color: c.textMuted, fontSize: 13, lineHeight: 19, textAlign: "center" }}>
              Tenant visit inquiries will appear here as soon as seekers request a tour.
            </Text>
          </View>
        ) : (
          leads.map((l) => (
            <View
              key={l.id}
              style={[
                styles.card,
                { backgroundColor: c.card, borderColor: c.borderSoft, shadowColor: c.aubergine },
              ]}
            >
              <View style={styles.cardTop}>
                <Text style={[styles.cardTitle, { color: c.text }]}>{l.seekerName}</Text>
                <View
                  style={[
                    styles.badge,
                    {
                      backgroundColor:
                        l.status === "visit_scheduled"
                          ? c.emeraldBg
                          : l.status === "closed"
                            ? c.secondaryBg
                            : c.amberBg,
                    },
                  ]}
                >
                  <Text
                    style={{
                      fontSize: 10,
                      fontWeight: "700",
                      color:
                        l.status === "visit_scheduled"
                          ? c.emeraldText
                          : l.status === "closed"
                            ? c.textMuted
                            : c.amberText,
                    }}
                  >
                    {l.status === "visit_scheduled"
                      ? "CONFIRMED"
                      : l.status === "closed"
                        ? "CLOSED"
                        : "NEW"}
                  </Text>
                </View>
              </View>
              <Text style={{ color: c.emeraldText, fontSize: 12, fontWeight: "600" }}>
                {l.seekerPhone} · {l.visitTime ?? "Flexible"}
              </Text>
              <Text style={{ color: c.textMuted, fontSize: 12, marginTop: 2 }}>
                {l.propertyTitle}
              </Text>
              <Text style={{ color: c.text, fontSize: 13, marginTop: 4 }}>{l.message}</Text>
              <Pressable
                onPress={() => setChatLead(l)}
                style={[
                  styles.toggleBtn,
                  {
                    flexDirection: "row",
                    gap: 6,
                    borderColor: c.borderSoft,
                    backgroundColor: c.secondaryBg,
                  },
                ]}
              >
                <Ionicons name="chatbubble-outline" size={14} color={c.aubergine} />
                <Text style={{ color: c.aubergine, fontSize: 12, fontWeight: "700" }}>
                  {l.status === "closed" ? "View Closed Ticket Chat" : "Ticket Chat with Seeker"}
                </Text>
              </Pressable>
              {l.status === "visit_scheduled" && l.visitVerifiedAt ? (
                <View style={[styles.badge, { alignSelf: "flex-start", backgroundColor: c.emeraldBg, marginTop: 6 }]}>
                  <Text style={{ color: c.emeraldText, fontSize: 11, fontWeight: "700" }}>
                    DOORSTEP VISIT VERIFIED
                  </Text>
                </View>
              ) : null}
              {l.status === "visit_scheduled" && !l.visitVerifiedAt ? (
                <Pressable
                  onPress={() => void handleVerifyVisitCode(l.id)}
                  style={[
                    styles.toggleBtn,
                    {
                      marginTop: 8,
                      borderColor: c.aubergine,
                      backgroundColor: c.aubergine,
                    },
                  ]}
                >
                  <Text style={{ color: "#FFFFFF", fontSize: 12, fontWeight: "700" }}>
                    Confirm Seeker Visited ({l.seekerName})
                  </Text>
                </Pressable>
              ) : null}
              {!["closed", "booked", "rejected", "cancelled", "expired"].includes(l.status) ? (
                <View style={{ flexDirection: "row", gap: 8, marginTop: 8 }}>
                  {l.status !== "approved" ? (
                    <Pressable
                      onPress={() => void handleLeadStatus(l.id, "approved")}
                      style={[
                        styles.toggleBtn,
                        { flex: 1, marginTop: 0, borderColor: c.emerald, backgroundColor: c.emeraldBg },
                      ]}
                    >
                      <Text style={{ color: c.emeraldText, fontSize: 12, fontWeight: "700" }}>
                        Approve &amp; Unlock Pay
                      </Text>
                    </Pressable>
                  ) : null}
                  <Pressable
                    onPress={() => void handleLeadStatus(l.id, "rejected")}
                    style={[
                      styles.toggleBtn,
                      { flex: 1, marginTop: 0, borderColor: c.border, backgroundColor: c.bg },
                    ]}
                  >
                    <Text style={{ color: c.textMuted, fontSize: 12, fontWeight: "700" }}>
                      Reject / Close
                    </Text>
                  </Pressable>
                </View>
              ) : null}
            </View>
          ))
        )}
      </ScrollView>

      {/* 3-Step Property Wizard */}
      <Modal
        visible={wizardOpen}
        animationType="slide"
        transparent
        onRequestClose={() => setWizardOpen(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={[styles.sheet, { backgroundColor: c.card, borderColor: c.borderSoft }]}>
            <View style={styles.sheetHeader}>
              <Text style={[styles.sheetTitle, { color: c.text }]}>
                List Room — Step {step} of 3
              </Text>
              <Pressable onPress={() => setWizardOpen(false)}>
                <Ionicons name="close" size={20} color={c.textMuted} />
              </Pressable>
            </View>

            <ScrollView style={{ maxHeight: 500 }} showsVerticalScrollIndicator={false}>
              {step === 1 ? (
                <View style={{ gap: 10 }}>
                  <Text style={[styles.fieldLabel, { color: c.textMuted }]}>Room Type</Text>
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={{ gap: 6 }}
                  >
                    {(
                      ["pg", "single_room", "one_rk", "one_bhk", "two_bhk_shared", "hostel"] as const
                    ).map((t) => (
                      <Pressable
                        key={t}
                        onPress={() => setType(t)}
                        style={[
                          styles.typePill,
                          { backgroundColor: type === t ? c.aubergine : c.secondaryBg },
                        ]}
                      >
                        <Text
                          style={{
                            color: type === t ? "#FFFFFF" : c.text,
                            fontSize: 12,
                            fontWeight: "600",
                          }}
                        >
                          {t.replace("_", " ").toUpperCase()}
                        </Text>
                      </Pressable>
                    ))}
                  </ScrollView>

                  <Text style={[styles.fieldLabel, { color: c.textMuted }]}>
                    Tenant &amp; Sharing
                  </Text>
                  <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
                    {(
                      [
                        ["any", "Co-living"],
                        ["boys", "Boys"],
                        ["girls", "Girls"],
                      ] as const
                    ).map(([g, label]) => (
                      <Pressable
                        key={g}
                        onPress={() => setGenderPref(g)}
                        style={[
                          styles.typePill,
                          { backgroundColor: genderPref === g ? c.gold : c.secondaryBg },
                        ]}
                      >
                        <Text
                          style={{
                            color: genderPref === g ? "#FFFFFF" : c.text,
                            fontSize: 12,
                            fontWeight: "600",
                          }}
                        >
                          {label}
                        </Text>
                      </Pressable>
                    ))}
                    {(["single", "double", "triple", "private"] as const).map((s) => (
                      <Pressable
                        key={s}
                        onPress={() => setSharing(s)}
                        style={[
                          styles.typePill,
                          { backgroundColor: sharing === s ? c.aubergine : c.secondaryBg },
                        ]}
                      >
                        <Text
                          style={{
                            color: sharing === s ? "#FFFFFF" : c.text,
                            fontSize: 12,
                            fontWeight: "600",
                            textTransform: "capitalize",
                          }}
                        >
                          {s}
                        </Text>
                      </Pressable>
                    ))}
                  </View>

                  <Text style={[styles.fieldLabel, { color: c.textMuted }]}>Furnishing</Text>
                  <View style={{ flexDirection: "row", gap: 6 }}>
                    {(
                      [
                        ["fully_furnished", "Fully Furnished"],
                        ["semi_furnished", "Semi-Furnished"],
                        ["unfurnished", "Unfurnished"],
                      ] as const
                    ).map(([f, label]) => (
                      <Pressable
                        key={f}
                        onPress={() => setFurnishing(f)}
                        style={[
                          styles.typePill,
                          { flex: 1, alignItems: "center", backgroundColor: furnishing === f ? c.aubergine : c.secondaryBg },
                        ]}
                      >
                        <Text
                          style={{
                            color: furnishing === f ? "#FFFFFF" : c.text,
                            fontSize: 11,
                            fontWeight: "600",
                          }}
                        >
                          {label}
                        </Text>
                      </Pressable>
                    ))}
                  </View>

                  <TextInput
                    value={title}
                    onChangeText={setTitle}
                    placeholder="Listing title (e.g. GreenNest PG near IIT Madras)"
                    placeholderTextColor={c.textSubtle}
                    style={[styles.input, { borderColor: c.border, color: c.text }]}
                  />

                  <View>
                    <View style={{ flexDirection: "row", justifyContent: "space-between", marginBottom: 4 }}>
                      <Text style={[styles.fieldLabel, { color: c.textMuted }]}>
                        Detailed Description (min 30 chars)
                      </Text>
                      <Text
                        style={{
                          fontSize: 11,
                          fontWeight: "600",
                          color: description.trim().length >= 30 ? c.emeraldText : c.textSubtle,
                        }}
                      >
                        {description.trim().length}/30
                      </Text>
                    </View>
                    <TextInput
                      value={description}
                      onChangeText={setDescription}
                      placeholder="Describe room size, ventilation, water/power backup, food timings, and key rules..."
                      placeholderTextColor={c.textSubtle}
                      multiline
                      style={[
                        styles.input,
                        { borderColor: c.border, color: c.text, height: 92, textAlignVertical: "top" },
                      ]}
                    />
                  </View>

                  <Pressable
                    onPress={() => setStep(2)}
                    style={[styles.primaryBtn, { backgroundColor: c.aubergine }]}
                  >
                    <Text style={{ color: "#FFFFFF", fontWeight: "700" }}>
                      Next: Rent &amp; Location
                    </Text>
                  </Pressable>
                </View>
              ) : null}

              {step === 2 ? (
                <View style={{ gap: 10 }}>
                  <View style={{ flexDirection: "row", gap: 8 }}>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.fieldLabel, { color: c.textMuted }]}>
                        Monthly Rent (₹)
                      </Text>
                      <TextInput
                        value={rent}
                        onChangeText={setRent}
                        placeholder="9500"
                        keyboardType="numeric"
                        placeholderTextColor={c.textSubtle}
                        style={[styles.input, { borderColor: c.border, color: c.text }]}
                      />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.fieldLabel, { color: c.textMuted }]}>
                        Security Deposit (₹)
                      </Text>
                      <TextInput
                        value={deposit}
                        onChangeText={setDeposit}
                        placeholder="10000"
                        keyboardType="numeric"
                        placeholderTextColor={c.textSubtle}
                        style={[styles.input, { borderColor: c.border, color: c.text }]}
                      />
                    </View>
                  </View>
                  <View>
                    <Text style={[styles.fieldLabel, { color: c.textMuted }]}>
                      Available Beds
                    </Text>
                    <View style={{ flexDirection: "row", gap: 8, marginTop: 4 }}>
                      {["1", "2", "3", "4", "6"].map((b) => (
                        <Pressable
                          key={b}
                          onPress={() => setTotalBeds(b)}
                          style={{
                            flex: 1,
                            paddingVertical: 8,
                            borderRadius: 10,
                            alignItems: "center",
                            backgroundColor: totalBeds === b ? c.aubergine : c.secondaryBg,
                          }}
                        >
                          <Text
                            style={{
                              color: totalBeds === b ? "#FFFFFF" : c.text,
                              fontSize: 12,
                              fontWeight: "700",
                            }}
                          >
                            {b}
                          </Text>
                        </Pressable>
                      ))}
                    </View>
                  </View>

                  <View style={{ flexDirection: "row", gap: 8 }}>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.fieldLabel, { color: c.textMuted }]}>City</Text>
                      <TextInput
                        value={city}
                        onChangeText={setCity}
                        placeholder="City"
                        placeholderTextColor={c.textSubtle}
                        style={[styles.input, { borderColor: c.border, color: c.text }]}
                      />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.fieldLabel, { color: c.textMuted }]}>Area</Text>
                      <TextInput
                        value={area}
                        onChangeText={setArea}
                        placeholder="Area"
                        placeholderTextColor={c.textSubtle}
                        style={[styles.input, { borderColor: c.border, color: c.text }]}
                      />
                    </View>
                  </View>

                  <Text style={[styles.fieldLabel, { color: c.textMuted }]}>
                    Full Street Address
                  </Text>
                  <TextInput
                    value={address}
                    onChangeText={setAddress}
                    placeholder="Door No, Street, Landmark, Pincode"
                    placeholderTextColor={c.textSubtle}
                    style={[styles.input, { borderColor: c.border, color: c.text }]}
                  />

                  <View style={{ flexDirection: "row", gap: 8, marginTop: 4 }}>
                    <Pressable
                      onPress={() => setStep(1)}
                      style={[styles.secondaryBtn, { borderColor: c.border }]}
                    >
                      <Text style={{ color: c.text, fontWeight: "600" }}>Back</Text>
                    </Pressable>
                    <Pressable
                      onPress={() => setStep(3)}
                      style={[styles.primaryBtn, { backgroundColor: c.aubergine, flex: 1 }]}
                    >
                      <Text style={{ color: "#FFFFFF", fontWeight: "700" }}>
                        Next: Amenities &amp; Rules
                      </Text>
                    </Pressable>
                  </View>
                </View>
              ) : null}

              {step === 3 ? (
                <View style={{ gap: 10 }}>
                  {(
                    [
                      ["Food Included", foodIncluded, setFoodIncluded],
                      ["AC", ac, setAc],
                      ["WiFi", wifi, setWifi],
                      ["Attached Bath", attachedBathroom, setAttachedBathroom],
                      ["Parking", parking, setParking],
                    ] as const
                  ).map(([label, val, setter]) => (
                    <View key={label} style={styles.switchRow}>
                      <Text style={{ color: c.text, fontSize: 14, fontWeight: "500" }}>
                        {label}
                      </Text>
                      <Switch
                        value={val}
                        onValueChange={setter}
                        trackColor={{ false: c.border, true: c.aubergine }}
                        thumbColor="#FFFFFF"
                      />
                    </View>
                  ))}

                  <Text style={[styles.fieldLabel, { color: c.textMuted, marginTop: 4 }]}>
                    Phone &amp; WhatsApp Privacy
                  </Text>
                  <View style={{ flexDirection: "row", gap: 6 }}>
                    {(
                      [
                        ["public", "Public"],
                        ["on_request", "On Request"],
                        ["on_approval", "On Approval"],
                      ] as const
                    ).map(([key, label]) => (
                      <Pressable
                        key={key}
                        onPress={() => setContactPrivacy(key)}
                        style={[
                          styles.typePill,
                          {
                            flex: 1,
                            alignItems: "center",
                            backgroundColor: contactPrivacy === key ? c.aubergine : c.secondaryBg,
                          },
                        ]}
                      >
                        <Text
                          style={{
                            color: contactPrivacy === key ? "#FFFFFF" : c.text,
                            fontSize: 11,
                            fontWeight: "600",
                          }}
                        >
                          {label}
                        </Text>
                      </Pressable>
                    ))}
                  </View>

                  <Text style={[styles.fieldLabel, { color: c.textMuted, marginTop: 4 }]}>
                    House Rules &amp; Regulations
                  </Text>
                  <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
                    {DEFAULT_RULES.map((rule) => {
                      const active = selectedRules.includes(rule);
                      return (
                        <Pressable
                          key={rule}
                          onPress={() => toggleRule(rule)}
                          style={[
                            styles.typePill,
                            {
                              backgroundColor: active ? c.aubergine : c.secondaryBg,
                            },
                          ]}
                        >
                          <Text
                            style={{
                              color: active ? "#FFFFFF" : c.text,
                              fontSize: 11,
                              fontWeight: "600",
                            }}
                          >
                            {rule}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>

                  <View style={{ flexDirection: "row", gap: 6 }}>
                    <TextInput
                      value={customRule}
                      onChangeText={setCustomRule}
                      placeholder="Add custom rule (e.g. Gate closes 11 PM)"
                      placeholderTextColor={c.textSubtle}
                      style={[styles.input, { flex: 1, borderColor: c.border, color: c.text }]}
                    />
                    <Pressable
                      onPress={addCustomRule}
                      style={[styles.secondaryBtn, { borderColor: c.border, paddingHorizontal: 14 }]}
                    >
                      <Text style={{ color: c.aubergine, fontWeight: "700", fontSize: 12 }}>Add</Text>
                    </Pressable>
                  </View>

                  <Pressable
                    onPress={() => void pickPhoto()}
                    style={[styles.uploadBox, { borderColor: c.border }]}
                  >
                    <Ionicons name="cloud-upload-outline" size={16} color={c.aubergine} />
                    <Text style={{ color: c.textMuted, fontSize: 13, fontWeight: "500" }}>
                      {imageUri ? "Photo selected" : "Pick Room Photo from Gallery"}
                    </Text>
                  </Pressable>

                  <Pressable
                    onPress={() => {
                      setWizardOpen(false);
                      router.push("/privacy");
                    }}
                    style={styles.policyNote}
                  >
                    <Ionicons name="shield-checkmark-outline" size={14} color={c.emeraldText} />
                    <Text style={{ color: c.textMuted, fontSize: 11, flex: 1 }}>
                      Publishing confirms compliance with StayFinder&apos;s{" "}
                      <Text style={{ color: c.aubergine, fontWeight: "700" }}>
                        Privacy Policy &amp; Housing Rules
                      </Text>
                      .
                    </Text>
                  </Pressable>

                  <View style={{ flexDirection: "row", gap: 8, marginTop: 4 }}>
                    <Pressable
                      onPress={() => setStep(2)}
                      style={[styles.secondaryBtn, { borderColor: c.border }]}
                    >
                      <Text style={{ color: c.text, fontWeight: "600" }}>Back</Text>
                    </Pressable>
                    <Pressable
                      onPress={() => void handlePublish()}
                      disabled={saving}
                      style={[styles.primaryBtn, { backgroundColor: c.gold, flex: 1 }]}
                    >
                      <Text style={{ color: "#FFFFFF", fontWeight: "700" }}>
                        {saving ? "Publishing..." : "Publish Listing"}
                      </Text>
                    </Pressable>
                  </View>
                </View>
              ) : null}
            </ScrollView>
          </View>
        </View>
      </Modal>

      <Modal
        visible={Boolean(editingItem)}
        animationType="slide"
        transparent
        onRequestClose={() => setEditingItem(null)}
      >
        <View style={styles.modalBackdrop}>
          <View style={[styles.sheet, { backgroundColor: c.card, borderColor: c.borderSoft }]}>
            <View style={styles.sheetHeader}>
              <Text style={[styles.sheetTitle, { color: c.text }]}>Edit Property Details</Text>
              <Pressable onPress={() => setEditingItem(null)}>
                <Ionicons name="close" size={20} color={c.textMuted} />
              </Pressable>
            </View>
            <ScrollView style={{ maxHeight: 460 }} contentContainerStyle={{ gap: 10 }}>
              <Text style={[styles.fieldLabel, { color: c.textMuted }]}>Listing Title</Text>
              <TextInput
                value={editTitle}
                onChangeText={setEditTitle}
                placeholder="Room / PG title"
                placeholderTextColor={c.textSubtle}
                style={[styles.input, { borderColor: c.border, color: c.text }]}
              />
              <View style={{ flexDirection: "row", gap: 8 }}>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.fieldLabel, { color: c.textMuted }]}>Rent (₹/mo)</Text>
                  <TextInput
                    value={editRent}
                    onChangeText={setEditRent}
                    keyboardType="numeric"
                    style={[styles.input, { borderColor: c.border, color: c.text }]}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.fieldLabel, { color: c.textMuted }]}>Deposit (₹)</Text>
                  <TextInput
                    value={editDeposit}
                    onChangeText={setEditDeposit}
                    keyboardType="numeric"
                    style={[styles.input, { borderColor: c.border, color: c.text }]}
                  />
                </View>
                <View style={{ width: 76 }}>
                  <Text style={[styles.fieldLabel, { color: c.textMuted }]}>Beds</Text>
                  <TextInput
                    value={editTotalBeds}
                    onChangeText={setEditTotalBeds}
                    keyboardType="numeric"
                    style={[styles.input, { borderColor: c.border, color: c.text }]}
                  />
                </View>
              </View>
              <Text style={[styles.fieldLabel, { color: c.textMuted }]}>Description</Text>
              <TextInput
                value={editDescription}
                onChangeText={setEditDescription}
                multiline
                placeholder="Room details, ventilation, rules..."
                placeholderTextColor={c.textSubtle}
                style={[styles.input, { borderColor: c.border, color: c.text, height: 88, textAlignVertical: "top" }]}
              />
              <Pressable
                onPress={() => void handleSaveEdit()}
                disabled={savingEdit}
                style={[styles.primaryBtn, { backgroundColor: c.gold, marginTop: 4 }]}
              >
                <Text style={{ color: "#FFFFFF", fontWeight: "700" }}>
                  {savingEdit ? "Saving..." : "Save Changes"}
                </Text>
              </Pressable>
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Thumb-Zone Floating Add Room Button */}
      <SpringPressable
        haptic
        onPress={() => setWizardOpen(true)}
        style={{
          position: "absolute",
          right: 20,
          bottom: 92,
          height: 50,
          paddingHorizontal: 18,
          borderRadius: 999,
          backgroundColor: c.aubergine,
          flexDirection: "row",
          alignItems: "center",
          gap: 7,
          shadowColor: c.aubergineDark,
          shadowOffset: { width: 0, height: 8 },
          shadowOpacity: 0.22,
          shadowRadius: 16,
          elevation: 8,
        }}
      >
        <Ionicons name="add" size={18} color={c.gold} />
        <Text style={{ color: "#FFFFFF", fontWeight: "700", fontSize: 14 }}>
          Add Room
        </Text>
      </SpringPressable>

      <TicketChatModal
        visible={Boolean(chatLead)}
        lead={chatLead}
        viewerRole="owner"
        onClose={() => setChatLead(null)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  addBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: 12,
  },
  tabsRow: {
    flexDirection: "row",
    gap: 8,
  },
  tabPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 999,
  },
  card: {
    padding: 16,
    borderRadius: 22,
    borderWidth: 1,
    gap: 8,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.08,
    shadowRadius: 18,
    elevation: 3,
  },
  cardTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  badge: { paddingHorizontal: 10, paddingVertical: 3, borderRadius: 999 },
  titleRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 8,
  },
  cardTitle: { flex: 1, fontSize: 15, fontWeight: "700" },
  pricePill: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 7 },
  priceText: { color: "#FFFFFF", fontSize: 11, fontWeight: "700" },
  toggleBtn: {
    marginTop: 4,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: "center",
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: "rgba(46, 30, 60, 0.45)",
    justifyContent: "flex-end",
  },
  sheet: {
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderWidth: 1,
    padding: 20,
    gap: 14,
  },
  sheetHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  sheetTitle: { fontSize: 18, fontWeight: "700" },
  fieldLabel: { fontSize: 12, fontWeight: "600" },
  typePill: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 999 },
  input: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
  },
  switchRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 3,
  },
  uploadBox: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderStyle: "dashed",
  },
  policyNote: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingVertical: 4,
  },
  primaryBtn: {
    height: 46,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  secondaryBtn: {
    height: 46,
    paddingHorizontal: 20,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
});
