import React, { useState } from "react";
import {
  Alert,
  Dimensions,
  Linking,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { Image } from "expo-image";
import Animated, {
  Extrapolation,
  interpolate,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useSharedValue,
} from "react-native-reanimated";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Ionicons from "@expo/vector-icons/Ionicons";
import { FlipCard3D, ParallaxHero, SpringPressable } from "@/components/motion";
import { appAlert } from "@/components/ui/app-alert";
import { StayFinderLoader3D } from "@/components/stayfinder-loader-3d";
import {
  ThermalReceiptPrinter,
  type BookingReceiptData,
} from "@/components/thermal-receipt-printer";
import { TicketChatModal } from "@/components/ticket-chat-modal";
import {
  createBookingApi,
  fetchLeadsApi,
  fetchListingByIdApi,
  fetchListingsApi,
  fetchReviewsApi,
  submitLeadApi,
  submitReportApi,
  submitReviewApi,
} from "@/services/api";
import { useAppStore } from "@/stores/app-store";
import { FONT_FAMILY, TYPOGRAPHY, useAppColors } from "@/theme/tokens";

const { width: SCREEN_WIDTH } = Dimensions.get("window");

export default function ListingDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const c = useAppColors();
  const insets = useSafeAreaInsets();
  const savedIds = useAppStore((s) => s.savedIds);
  const compareIds = useAppStore((s) => s.compareIds);
  const toggleSaved = useAppStore((s) => s.toggleSaved);
  const toggleCompare = useAppStore((s) => s.toggleCompare);
  const user = useAppStore((s) => s.user);
  const lastInquiryPhone = useAppStore((s) => s.lastInquiryPhone);
  const setLastInquiryPhone = useAppStore((s) => s.setLastInquiryPhone);
  const queryClient = useQueryClient();

  const [visitOpen, setVisitOpen] = useState(false);
  const heroScrollY = useSharedValue(0);
  const scrollProgress = useSharedValue(0);
  const onHeroScroll = useAnimatedScrollHandler({
    onScroll: (e) => {
      heroScrollY.value = e.contentOffset.y;
      const max = Math.max(1, e.contentSize.height - e.layoutMeasurement.height);
      scrollProgress.value = Math.min(1, Math.max(0, e.contentOffset.y / max));
    },
  });
  const progressBarStyle = useAnimatedStyle(() => ({
    width: `${interpolate(scrollProgress.value, [0, 1], [0, 100], Extrapolation.CLAMP)}%`,
  }));
  const [visitStep, setVisitStep] = useState<1 | 2>(1);
  const [selectedDateIdx, setSelectedDateIdx] = useState(1);
  const [selectedSlot, setSelectedSlot] = useState("5:00 PM");
  const [splitCount, setSplitCount] = useState<1 | 2 | 3>(1);
  const [costFlipped, setCostFlipped] = useState(false);
  const [seekerName, setSeekerName] = useState(user?.name ?? "");
  const [seekerPhone, setSeekerPhone] = useState(user?.phone ?? "");
  const [message, setMessage] = useState("Hi, is this room still vacant?");
  const [rulesAccepted, setRulesAccepted] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const calendarDays = React.useMemo(() => {
    const dayNames = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
    const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    const now = new Date();
    return Array.from({ length: 14 }, (_, i) => {
      const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i);
      return {
        idx: i,
        weekday: i === 0 ? "Today" : dayNames[d.getDay()]!,
        dayNum: d.getDate(),
        month: monthNames[d.getMonth()]!,
        label: i === 0 ? `Today (${d.getDate()} ${monthNames[d.getMonth()]})` : `${dayNames[d.getDay()]}, ${d.getDate()} ${monthNames[d.getMonth()]}`,
      };
    });
  }, []);
  const visitTime = `${calendarDays[selectedDateIdx]?.label ?? "Tomorrow"}, ${selectedSlot}`;

  const [reviewOpen, setReviewOpen] = useState(false);
  const [rating, setRating] = useState(5);
  const [reviewText, setReviewText] = useState("");
  const [submittingReview, setSubmittingReview] = useState(false);

  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState("Fake photos or listing");
  const [reportDetails, setReportDetails] = useState("");
  const [submittingReport, setSubmittingReport] = useState(false);

  const [bookOpen, setBookOpen] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<"UPI" | "Card" | "NetBanking">("UPI");
  const [includeDeposit, setIncludeDeposit] = useState(true);
  const [paying, setPaying] = useState(false);
  const [receipt, setReceipt] = useState<BookingReceiptData | null>(null);
  const [chatOpen, setChatOpen] = useState(false);
  const [activePhotoIdx, setActivePhotoIdx] = useState(0);

  const { data: listing, isLoading } = useQuery({
    queryKey: ["mobile-listing", id],
    queryFn: () => fetchListingByIdApi(id ?? ""),
    enabled: Boolean(id),
  });

  const effectiveSeekerPhone = user?.phone?.trim() || lastInquiryPhone || undefined;

  const { data: myLeads = [] } = useQuery({
    queryKey: ["mobile-my-leads", user?.id, effectiveSeekerPhone],
    queryFn: () => fetchLeadsApi(effectiveSeekerPhone),
    enabled: Boolean(user?.id || effectiveSeekerPhone),
    refetchInterval: 8000,
  });

  const { data: reviews = [] } = useQuery({
    queryKey: ["mobile-reviews", id],
    queryFn: () => fetchReviewsApi(id ?? ""),
    enabled: Boolean(id),
  });

  const { data: cityPool } = useQuery({
    queryKey: ["mobile-instant-compare", listing?.city],
    queryFn: () => fetchListingsApi({ city: listing?.city }),
    enabled: Boolean(listing?.city),
  });

  const instantComparisons = (cityPool?.items ?? [])
    .filter((item) => item.id !== listing?.id)
    .sort((a, b) =>
      Math.abs(a.rent - (listing?.rent ?? 0)) - Math.abs(b.rent - (listing?.rent ?? 0)),
    )
    .slice(0, 3);

  if (isLoading || !listing) {
    return (
      <View style={[styles.center, { backgroundColor: "#FFFFFF", gap: 10 }]}>
        <StayFinderLoader3D size={190} />
        <Text style={{ ...TYPOGRAPHY.bodyMedium, fontFamily: FONT_FAMILY.semiBold, color: c.textMuted }}>
          Loading room details
        </Text>
      </View>
    );
  }

  const isSaved = savedIds.includes(listing.id);
  const isCompared = compareIds.includes(listing.id);
  const contactUnlocked = Boolean(listing.contactUnlocked);
  const activeLead = myLeads.find(
    (l) =>
      l.propertyId === listing.id &&
      !["closed", "booked", "rejected", "cancelled", "expired"].includes(l.status),
  );
  const latestLead = activeLead ?? myLeads.find((l) => l.propertyId === listing.id) ?? null;
  const paymentUnlocked = activeLead?.status === "approved";

  async function handleSubmitReview() {
    if (!listing || reviewText.trim().length < 10) {
      appAlert("Review Too Short", "Please write at least 10 characters.");
      return;
    }
    setSubmittingReview(true);
    try {
      await submitReviewApi({
        propertyId: listing.id,
        rating,
        comment: reviewText.trim(),
      });
      setReviewText("");
      setReviewOpen(false);
      await queryClient.invalidateQueries({ queryKey: ["mobile-reviews", listing.id] });
      appAlert("Thank You", "Your verified review has been published.");
    } catch (err) {
      appAlert("Verified Visit Required", err instanceof Error ? err.message : "Could not post review");
    } finally {
      setSubmittingReview(false);
    }
  }

  async function handleSubmitReport() {
    if (!listing) return;
    setSubmittingReport(true);
    try {
      const res = await submitReportApi({
        propertyId: listing.id,
        reason: reportReason,
        details: reportDetails.trim() || undefined,
      });
      setReportDetails("");
      setReportOpen(false);
      appAlert(
        "Report Received",
        res.autoHidden
          ? "This listing has been temporarily hidden for moderator review."
          : "Thank you. Our safety team will review this listing.",
      );
    } catch (err) {
      appAlert("Error", err instanceof Error ? err.message : "Could not submit report");
    } finally {
      setSubmittingReport(false);
    }
  }

  async function handleBookAndPay() {
    if (!listing) return;
    if (seekerName.trim().length < 2 || !/^(\+91|0)?[6-9]\d{9}$/.test(seekerPhone.trim())) {
      appAlert("Invalid Details", "Enter your name and a valid 10-digit Indian mobile number.");
      return;
    }
    setPaying(true);
    try {
      const created = await createBookingApi({
        propertyId: listing.id,
        seekerName: seekerName.trim(),
        seekerPhone: seekerPhone.trim(),
        paymentMethod,
        includeDeposit,
      });
      setBookOpen(false);
      setReceipt(created);
      await queryClient.invalidateQueries({ queryKey: ["mobile-listing", listing.id] });
      await queryClient.invalidateQueries({ queryKey: ["mobile-listings"] });
      await queryClient.invalidateQueries({ queryKey: ["mobile-my-leads"] });
      await queryClient.invalidateQueries({ queryKey: ["mobile-my-visits"] });
      await queryClient.invalidateQueries({ queryKey: ["mobile-lead-messages"] });
    } catch (err) {
      appAlert("Payment Failed", err instanceof Error ? err.message : "Unable to complete booking");
    } finally {
      setPaying(false);
    }
  }

  const depositRatio = listing.rent > 0 ? listing.deposit / listing.rent : 0;
  const isOwnListing = Boolean(user?.id && listing.ownerId === user.id);
  const isPublisherAccount = user?.role === "owner";
  const depositFairness =
    depositRatio <= 1.5
      ? { label: "Fair Deposit", bg: c.emeraldBg, text: c.emeraldText }
      : depositRatio <= 2.5
        ? { label: "Standard Deposit", bg: c.amberBg, text: c.amberText }
        : { label: "High Deposit", bg: c.dangerBg, text: c.danger };

  const estFood = listing.foodIncluded ? 0 : 3500;
  const estWifi = listing.wifi ? 0 : 600;
  const monthlyPerPerson = Math.round(listing.rent / splitCount) + estFood + Math.round(estWifi / splitCount);
  const moveInPerPerson = Math.round((listing.rent + listing.deposit) / splitCount);

  async function handleSendVisit() {
    if (!listing) return;
    if (seekerName.trim().length < 2 || !/^(\+91|0)?[6-9]\d{9}$/.test(seekerPhone.trim())) {
      appAlert(
        "Invalid Details",
        "Please enter your name and a valid 10-digit Indian mobile number.",
      );
      return;
    }
    if (!rulesAccepted) {
      appAlert(
        "House Rules",
        "Please review and accept the property's house rules before requesting a visit.",
      );
      return;
    }
    setSubmitting(true);
    try {
      const occLabel = user?.occupation ? ` (${user.occupation.replace("_", " ")})` : "";
      await submitLeadApi({
        propertyId: listing.id,
        propertyTitle: listing.title,
        seekerName: `${seekerName.trim()}${occLabel}`,
        phone: seekerPhone.trim(),
        visitTime,
        message: `${message.trim()} [Rules accepted]`,
      });
      setLastInquiryPhone(seekerPhone.trim());
      setVisitOpen(false);
      setVisitStep(1);
      setRulesAccepted(false);
      await queryClient.invalidateQueries({ queryKey: ["mobile-my-leads"] });
      await queryClient.invalidateQueries({ queryKey: ["mobile-listing", listing.id] });
      await queryClient.invalidateQueries({ queryKey: ["mobile-my-visits"] });
      await queryClient.invalidateQueries({ queryKey: ["mobile-owner-leads"] });
      appAlert("Visit Requested", `Your pre-qualified request was sent to ${listing.ownerName}.`);
    } catch (err) {
      appAlert("Request Failed", err instanceof Error ? err.message : "Could not send visit request");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <View style={[styles.screen, { backgroundColor: c.bg }]}>
      <View
        pointerEvents="none"
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          right: 0,
          height: 3,
          backgroundColor: "transparent",
          zIndex: 30,
        }}
      >
        <Animated.View
          style={[{ height: "100%", backgroundColor: c.gold }, progressBarStyle]}
        />
      </View>
      <Animated.ScrollView
        onScroll={onHeroScroll}
        scrollEventThrottle={16}
        contentContainerStyle={{ paddingBottom: 120 }}
      >
        <View style={{ position: "relative", overflow: "hidden", height: 276 }}>
          <ParallaxHero scrollY={heroScrollY} height={276} style={{ width: SCREEN_WIDTH, height: 276 }}>
            <ScrollView
              horizontal
              pagingEnabled
              showsHorizontalScrollIndicator={false}
              onMomentumScrollEnd={(e) => {
                const idx = Math.round(e.nativeEvent.contentOffset.x / SCREEN_WIDTH);
                setActivePhotoIdx(idx);
              }}
            >
              {listing.images.map((uri, idx) => (
                <Image
                  key={idx}
                  source={{ uri }}
                  style={{ width: SCREEN_WIDTH, height: 276 }}
                  contentFit="cover"
                  transition={180}
                />
              ))}
            </ScrollView>
          </ParallaxHero>

          <View style={styles.heroTopActions}>
            <SpringPressable
              haptic
              onPress={() => toggleSaved(listing.id)}
              accessibilityLabel={isSaved ? "Remove from saved" : "Save listing"}
              style={styles.heroIconBtn}
            >
              <Ionicons
                name={isSaved ? "bookmark" : "bookmark-outline"}
                size={18}
                color={isSaved ? c.aubergine : c.text}
              />
            </SpringPressable>
            <SpringPressable
              haptic
              onPress={() => {
                const res = toggleCompare(listing.id);
                if (!res.ok && res.reason) appAlert("Compare", res.reason);
              }}
              accessibilityLabel={isCompared ? "Remove from compare" : "Compare listing"}
              style={styles.heroIconBtn}
            >
              <Ionicons
                name={isCompared ? "git-compare" : "git-compare-outline"}
                size={18}
                color={isCompared ? c.goldDark : c.text}
              />
            </SpringPressable>
          </View>

          {listing.images.length > 1 ? (
            <View style={styles.photoCounterPill}>
              <Text style={styles.photoCounterText}>
                {activePhotoIdx + 1} / {listing.images.length}
              </Text>
            </View>
          ) : null}
        </View>

        <View style={styles.content}>
          <View style={styles.badgeRow}>
            <View
              style={[
                styles.badge,
                { backgroundColor: listing.status === "vacant" ? c.emeraldBg : c.amberBg },
              ]}
            >
              <Text
                style={{
                  ...TYPOGRAPHY.badge,
                  color: listing.status === "vacant" ? c.emeraldText : c.amberText,
                }}
              >
                {listing.status === "vacant" ? "Vacant" : "Occupied"}
              </Text>
            </View>
            {listing.verified ? (
              <View style={[styles.badge, { backgroundColor: c.aubergine }]}>
                <Ionicons name="shield-checkmark" size={12} color={c.gold} />
                <Text style={{ ...TYPOGRAPHY.badge, color: "#FFFFFF" }}>
                  Verified Owner
                </Text>
              </View>
            ) : null}
          </View>

          <Text style={[styles.title, { color: c.text }]}>{listing.title}</Text>
          <View style={styles.locRow}>
            <Ionicons name="location" size={14} color={c.emerald} />
            <Text style={[styles.address, { color: c.textMuted }]}>{listing.address}</Text>
          </View>

          {/* Quick-Spec Strip */}
          <View
            style={{
              flexDirection: "row",
              backgroundColor: c.card,
              borderRadius: 16,
              borderWidth: 1,
              borderColor: c.borderSoft,
              paddingVertical: 12,
            }}
          >
            <View style={{ flex: 1, alignItems: "center", gap: 3 }}>
              <Ionicons name="bed-outline" size={16} color={c.aubergine} />
              <Text style={{ ...TYPOGRAPHY.badge, color: c.textMuted }}>Sharing</Text>
              <Text style={{ ...TYPOGRAPHY.caption, fontFamily: FONT_FAMILY.semiBold, color: c.text, textTransform: "capitalize" }}>
                {listing.sharing}
              </Text>
            </View>
            <View style={{ width: 1, backgroundColor: c.borderSoft }} />
            <View style={{ flex: 1, alignItems: "center", gap: 3 }}>
              <Ionicons name="people-outline" size={16} color={c.aubergine} />
              <Text style={{ ...TYPOGRAPHY.badge, color: c.textMuted }}>For</Text>
              <Text style={{ ...TYPOGRAPHY.caption, fontFamily: FONT_FAMILY.semiBold, color: c.text, textTransform: "capitalize" }}>
                {listing.genderPref === "any" ? "Co-living" : listing.genderPref}
              </Text>
            </View>
            <View style={{ width: 1, backgroundColor: c.borderSoft }} />
            <View style={{ flex: 1, alignItems: "center", gap: 3 }}>
              <Ionicons name="cube-outline" size={16} color={c.aubergine} />
              <Text style={{ ...TYPOGRAPHY.badge, color: c.textMuted }}>Setup</Text>
              <Text style={{ ...TYPOGRAPHY.caption, fontFamily: FONT_FAMILY.semiBold, color: c.text, textTransform: "capitalize" }} numberOfLines={1}>
                {listing.furnishing.replace("_furnished", "")}
              </Text>
            </View>
          </View>

          {/* Price & Owner Card */}
          <View
            style={[
              styles.card,
              { backgroundColor: c.card, borderColor: c.borderSoft, shadowColor: c.aubergine },
            ]}
          >
            <View style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", rowGap: 6, columnGap: 8 }}>
              <Text style={[styles.rent, { color: c.text, flexShrink: 1 }]} numberOfLines={1} adjustsFontSizeToFit>
                ₹{listing.rent.toLocaleString("en-IN")}
                <Text style={{ fontFamily: FONT_FAMILY.regular, fontSize: 13, color: c.textMuted }}> / month</Text>
              </Text>
              <View style={[styles.pricePill, { backgroundColor: c.gold, flexShrink: 0 }]}>
                <Text style={{ fontFamily: FONT_FAMILY.bold, color: "#FFFFFF", fontSize: 11, fontVariant: ["tabular-nums"] }}>
                  Deposit ₹{listing.deposit.toLocaleString("en-IN")}
                </Text>
              </View>
            </View>
            <Text style={{ fontFamily: FONT_FAMILY.regular, color: c.textMuted, fontSize: 12, marginTop: 4 }}>
              Available {listing.availableFrom}
            </Text>

            <View style={[styles.ownerBox, { backgroundColor: c.secondaryBg }]}>
              <View style={{ flex: 1, paddingRight: 10 }}>
                <Text style={{ fontFamily: FONT_FAMILY.bold, color: c.text, fontSize: 14 }} numberOfLines={1}>
                  {listing.ownerName}
                </Text>
                <Text style={{ fontFamily: FONT_FAMILY.regular, color: c.textMuted, fontSize: 12, marginTop: 2, lineHeight: 16 }} numberOfLines={2}>
                  {listing.ownerType.replace("_", " ")} —{" "}
                  {isOwnListing
                    ? `${listing.ownerPhone} (Your listing)`
                    : isPublisherAccount
                      ? "Number hidden in Publisher view"
                      : contactUnlocked
                        ? listing.ownerPhone
                        : listing.contactPrivacy === "on_request"
                          ? "Unlocks after Request Visit"
                          : "Unlocks after owner approves"}
                </Text>
              </View>
              {listing.ownerVerified ? (
                <View style={{ flexDirection: "row", alignItems: "center", gap: 4, flexShrink: 0 }}>
                  <Ionicons name="checkmark-circle" size={14} color={c.emeraldText} />
                  <Text style={{ fontFamily: FONT_FAMILY.bold, color: c.emeraldText, fontSize: 12 }}>KYC</Text>
                </View>
              ) : null}
            </View>
            {!isOwnListing && !isPublisherAccount ? (
              <View style={{ flexDirection: "row", gap: 8, marginTop: 10 }}>
                {latestLead ? (
                  <SpringPressable
                    haptic
                    onPress={() => setChatOpen(true)}
                    style={[
                      styles.contactPillBtn,
                      {
                        borderColor: c.aubergine,
                        backgroundColor: c.aubergine,
                      },
                    ]}
                  >
                    <Ionicons name="chatbubbles-outline" size={15} color="#FFFFFF" />
                    <Text
                      style={{
                        ...TYPOGRAPHY.caption,
                        fontFamily: FONT_FAMILY.semiBold,
                        color: "#FFFFFF",
                      }}
                    >
                      {latestLead.status === "closed" ? "View Chat" : "Ticket Chat"}
                    </Text>
                  </SpringPressable>
                ) : null}
                <SpringPressable
                  haptic
                  onPress={() => {
                    if (!contactUnlocked) {
                      appAlert(
                        "Number Protected",
                        listing.contactPrivacy === "on_request"
                          ? "Owner locked direct contact until you send a Request Visit."
                          : "Owner locked direct contact until your application is approved.",
                        [
                          { text: "Cancel", style: "cancel" },
                          { text: "Request Visit", onPress: () => setVisitOpen(true) },
                        ],
                      );
                      return;
                    }
                    void Linking.openURL(`tel:${listing.ownerPhone}`);
                  }}
                  style={[
                    styles.contactPillBtn,
                    {
                      borderColor: c.border,
                      backgroundColor: contactUnlocked ? c.card : c.secondaryBg,
                    },
                  ]}
                >
                  {contactUnlocked ? (
                    <Ionicons name="call" size={15} color={c.aubergine} />
                  ) : (
                    <Ionicons name="lock-closed" size={13} color={c.textMuted} />
                  )}
                  <Text
                    style={{
                      ...TYPOGRAPHY.caption,
                      fontFamily: FONT_FAMILY.semiBold,
                      color: contactUnlocked ? c.aubergine : c.textMuted,
                    }}
                  >
                    {contactUnlocked ? "Call Owner" : "Call Locked"}
                  </Text>
                </SpringPressable>
                {!latestLead ? (
                  <SpringPressable
                    haptic
                    onPress={() => {
                      if (!contactUnlocked) {
                        appAlert(
                          "WhatsApp Protected",
                          listing.contactPrivacy === "on_request"
                            ? "Direct WhatsApp unlocks once you send a Request Visit."
                            : "Direct WhatsApp unlocks once your application is approved.",
                          [
                            { text: "Cancel", style: "cancel" },
                            { text: "Request Visit", onPress: () => setVisitOpen(true) },
                          ],
                        );
                        return;
                      }
                      void Linking.openURL(
                        `https://wa.me/${listing.ownerPhone.replace(/\+/g, "")}?text=${encodeURIComponent(
                          `Hi, I saw "${listing.title}" on StayFinder.`,
                        )}`,
                      );
                    }}
                    style={[
                      styles.contactPillBtn,
                      {
                        borderColor: contactUnlocked ? c.emerald : c.border,
                        backgroundColor: contactUnlocked ? c.emeraldBg : c.secondaryBg,
                      },
                    ]}
                  >
                    {contactUnlocked ? (
                      <Ionicons name="logo-whatsapp" size={15} color={c.emeraldText} />
                    ) : (
                      <Ionicons name="lock-closed" size={13} color={c.textMuted} />
                    )}
                    <Text
                      style={{
                        ...TYPOGRAPHY.caption,
                        fontFamily: FONT_FAMILY.semiBold,
                        color: contactUnlocked ? c.emeraldText : c.textMuted,
                      }}
                    >
                      {contactUnlocked ? "WhatsApp" : "WhatsApp Locked"}
                    </Text>
                  </SpringPressable>
                ) : null}
              </View>
            ) : null}
          </View>

          <FlipCard3D
            flipped={costFlipped}
            front={
              <View
                style={[
                  styles.card,
                  { backgroundColor: c.card, borderColor: c.borderSoft, shadowColor: c.aubergine },
                ]}
              >
                <View
                  style={{
                    flexDirection: "row",
                    flexWrap: "wrap",
                    alignItems: "center",
                    justifyContent: "space-between",
                    rowGap: 6,
                    columnGap: 8,
                    marginBottom: 12,
                  }}
                >
                  <Text
                    style={[styles.sectionTitle, { color: c.text, marginBottom: 0, flexShrink: 1 }]}
                  >
                    True Cost &amp; Deposit X-Ray
                  </Text>
                  <SpringPressable
                    haptic
                    onPress={() => setCostFlipped(true)}
                    style={[
                      styles.badge,
                      {
                        backgroundColor: depositFairness.bg,
                        alignSelf: "flex-start",
                        flexShrink: 0,
                        flexDirection: "row",
                        alignItems: "center",
                        gap: 4,
                      },
                    ]}
                  >
                    <Text
                      style={{
                        color: depositFairness.text,
                        fontFamily: FONT_FAMILY.bold,
                        fontSize: 11,
                        fontVariant: ["tabular-nums"],
                      }}
                    >
                      {depositFairness.label} · {depositRatio.toFixed(1)}x
                    </Text>
                    <Ionicons name="sync-outline" size={12} color={depositFairness.text} />
                  </SpringPressable>
                </View>

            <View
              style={{
                flexDirection: "row",
                padding: 4,
                borderRadius: 12,
                gap: 4,
                backgroundColor: c.secondaryBg,
                marginBottom: 14,
              }}
            >
              {([1, 2, 3] as const).map((n) => {
                const active = splitCount === n;
                return (
                  <Pressable
                    key={n}
                    onPress={() => setSplitCount(n)}
                    style={[
                      {
                        flex: 1,
                        paddingVertical: 8,
                        paddingHorizontal: 4,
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
                      numberOfLines={1}
                      adjustsFontSizeToFit
                      style={{
                        fontFamily: active ? FONT_FAMILY.semiBold : FONT_FAMILY.medium,
                        fontSize: 12,
                        color: active ? c.aubergine : c.textMuted,
                      }}
                    >
                      {n === 1 ? "Solo" : `${n} Share`}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <View style={{ gap: 8 }}>
              <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 10 }}>
                <Text style={{ flex: 1, fontFamily: FONT_FAMILY.regular, color: c.textMuted, fontSize: 12.5 }}>
                  Base Rent Share
                </Text>
                <Text style={{ flexShrink: 0, fontFamily: FONT_FAMILY.semiBold, color: c.text, fontSize: 12.5, fontVariant: ["tabular-nums"] }}>
                  ₹{Math.round(listing.rent / splitCount).toLocaleString("en-IN")}/mo
                </Text>
              </View>
              <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 10 }}>
                <Text style={{ flex: 1, fontFamily: FONT_FAMILY.regular, color: c.textMuted, fontSize: 12.5 }}>
                  Food
                </Text>
                <Text style={{ flexShrink: 0, fontFamily: FONT_FAMILY.semiBold, color: listing.foodIncluded ? c.emeraldText : c.text, fontSize: 12.5, fontVariant: ["tabular-nums"] }}>
                  {listing.foodIncluded ? "Included (₹0)" : "Est. ₹3,500/mo"}
                </Text>
              </View>
              <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 10 }}>
                <Text style={{ flex: 1, fontFamily: FONT_FAMILY.regular, color: c.textMuted, fontSize: 12.5 }}>
                  WiFi
                </Text>
                <Text style={{ flexShrink: 0, fontFamily: FONT_FAMILY.semiBold, color: listing.wifi ? c.emeraldText : c.text, fontSize: 12.5, fontVariant: ["tabular-nums"] }}>
                  {listing.wifi ? "Included (₹0)" : `Est. ₹${Math.round(600 / splitCount)}/mo`}
                </Text>
              </View>
              <View style={{ height: 1, backgroundColor: c.borderSoft, marginVertical: 4 }} />
              <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 10 }}>
                <Text style={{ flex: 1, fontFamily: FONT_FAMILY.bold, color: c.text, fontSize: 13 }}>
                  Est. True Monthly Cost
                </Text>
                <Text style={{ color: c.aubergine, fontSize: 14, fontWeight: "700" }}>
                  ₹{monthlyPerPerson.toLocaleString("en-IN")}/mo
                </Text>
              </View>
              <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 10 }}>
                <Text style={{ flex: 1, fontFamily: FONT_FAMILY.regular, color: c.textMuted, fontSize: 12 }}>
                  Move-In Cash (Rent + Deposit)
                </Text>
                <Text style={{ flexShrink: 0, fontFamily: FONT_FAMILY.bold, color: c.goldDark, fontSize: 13, fontVariant: ["tabular-nums"] }}>
                  ₹{moveInPerPerson.toLocaleString("en-IN")}
                </Text>
              </View>
            </View>
          </View>
            }
            back={
              <View
                style={[
                  styles.card,
                  {
                    backgroundColor: c.aubergine,
                    borderColor: c.aubergineLight,
                    shadowColor: c.aubergineDark,
                    gap: 10,
                  },
                ]}
              >
                <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
                  <Text style={[styles.sectionTitle, { color: "#FFFFFF", marginBottom: 0, flexShrink: 1 }]}>
                    Deposit Protection Guide
                  </Text>
                  <SpringPressable
                    haptic
                    onPress={() => setCostFlipped(false)}
                    style={[
                      styles.badge,
                      {
                        backgroundColor: "rgba(255,255,255,0.14)",
                        flexDirection: "row",
                        alignItems: "center",
                        gap: 4,
                      },
                    ]}
                  >
                    <Ionicons name="sync-outline" size={12} color={c.gold} />
                    <Text style={{ color: "#FFFFFF", fontFamily: FONT_FAMILY.semiBold, fontSize: 11 }}>
                      Flip Back
                    </Text>
                  </SpringPressable>
                </View>
                <Text style={{ fontFamily: FONT_FAMILY.regular, color: c.headerSubtle, fontSize: 12.5, lineHeight: 19 }}>
                  Standard deposits in {listing.city} are 1–2× monthly rent. This listing is{" "}
                  <Text style={{ fontFamily: FONT_FAMILY.bold, color: c.gold }}>
                    {depositRatio.toFixed(1)}× rent
                  </Text>{" "}
                  (₹{listing.deposit.toLocaleString("en-IN")}).
                </Text>
                <View style={{ gap: 6, marginTop: 2 }}>
                  <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                    <Ionicons name="shield-checkmark-outline" size={15} color="#10B981" />
                    <Text style={{ flex: 1, fontFamily: FONT_FAMILY.medium, color: "#EDEBF0", fontSize: 12 }}>
                      Always pay only after visiting &amp; owner approval
                    </Text>
                  </View>
                  <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                    <Ionicons name="receipt-outline" size={15} color={c.gold} />
                    <Text style={{ flex: 1, fontFamily: FONT_FAMILY.medium, color: "#EDEBF0", fontSize: 12 }}>
                      Digital thermal receipt saved automatically in your profile
                    </Text>
                  </View>
                </View>
              </View>
            }
          />

          <View
            style={[
              styles.card,
              { backgroundColor: c.card, borderColor: c.borderSoft, shadowColor: c.aubergine },
            ]}
          >
            <Text style={[styles.sectionTitle, { color: c.text }]}>About this property</Text>
            <Text style={{ color: c.textMuted, fontSize: 13, lineHeight: 20 }}>
              {listing.description}
            </Text>
          </View>

          <View
            style={[
              styles.card,
              { backgroundColor: c.card, borderColor: c.borderSoft, shadowColor: c.aubergine },
            ]}
          >
            <Text style={[styles.sectionTitle, { color: c.text }]}>Amenities &amp; Rules</Text>
            <View style={styles.amenitiesWrap}>
              {[
                { label: "WiFi", ok: listing.wifi },
                { label: "AC", ok: listing.ac },
                { label: "Food", ok: listing.foodIncluded },
                { label: "Attached Bath", ok: listing.attachedBathroom },
                { label: "Parking", ok: listing.parking },
              ].map((a) => (
                <View
                  key={a.label}
                  style={[
                    styles.amenityChip,
                    { backgroundColor: a.ok ? c.emeraldBg : c.secondaryBg },
                  ]}
                >
                  <Text
                    style={{
                      fontSize: 12,
                      fontWeight: "600",
                      color: a.ok ? c.emeraldText : c.textSubtle,
                      textDecorationLine: a.ok ? "none" : "line-through",
                    }}
                  >
                    {a.label}
                  </Text>
                </View>
              ))}
            </View>
            {listing.houseRules.map((rule) => (
              <Text key={rule} style={{ color: c.textMuted, fontSize: 12, marginTop: 6 }}>
                · {rule}
              </Text>
            ))}
            {typeof listing.totalBeds === "number" && listing.totalBeds > 1 ? (
              <View style={{ marginTop: 10, paddingTop: 10, borderTopWidth: 1, borderTopColor: c.borderSoft, flexDirection: "row", justifyContent: "space-between" }}>
                <Text style={{ color: c.textMuted, fontSize: 12, fontWeight: "600" }}>
                  Live Bed Inventory
                </Text>
                <Text style={{ color: c.emeraldText, fontSize: 12, fontWeight: "700" }}>
                  {listing.availableBeds ?? listing.totalBeds} of {listing.totalBeds} beds available
                </Text>
              </View>
            ) : null}
          </View>

          {/* Verified Reviews */}
          <View
            style={[
              styles.card,
              { backgroundColor: c.card, borderColor: c.borderSoft, shadowColor: c.aubergine },
            ]}
          >
            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
              <Text style={[styles.sectionTitle, { color: c.text, marginBottom: 0 }]}>
                Verified Reviews ({reviews.length})
              </Text>
              <Pressable onPress={() => setReviewOpen(true)}>
                <Text style={{ color: c.aubergine, fontSize: 12, fontWeight: "700" }}>
                  Write Review
                </Text>
              </Pressable>
            </View>
            {reviews.length === 0 ? (
              <Text style={{ color: c.textMuted, fontSize: 12, marginTop: 8 }}>
                Only seekers who complete a doorstep-verified visit can leave a review.
              </Text>
            ) : (
              reviews.map((rev) => (
                <View key={rev.id} style={{ marginTop: 10, paddingTop: 10, borderTopWidth: 1, borderTopColor: c.borderSoft, gap: 4 }}>
                  <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
                    <Text style={{ color: c.text, fontSize: 13, fontWeight: "700" }}>
                      {rev.authorName}
                    </Text>
                    <View style={{ flexDirection: "row", alignItems: "center", gap: 3 }}>
                      <Ionicons name="star" size={12} color={c.gold} />
                      <Text style={{ color: c.goldDark, fontSize: 12, fontWeight: "700" }}>
                        {rev.rating}/5
                      </Text>
                    </View>
                  </View>
                  <Text style={{ color: c.textMuted, fontSize: 12, lineHeight: 18 }}>
                    {rev.comment}
                  </Text>
                </View>
              ))
            )}
          </View>

          {/* Instant Compare with Nearby Rooms */}
          {instantComparisons.length > 0 ? (
            <View
              style={[
                styles.card,
                { backgroundColor: c.card, borderColor: c.borderSoft, shadowColor: c.aubergine },
              ]}
            >
              <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 10 }}>
                <Text style={[styles.sectionTitle, { color: c.text, marginBottom: 0 }]}>
                  Instant Compare ({listing.city})
                </Text>
                <SpringPressable
                  haptic
                  onPress={() => {
                    const topTwo = instantComparisons.slice(0, 2);
                    const nextIds = [listing.id, ...topTwo.map((x) => x.id)].slice(0, 3);
                    useAppStore.getState().clearCompare();
                    nextIds.forEach((cid) => useAppStore.getState().toggleCompare(cid));
                    router.push("/compare");
                  }}
                >
                  <Text style={{ ...TYPOGRAPHY.caption, fontFamily: FONT_FAMILY.semiBold, color: c.aubergine }}>
                    Full Table
                  </Text>
                </SpringPressable>
              </View>
              <View style={{ gap: 8 }}>
                {instantComparisons.map((other) => {
                  const rentDiff = other.rent - listing.rent;
                  const diffLabel =
                    rentDiff === 0
                      ? "Same rent"
                      : rentDiff < 0
                        ? `₹${Math.abs(rentDiff).toLocaleString("en-IN")} less`
                        : `₹${rentDiff.toLocaleString("en-IN")} more`;
                  const extras: string[] = [];
                  if (other.foodIncluded && !listing.foodIncluded) extras.push("+Food");
                  if (other.ac && !listing.ac) extras.push("+AC");
                  if (other.wifi && !listing.wifi) extras.push("+WiFi");
                  if (other.attachedBathroom && !listing.attachedBathroom) extras.push("+Bath");
                  const depDiff = other.deposit - listing.deposit;
                  const depNote =
                    depDiff < 0
                      ? "Lower deposit"
                      : depDiff > 0
                        ? "Higher deposit"
                        : "Same deposit";
                  return (
                    <SpringPressable
                      key={other.id}
                      haptic
                      onPress={() => router.push(`/listings/${other.id}`)}
                      style={{
                        flexDirection: "row",
                        alignItems: "center",
                        justifyContent: "space-between",
                        gap: 10,
                        padding: 12,
                        borderRadius: 14,
                        backgroundColor: c.bg,
                        borderWidth: 1,
                        borderColor: c.borderSoft,
                      }}
                    >
                      <View style={{ flex: 1 }}>
                        <Text style={{ ...TYPOGRAPHY.bodyMedium, fontFamily: FONT_FAMILY.semiBold, color: c.text }} numberOfLines={1}>
                          {other.title}
                        </Text>
                        <Text style={{ ...TYPOGRAPHY.badge, color: c.textMuted, marginTop: 2 }} numberOfLines={1}>
                          {other.area}
                          {`, ${depNote}`}
                          {extras.length > 0 ? `, ${extras.join(" ")}` : ""}
                        </Text>
                      </View>
                      <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                        <View style={{ alignItems: "flex-end" }}>
                          <Text style={{ ...TYPOGRAPHY.price, color: c.text }}>
                            ₹{other.rent.toLocaleString("en-IN")}
                          </Text>
                          <Text
                            style={{
                              ...TYPOGRAPHY.badge,
                              color: rentDiff < 0 ? c.emeraldText : rentDiff > 0 ? c.amberText : c.textMuted,
                              marginTop: 2,
                            }}
                          >
                            {diffLabel}
                          </Text>
                        </View>
                        <Ionicons name="chevron-forward" size={15} color={c.textSubtle} />
                      </View>
                    </SpringPressable>
                  );
                })}
              </View>
            </View>
          ) : null}

          {/* Report Listing — Quiet Hairline Link (Airbnb pattern) */}
          <Pressable
            onPress={() => setReportOpen(true)}
            style={{
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "center",
              gap: 6,
              paddingVertical: 14,
              marginTop: 4,
            }}
          >
            <Ionicons name="flag-outline" size={13} color={c.textMuted} />
            <Text
              style={{
                fontFamily: FONT_FAMILY.medium,
                color: c.textMuted,
                fontSize: 12,
                textDecorationLine: "underline",
              }}
            >
              Report this listing
            </Text>
          </Pressable>
        </View>
      </Animated.ScrollView>

      <View
        style={[
          styles.stickyBar,
          {
            backgroundColor: c.card,
            borderTopColor: c.borderSoft,
            paddingBottom: Math.max(insets.bottom, 14),
            shadowColor: c.aubergineDark,
          },
        ]}
      >
        {isOwnListing ? (
          <SpringPressable
            haptic
            onPress={() => router.push("/(tabs)/owner")}
            style={[styles.primaryCta, { backgroundColor: c.aubergine, flex: 1 }]}
          >
            <Text style={{ ...TYPOGRAPHY.bodyMedium, fontFamily: FONT_FAMILY.bold, color: "#FFFFFF" }}>
              Your Property — Manage in Owner Studio
            </Text>
          </SpringPressable>
        ) : isPublisherAccount ? (
          <SpringPressable
            haptic
            onPress={() =>
              appAlert(
                "Publisher Environment",
                "Room Publishers and Seekers use separate environments. Sign out and log in as a Seeker to request visits or book rooms.",
              )
            }
            style={[
              styles.primaryCta,
              {
                backgroundColor: c.secondaryBg,
                borderColor: c.border,
                borderWidth: 1,
                flex: 1,
              },
            ]}
          >
            <Text
              style={{ ...TYPOGRAPHY.caption, fontFamily: FONT_FAMILY.semiBold, color: c.aubergine }}
              numberOfLines={1}
            >
              Publisher View — Sign Out to Book as Seeker
            </Text>
          </SpringPressable>
        ) : (
          <>
            <View style={{ flex: 1, paddingRight: 12 }}>
              <Text style={[styles.footerRent, { color: c.text }]}>
                ₹{listing.rent.toLocaleString("en-IN")}
                <Text style={{ ...TYPOGRAPHY.caption, color: c.textMuted }}> / mo</Text>
              </Text>
              <Text
                style={{
                  ...TYPOGRAPHY.badge,
                  color: paymentUnlocked ? c.emeraldText : c.textMuted,
                  marginTop: 1,
                }}
                numberOfLines={1}
              >
                {paymentUnlocked
                  ? "Approved — 24h bed hold"
                  : latestLead
                    ? "Open ticket chat"
                    : "Visit required to pay"}
              </Text>
            </View>
            {paymentUnlocked ? (
              <SpringPressable
                haptic
                onPress={() => setBookOpen(true)}
                style={[styles.primaryCta, { backgroundColor: c.gold, minWidth: 158 }]}
              >
                <Ionicons name="card-outline" size={17} color="#FFFFFF" />
                <Text style={{ ...TYPOGRAPHY.bodyMedium, fontFamily: FONT_FAMILY.bold, color: "#FFFFFF" }}>
                  Book &amp; Pay
                </Text>
              </SpringPressable>
            ) : (
              <SpringPressable
                haptic
                onPress={() => (latestLead ? setChatOpen(true) : setVisitOpen(true))}
                style={[styles.primaryCta, { backgroundColor: c.aubergine, minWidth: 158 }]}
              >
                {latestLead ? (
                  <Ionicons name="chatbubbles" size={16} color="#FFFFFF" />
                ) : (
                  <Ionicons name="calendar-outline" size={16} color={c.gold} />
                )}
                <Text style={{ ...TYPOGRAPHY.bodyMedium, fontFamily: FONT_FAMILY.bold, color: "#FFFFFF" }}>
                  {latestLead ? "Ticket Chat" : "Request Visit"}
                </Text>
              </SpringPressable>
            )}
          </>
        )}
      </View>

      <Modal
        visible={visitOpen}
        animationType="slide"
        transparent
        onRequestClose={() => {
          setVisitOpen(false);
          setVisitStep(1);
        }}
      >
        <View style={styles.modalBackdrop}>
          <View style={[styles.modalCard, { backgroundColor: c.card, borderColor: c.borderSoft }]}>
            <View style={styles.modalHeader}>
              <View>
                <Text style={[styles.modalTitle, { color: c.text }]}>
                  {visitStep === 1 ? "Select Visit Date & Time" : "Your Contact Details"}
                </Text>
                <Text style={{ ...TYPOGRAPHY.badge, color: c.textMuted, marginTop: 2 }}>
                  Step {visitStep} of 2
                </Text>
              </View>
              <Pressable
                onPress={() => {
                  setVisitOpen(false);
                  setVisitStep(1);
                }}
                hitSlop={8}
              >
                <Ionicons name="close" size={22} color={c.textMuted} />
              </Pressable>
            </View>

            {/* Step Progress Bar */}
            <View style={{ flexDirection: "row", gap: 6 }}>
              <View style={{ flex: 1, height: 3, borderRadius: 2, backgroundColor: c.aubergine }} />
              <View
                style={{
                  flex: 1,
                  height: 3,
                  borderRadius: 2,
                  backgroundColor: visitStep === 2 ? c.aubergine : c.borderSoft,
                }}
              />
            </View>

            {visitStep === 1 ? (
              <>
                <Text style={{ ...TYPOGRAPHY.caption, fontFamily: FONT_FAMILY.semiBold, color: c.text }}>
                  Pick a date
                </Text>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={{ gap: 8, paddingVertical: 2 }}
                >
                  {calendarDays.map((day) => {
                    const active = selectedDateIdx === day.idx;
                    return (
                      <SpringPressable
                        key={day.idx}
                        haptic
                        onPress={() => setSelectedDateIdx(day.idx)}
                        style={{
                          width: 64,
                          paddingVertical: 10,
                          borderRadius: 14,
                          alignItems: "center",
                          gap: 2,
                          borderWidth: 1,
                          borderColor: active ? c.aubergine : c.borderSoft,
                          backgroundColor: active ? c.aubergine : c.bg,
                        }}
                      >
                        <Text
                          style={{
                            ...TYPOGRAPHY.badge,
                            color: active ? c.headerMuted : c.textMuted,
                            fontSize: 10,
                          }}
                        >
                          {day.weekday}
                        </Text>
                        <Text
                          style={{
                            ...TYPOGRAPHY.price,
                            fontSize: 18,
                            lineHeight: 22,
                            color: active ? "#FFFFFF" : c.text,
                          }}
                        >
                          {day.dayNum}
                        </Text>
                        <Text
                          style={{
                            ...TYPOGRAPHY.badge,
                            color: active ? c.gold : c.textSubtle,
                            fontSize: 10,
                          }}
                        >
                          {day.month}
                        </Text>
                      </SpringPressable>
                    );
                  })}
                </ScrollView>

                <Text style={{ ...TYPOGRAPHY.caption, fontFamily: FONT_FAMILY.semiBold, color: c.text, marginTop: 4 }}>
                  Pick a time slot
                </Text>
                <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
                  {["10:00 AM", "12:00 PM", "3:00 PM", "5:00 PM", "7:00 PM"].map((slot) => {
                    const active = selectedSlot === slot;
                    return (
                      <SpringPressable
                        key={slot}
                        haptic
                        onPress={() => setSelectedSlot(slot)}
                        style={{
                          paddingHorizontal: 14,
                          paddingVertical: 9,
                          borderRadius: 11,
                          borderWidth: 1,
                          borderColor: active ? c.aubergine : c.borderSoft,
                          backgroundColor: active ? c.aubergine : c.bg,
                        }}
                      >
                        <Text
                          style={{
                            ...TYPOGRAPHY.caption,
                            fontFamily: FONT_FAMILY.semiBold,
                            color: active ? "#FFFFFF" : c.text,
                          }}
                        >
                          {slot}
                        </Text>
                      </SpringPressable>
                    );
                  })}
                </View>

                <View
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    gap: 8,
                    backgroundColor: c.secondaryBg,
                    padding: 11,
                    borderRadius: 12,
                    marginTop: 2,
                  }}
                >
                  <Ionicons name="calendar-outline" size={16} color={c.aubergine} />
                  <Text style={{ ...TYPOGRAPHY.caption, fontFamily: FONT_FAMILY.medium, color: c.text, flex: 1 }}>
                    {visitTime}
                  </Text>
                </View>

                <SpringPressable
                  haptic
                  onPress={() => setVisitStep(2)}
                  style={[styles.submitBtn, { backgroundColor: c.aubergine }]}
                >
                  <Text style={{ ...TYPOGRAPHY.bodyMedium, fontFamily: FONT_FAMILY.bold, color: "#FFFFFF" }}>
                    Next: Name &amp; Phone
                  </Text>
                </SpringPressable>
              </>
            ) : (
              <>
                <View
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    justifyContent: "space-between",
                    backgroundColor: c.secondaryBg,
                    padding: 10,
                    borderRadius: 12,
                  }}
                >
                  <View style={{ flexDirection: "row", alignItems: "center", gap: 6, flex: 1 }}>
                    <Ionicons name="calendar-outline" size={14} color={c.aubergine} />
                    <Text style={{ ...TYPOGRAPHY.caption, fontFamily: FONT_FAMILY.semiBold, color: c.aubergine }} numberOfLines={1}>
                      {visitTime}
                    </Text>
                  </View>
                  <Pressable onPress={() => setVisitStep(1)} hitSlop={8}>
                    <Text style={{ ...TYPOGRAPHY.badge, fontFamily: FONT_FAMILY.semiBold, color: c.goldDark }}>
                      Change
                    </Text>
                  </Pressable>
                </View>

                <TextInput
                  value={seekerName}
                  onChangeText={setSeekerName}
                  placeholder="Your Name"
                  placeholderTextColor={c.textSubtle}
                  style={[styles.input, { borderColor: c.border, color: c.text }]}
                />
                <TextInput
                  value={seekerPhone}
                  onChangeText={setSeekerPhone}
                  placeholder="10-digit Mobile Number"
                  placeholderTextColor={c.textSubtle}
                  keyboardType="phone-pad"
                  maxLength={13}
                  style={[styles.input, { borderColor: c.border, color: c.text }]}
                />
                <TextInput
                  value={message}
                  onChangeText={setMessage}
                  placeholder="Message to owner (optional)"
                  placeholderTextColor={c.textSubtle}
                  multiline
                  style={[styles.input, { borderColor: c.border, color: c.text, height: 68 }]}
                />
                <Pressable
                  onPress={() => setRulesAccepted((v) => !v)}
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    gap: 10,
                    paddingVertical: 4,
                  }}
                >
                  <View
                    style={{
                      width: 20,
                      height: 20,
                      borderRadius: 6,
                      borderWidth: 1.5,
                      borderColor: rulesAccepted ? c.aubergine : c.border,
                      backgroundColor: rulesAccepted ? c.aubergine : "transparent",
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    {rulesAccepted ? <Ionicons name="checkmark" size={13} color="#FFFFFF" /> : null}
                  </View>
                  <Text style={{ ...TYPOGRAPHY.badge, color: c.textMuted, flex: 1 }}>
                    I accept the house rules ({listing.houseRules.slice(0, 2).join(", ") || "ID proof required"}).
                  </Text>
                </Pressable>

                <View style={{ flexDirection: "row", gap: 10, marginTop: 2 }}>
                  <SpringPressable
                    haptic
                    onPress={() => setVisitStep(1)}
                    style={[
                      styles.submitBtn,
                      {
                        paddingHorizontal: 18,
                        backgroundColor: c.secondaryBg,
                        marginTop: 0,
                      },
                    ]}
                  >
                    <Text style={{ ...TYPOGRAPHY.bodyMedium, fontFamily: FONT_FAMILY.semiBold, color: c.text }}>
                      Back
                    </Text>
                  </SpringPressable>
                  <SpringPressable
                    haptic
                    onPress={() => void handleSendVisit()}
                    disabled={submitting}
                    style={[styles.submitBtn, { backgroundColor: c.aubergine, flex: 1, marginTop: 0 }]}
                  >
                    <Text style={{ ...TYPOGRAPHY.bodyMedium, fontFamily: FONT_FAMILY.bold, color: "#FFFFFF" }}>
                      {submitting ? "Sending..." : "Send Visit Request"}
                    </Text>
                  </SpringPressable>
                </View>
              </>
            )}
          </View>
        </View>
      </Modal>

      {/* Verified Review Modal */}
      <Modal
        visible={reviewOpen}
        animationType="slide"
        transparent
        onRequestClose={() => setReviewOpen(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={[styles.modalCard, { backgroundColor: c.card, borderColor: c.borderSoft }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: c.text }]}>Write Verified Review</Text>
              <Pressable onPress={() => setReviewOpen(false)}>
                <Ionicons name="close" size={22} color={c.textMuted} />
              </Pressable>
            </View>
            <View style={{ flexDirection: "row", gap: 8 }}>
              {[1, 2, 3, 4, 5].map((n) => (
                <Pressable
                  key={n}
                  onPress={() => setRating(n)}
                  style={{
                    flex: 1,
                    paddingVertical: 10,
                    borderRadius: 10,
                    alignItems: "center",
                    backgroundColor: rating >= n ? c.amberBg : c.secondaryBg,
                  }}
                >
                  <Ionicons name={rating >= n ? "star" : "star-outline"} size={16} color={rating >= n ? c.gold : c.textSubtle} />
                </Pressable>
              ))}
            </View>
            <TextInput
              value={reviewText}
              onChangeText={setReviewText}
              placeholder="Share cleanliness, food, WiFi & owner fairness..."
              placeholderTextColor={c.textSubtle}
              multiline
              style={[styles.input, { borderColor: c.border, color: c.text, height: 84, textAlignVertical: "top" }]}
            />
            <Pressable
              onPress={() => void handleSubmitReview()}
              disabled={submittingReview}
              style={[styles.submitBtn, { backgroundColor: c.aubergine }]}
            >
              <Text style={{ color: "#FFFFFF", fontWeight: "700", fontSize: 14 }}>
                {submittingReview ? "Posting..." : "Post Verified Review"}
              </Text>
            </Pressable>
          </View>
        </View>
      </Modal>

      {/* Report Listing Modal */}
      <Modal
        visible={reportOpen}
        animationType="slide"
        transparent
        onRequestClose={() => setReportOpen(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={[styles.modalCard, { backgroundColor: c.card, borderColor: c.borderSoft }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: c.text }]}>Report Listing</Text>
              <Pressable onPress={() => setReportOpen(false)}>
                <Ionicons name="close" size={22} color={c.textMuted} />
              </Pressable>
            </View>
            {[
              "Fake photos or listing",
              "Wrong rent or hidden charges",
              "Brokerage demanded",
              "Room already occupied",
              "Safety or rule violation",
            ].map((reason) => (
              <Pressable
                key={reason}
                onPress={() => setReportReason(reason)}
                style={{
                  paddingHorizontal: 12,
                  paddingVertical: 10,
                  borderRadius: 10,
                  borderWidth: 1,
                  borderColor: reportReason === reason ? c.danger : c.borderSoft,
                  backgroundColor: reportReason === reason ? c.dangerBg : c.bg,
                }}
              >
                <Text style={{ color: reportReason === reason ? c.danger : c.text, fontSize: 13, fontWeight: "600" }}>
                  {reason}
                </Text>
              </Pressable>
            ))}
            <TextInput
              value={reportDetails}
              onChangeText={setReportDetails}
              placeholder="Additional details (optional)"
              placeholderTextColor={c.textSubtle}
              style={[styles.input, { borderColor: c.border, color: c.text }]}
            />
            <Pressable
              onPress={() => void handleSubmitReport()}
              disabled={submittingReport}
              style={[styles.submitBtn, { backgroundColor: c.danger }]}
            >
              <Text style={{ color: "#FFFFFF", fontWeight: "700", fontSize: 14 }}>
                {submittingReport ? "Submitting..." : "Submit Report"}
              </Text>
            </Pressable>
          </View>
        </View>
      </Modal>

      {/* Book & Pay Modal */}
      <Modal
        visible={bookOpen}
        animationType="slide"
        transparent
        onRequestClose={() => setBookOpen(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={[styles.modalCard, { backgroundColor: c.card, borderColor: c.borderSoft, paddingBottom: Math.max(insets.bottom + 16, 24) }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: c.text }]}>Book &amp; Pay</Text>
              <Pressable onPress={() => setBookOpen(false)}>
                <Ionicons name="close" size={22} color={c.textMuted} />
              </Pressable>
            </View>

            <TextInput
              value={seekerName}
              onChangeText={setSeekerName}
              placeholder="Tenant Full Name"
              placeholderTextColor={c.textSubtle}
              style={[styles.input, { borderColor: c.border, color: c.text }]}
            />
            <TextInput
              value={seekerPhone}
              onChangeText={setSeekerPhone}
              placeholder="10-digit Mobile Number"
              placeholderTextColor={c.textSubtle}
              keyboardType="phone-pad"
              style={[styles.input, { borderColor: c.border, color: c.text }]}
            />

            <Text style={{ color: c.textMuted, fontSize: 12, fontWeight: "600", marginTop: 4 }}>
              Mode of Payment
            </Text>
            <View style={{ flexDirection: "row", gap: 8 }}>
              {(["UPI", "Card", "NetBanking"] as const).map((m) => (
                <Pressable
                  key={m}
                  onPress={() => setPaymentMethod(m)}
                  style={{
                    flex: 1,
                    paddingVertical: 10,
                    borderRadius: 10,
                    alignItems: "center",
                    backgroundColor: paymentMethod === m ? c.aubergine : c.secondaryBg,
                  }}
                >
                  <Text
                    style={{
                      color: paymentMethod === m ? "#FFFFFF" : c.text,
                      fontSize: 12,
                      fontWeight: "700",
                    }}
                  >
                    {m}
                  </Text>
                </Pressable>
              ))}
            </View>

            <Pressable
              onPress={() => setIncludeDeposit((v) => !v)}
              style={{
                flexDirection: "row",
                justifyContent: "space-between",
                alignItems: "center",
                padding: 10,
                borderRadius: 10,
                backgroundColor: c.secondaryBg,
              }}
            >
              <Text style={{ color: c.text, fontSize: 12, fontWeight: "600" }}>
                Include Security Deposit (₹{listing.deposit.toLocaleString("en-IN")})
              </Text>
              <Text style={{ color: c.aubergine, fontSize: 12, fontWeight: "700" }}>
                {includeDeposit ? "Included" : "Rent Only"}
              </Text>
            </Pressable>

            <View style={{ backgroundColor: c.bg, padding: 12, borderRadius: 12, gap: 4 }}>
              <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
                <Text style={{ color: c.textMuted, fontSize: 12 }}>Rent</Text>
                <Text style={{ color: c.text, fontSize: 12, fontWeight: "600" }}>
                  ₹{listing.rent.toLocaleString("en-IN")}
                </Text>
              </View>
              <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
                <Text style={{ color: c.textMuted, fontSize: 12 }}>Deposit</Text>
                <Text style={{ color: c.text, fontSize: 12, fontWeight: "600" }}>
                  ₹{(includeDeposit ? listing.deposit : 0).toLocaleString("en-IN")}
                </Text>
              </View>
              <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
                <Text style={{ color: c.textMuted, fontSize: 12 }}>Platform Fee + 18% GST</Text>
                <Text style={{ color: c.text, fontSize: 12, fontWeight: "600" }}>₹199 + ₹36</Text>
              </View>
              <View style={{ height: 1, backgroundColor: c.borderSoft, marginVertical: 4 }} />
              <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
                <Text style={{ color: c.text, fontSize: 13, fontWeight: "700" }}>Total Payable</Text>
                <Text style={{ color: c.aubergine, fontSize: 15, fontWeight: "800" }}>
                  ₹
                  {(
                    listing.rent +
                    (includeDeposit ? listing.deposit : 0) +
                    199 +
                    36
                  ).toLocaleString("en-IN")}
                </Text>
              </View>
            </View>

            <Pressable
              onPress={() => void handleBookAndPay()}
              disabled={paying}
              style={[styles.submitBtn, { backgroundColor: c.gold }]}
            >
              <Text style={{ color: "#FFFFFF", fontWeight: "700", fontSize: 14 }}>
                {paying ? "Processing Payment..." : "Pay & Print Receipt"}
              </Text>
            </Pressable>
          </View>
        </View>
      </Modal>

      <ThermalReceiptPrinter
        visible={Boolean(receipt)}
        receipt={receipt}
        onClose={() => setReceipt(null)}
      />

      <TicketChatModal
        visible={chatOpen}
        lead={latestLead}
        viewerRole="seeker"
        onClose={() => setChatOpen(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  content: { padding: 16, gap: 14 },
  badgeRow: { flexDirection: "row", gap: 8 },
  badge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  heroTopActions: {
    position: "absolute",
    top: 14,
    right: 16,
    flexDirection: "row",
    gap: 8,
  },
  heroIconBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(255,255,255,0.94)",
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.14,
    shadowRadius: 6,
    elevation: 3,
  },
  photoCounterPill: {
    position: "absolute",
    bottom: 12,
    right: 16,
    backgroundColor: "rgba(17, 24, 39, 0.72)",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  photoCounterText: {
    color: "#FFFFFF",
    ...TYPOGRAPHY.badge,
    fontVariant: ["tabular-nums"],
  },
  title: { ...TYPOGRAPHY.display },
  locRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  address: { ...TYPOGRAPHY.bodyMedium, flex: 1 },
  contactPillBtn: {
    flex: 1,
    minWidth: 0,
    height: 44,
    paddingHorizontal: 10,
    borderRadius: 12,
    borderWidth: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
  card: {
    padding: 16,
    borderRadius: 22,
    borderWidth: 1,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.06,
    shadowRadius: 14,
    elevation: 2,
  },
  rent: { ...TYPOGRAPHY.priceLarge },
  footerRent: { ...TYPOGRAPHY.priceLarge, fontSize: 19, lineHeight: 24 },
  pricePill: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 9 },
  ownerBox: {
    marginTop: 12,
    padding: 12,
    borderRadius: 14,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 8,
  },
  sectionTitle: { ...TYPOGRAPHY.sectionTitle, marginBottom: 8 },
  amenitiesWrap: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 6 },
  amenityChip: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 10 },
  stickyBar: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingTop: 12,
    borderTopWidth: 1,
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.06,
    shadowRadius: 12,
    elevation: 8,
  },
  primaryCta: {
    height: 50,
    paddingHorizontal: 18,
    borderRadius: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 7,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: "rgba(36, 27, 47, 0.45)",
    justifyContent: "flex-end",
  },
  modalCard: {
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
    borderWidth: 1,
    padding: 20,
    gap: 12,
  },
  modalHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  modalTitle: { fontFamily: FONT_FAMILY.bold, fontSize: 18, letterSpacing: -0.3 },
  input: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontFamily: FONT_FAMILY.medium,
    fontSize: 14,
  },
  submitBtn: {
    height: 50,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 4,
  },
});
