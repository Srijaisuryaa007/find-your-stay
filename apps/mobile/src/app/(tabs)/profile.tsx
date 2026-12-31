import React, { useEffect, useState } from "react";
import {
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { router } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";
import type { UserRole } from "@stayfinder/validators";
import { ScreenHeader } from "@/components/screen-header";
import { appAlert } from "@/components/ui/app-alert";
import { CountUpText } from "@/components/ui/kinetic";
import { TicketChatModal } from "@/components/ticket-chat-modal";
import {
  deleteAccountApi,
  deleteSavedSearchApi,
  fetchKycApi,
  fetchLeadsApi,
  fetchListingsApi,
  fetchProfileApi,
  fetchSavedSearchesApi,
  passwordAuthApi,
  requestOtpApi,
  submitKycApi,
  updateProfileApi,
  verifyOtpApi,
  type MobileLead,
} from "@/services/api";
import { useAppStore } from "@/stores/app-store";
import { useTabBarScroll } from "@/stores/tab-bar-store";
import { useAppColors } from "@/theme/tokens";

export default function ProfileScreen() {
  const c = useAppColors();
  const queryClient = useQueryClient();
  const tabBarScroll = useTabBarScroll();
  const user = useAppStore((s) => s.user);
  const setUser = useAppStore((s) => s.setUser);
  const setAuthToken = useAppStore((s) => s.setAuthToken);
  const savedCount = useAppStore((s) => s.savedIds.length);
  const compareCount = useAppStore((s) => s.compareIds.length);
  const onboardingIntent = useAppStore((s) => s.onboardingIntent);
  const setOnboardingIntent = useAppStore((s) => s.setOnboardingIntent);
  const lastInquiryPhone = useAppStore((s) => s.lastInquiryPhone);

  const isOwnerMode = onboardingIntent === "owner";
  const [authRole, setAuthRole] = useState<"seeker" | "owner">(
    isOwnerMode ? "owner" : "seeker",
  );

  useEffect(() => {
    setAuthRole(onboardingIntent === "owner" ? "owner" : "seeker");
  }, [onboardingIntent]);

  const [authMode, setAuthMode] = useState<"signin" | "signup" | "otp">("signin");
  const [name, setName] = useState("");
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [phone, setPhone] = useState("");
  const [otp, setOtp] = useState("");
  const [step, setStep] = useState<"phone" | "otp">("phone");
  const [loading, setLoading] = useState(false);

  const [editOpen, setEditOpen] = useState(false);
  const [editName, setEditName] = useState(user?.name ?? "");
  const [occupation, setOccupation] = useState<"student" | "working_professional" | "other">(
    user?.occupation ?? "student",
  );
  const [collegeOrCompany, setCollegeOrCompany] = useState(user?.collegeOrCompany ?? "");
  const [preferredCity, setPreferredCity] = useState(user?.preferredCity ?? "Chennai");
  const [budgetMax, setBudgetMax] = useState(user?.budgetMax ? String(user.budgetMax) : "12000");
  const [savingProfile, setSavingProfile] = useState(false);

  const effectiveSeekerPhone = user?.phone?.trim() || lastInquiryPhone || undefined;

  const { data: myVisits = [] } = useQuery({
    queryKey: ["mobile-my-visits", user?.id, effectiveSeekerPhone],
    queryFn: () => fetchLeadsApi(effectiveSeekerPhone),
    enabled: Boolean((user?.id || effectiveSeekerPhone) && !isOwnerMode),
    refetchInterval: 10000,
  });

  const { data: savedSearches = [] } = useQuery({
    queryKey: ["mobile-saved-searches", user?.id],
    queryFn: fetchSavedSearchesApi,
    enabled: Boolean(user?.id && !isOwnerMode),
  });

  const { data: ownerKyc } = useQuery({
    queryKey: ["mobile-owner-kyc", user?.id],
    queryFn: fetchKycApi,
    enabled: Boolean(user?.id && isOwnerMode),
  });

  const [kycOpen, setKycOpen] = useState(false);
  const [kycBusiness, setKycBusiness] = useState(user?.name ?? "");
  const [kycDocRef, setKycDocRef] = useState("");
  const [savingKyc, setSavingKyc] = useState(false);
  const [chatLead, setChatLead] = useState<MobileLead | null>(null);
  const [visitsFolderOpen, setVisitsFolderOpen] = useState(false);

  async function handleSubmitKyc() {
    if (kycBusiness.trim().length < 2 || kycDocRef.trim().length < 4) {
      appAlert("Incomplete KYC", "Enter your property/business name and masked ID or property reference.");
      return;
    }
    setSavingKyc(true);
    try {
      await submitKycApi({
        businessName: kycBusiness.trim(),
        ownerType: "owner",
        kycDocRef: kycDocRef.trim(),
      });
      setKycOpen(false);
      await queryClient.invalidateQueries({ queryKey: ["mobile-owner-kyc"] });
      appAlert("KYC Submitted", "Your verification request is under review.");
    } catch (err) {
      appAlert("Error", err instanceof Error ? err.message : "Could not submit KYC");
    } finally {
      setSavingKyc(false);
    }
  }

  const { data: ownerListingsData } = useQuery({
    queryKey: ["mobile-owner-listings"],
    queryFn: () => fetchListingsApi({}),
    enabled: Boolean(user && isOwnerMode),
  });

  const { data: ownerLeads = [] } = useQuery({
    queryKey: ["mobile-owner-leads"],
    queryFn: () => fetchLeadsApi(),
    enabled: Boolean(user && isOwnerMode),
  });

  const ownerPendingLeads = ownerLeads.filter((l) => l.status === "new").length;
  const ownerListingsCount = ownerListingsData?.items.length ?? 0;

  useEffect(() => {
    if (!user?.id) return;
    void fetchProfileApi(user.id).then((prof) => {
      if (prof) {
        setOccupation(prof.occupation ?? "student");
        setCollegeOrCompany(prof.collegeOrCompany ?? "");
        setPreferredCity(prof.preferredCity ?? "Chennai");
        if (prof.budgetMax) setBudgetMax(String(prof.budgetMax));
      }
    });
  }, [user?.id]);

  async function handleSendOtp() {
    if (!/^(\+91|0)?[6-9]\d{9}$/.test(phone.trim())) {
      appAlert("Invalid Phone", "Enter a valid 10-digit Indian mobile number.");
      return;
    }
    setLoading(true);
    try {
      const res = await requestOtpApi(phone.trim());
      if (res.devCode) {
        setOtp(res.devCode);
        appAlert("OTP Sent", `Verification code: ${res.devCode}`);
      } else {
        appAlert("OTP Sent", "Enter the 6-digit code sent to your phone.");
      }
      setStep("otp");
    } catch (err) {
      appAlert("Error", err instanceof Error ? err.message : "Failed to send OTP");
    } finally {
      setLoading(false);
    }
  }

  async function handleVerify() {
    if (otp.trim().length !== 6) {
      appAlert("Invalid OTP", "Enter the 6-digit verification code.");
      return;
    }
    setLoading(true);
    try {
      const roleToUse: UserRole = authRole;
      const { user: verifiedUser, token } = await verifyOtpApi({
        phone: phone.trim(),
        code: otp.trim(),
        role: roleToUse,
        name: name.trim() || undefined,
      });
      setAuthToken(token);
      setUser(verifiedUser);
      setOnboardingIntent(authRole);
      setEditName(verifiedUser.name);
      setStep("phone");
      router.replace(authRole === "owner" ? "/(tabs)/owner" : "/(tabs)");
    } catch (err) {
      appAlert("Verification Failed", err instanceof Error ? err.message : "Invalid OTP");
    } finally {
      setLoading(false);
    }
  }

  async function handlePasswordAuth() {
    if (authMode === "signup" && name.trim().length < 2) {
      appAlert("Name Required", "Enter your full name (at least 2 characters).");
      return;
    }
    if (!identifier.trim()) {
      appAlert("Account Required", "Enter your email address or 10-digit mobile number.");
      return;
    }
    if (password.length < 6) {
      appAlert("Password Too Short", "Password must be at least 6 characters.");
      return;
    }

    setLoading(true);
    try {
      const { user: verifiedUser, token } = await passwordAuthApi({
        mode: authMode === "signup" ? "signup" : "signin",
        identifier: identifier.trim(),
        password,
        role: authRole,
        name: authMode === "signup" ? name.trim() : undefined,
      });
      setAuthToken(token);
      setUser(verifiedUser);
      setOnboardingIntent(authRole);
      setEditName(verifiedUser.name);
      setPassword("");
      router.replace(authRole === "owner" ? "/(tabs)/owner" : "/(tabs)");
    } catch (err) {
      appAlert(
        authMode === "signup" ? "Sign Up Failed" : "Sign In Failed",
        err instanceof Error ? err.message : "Unable to authenticate",
      );
    } finally {
      setLoading(false);
    }
  }

  async function handleSaveProfile() {
    if (!user) return;
    setSavingProfile(true);
    try {
      await updateProfileApi({
        userId: user.id,
        name: editName.trim() || user.name,
        occupation,
        collegeOrCompany: collegeOrCompany.trim() || undefined,
        preferredCity: preferredCity.trim() || undefined,
        budgetMax: Number(budgetMax) || undefined,
      });
      setUser({
        ...user,
        name: editName.trim() || user.name,
        occupation,
        collegeOrCompany: collegeOrCompany.trim() || null,
        preferredCity: preferredCity.trim() || null,
        budgetMax: Number(budgetMax) || null,
      });
      setEditOpen(false);
      appAlert("Saved", "Your profile preferences were updated.");
    } catch {
      appAlert("Error", "Could not save profile.");
    } finally {
      setSavingProfile(false);
    }
  }

  const initials = (user?.name ?? "SF")
    .split(" ")
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <KeyboardAvoidingView
      style={[styles.screen, { backgroundColor: c.bg }]}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScreenHeader
        eyebrow={user ? "ACCOUNT" : "STAYFINDER"}
        title={
          user
            ? user.name
            : authMode === "signup"
              ? "Create account"
              : authMode === "otp" && step === "otp"
                ? "Verify number"
                : "Sign in"
        }
        rightSlot={
          user ? (
            <Pressable
              onPress={() => {
                setEditName(user.name);
                setEditOpen(true);
              }}
              style={[styles.headerEditBtn, { backgroundColor: c.gold }]}
            >
              <Ionicons name="pencil" size={13} color="#FFFFFF" />
              <Text style={{ color: "#FFFFFF", fontSize: 12, fontWeight: "700" }}>Edit</Text>
            </Pressable>
          ) : null
        }
      >
        {user ? (
          <View style={styles.headerUserMeta}>
            <View style={[styles.avatarCircle, { backgroundColor: c.searchBg }]}>
              <Text style={styles.avatarText}>{initials}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 5 }}>
                <Text style={{ color: "#FFFFFF", fontSize: 14, fontWeight: "600" }}>
                  {user.phone || user.email || "Verified"}
                </Text>
                <Ionicons name="checkmark-circle" size={14} color={c.gold} />
              </View>
              <Text style={{ color: c.headerSubtle, fontSize: 12, marginTop: 2 }}>
                {isOwnerMode ? "Room Publisher" : "Stay Finder"} · {preferredCity}
              </Text>
            </View>
          </View>
        ) : (
          <Text style={{ color: c.headerSubtle, fontSize: 13, lineHeight: 19 }}>
            {step === "phone"
              ? isOwnerMode
                ? "Enter your mobile number to post and manage your properties."
                : "Enter your mobile number to save rooms and schedule visits."
              : `Enter the 6-digit code sent to +91 ${phone.replace(/^(\+91|0)/, "")}.`}
          </Text>
        )}
      </ScreenHeader>

      <ScrollView
        onScroll={tabBarScroll.onScroll}
        scrollEventThrottle={tabBarScroll.scrollEventThrottle}
        contentContainerStyle={styles.scroll}
        keyboardShouldPersistTaps="handled"
      >
        {user ? (
          isOwnerMode ? (
            <>
              {/* Room Publisher Metrics Card */}
              <View
                style={[
                  styles.heroCard,
                  { backgroundColor: c.card, borderColor: c.borderSoft, shadowColor: c.aubergine },
                ]}
              >
                <View style={styles.metricsBar}>
                  <Pressable
                    onPress={() => router.push("/(tabs)/owner")}
                    style={styles.metricCell}
                  >
                    <CountUpText
                      value={ownerListingsCount}
                      style={[styles.metricValue, { color: c.text }]}
                    />
                    <Text style={[styles.metricLabel, { color: c.textMuted }]}>Rooms</Text>
                  </Pressable>

                  <View style={[styles.metricDivider, { backgroundColor: c.borderSoft }]} />

                  <Pressable
                    onPress={() => router.push("/(tabs)/owner")}
                    style={styles.metricCell}
                  >
                    <CountUpText
                      value={ownerPendingLeads}
                      style={[styles.metricValue, { color: c.goldDark }]}
                    />
                    <Text style={[styles.metricLabel, { color: c.textMuted }]}>New Leads</Text>
                  </Pressable>

                  <View style={[styles.metricDivider, { backgroundColor: c.borderSoft }]} />

                  <Pressable
                    onPress={() => router.push("/(tabs)/owner")}
                    style={styles.metricCell}
                  >
                    <Text style={[styles.metricValue, { color: c.aubergine }]}>Open</Text>
                    <Text style={[styles.metricLabel, { color: c.textMuted }]}>Dashboard</Text>
                  </Pressable>
                </View>
              </View>

              {/* Publisher Workspace Card */}
              <Pressable
                onPress={() => router.push("/(tabs)/owner")}
                style={[
                  styles.prefCard,
                  { backgroundColor: c.card, borderColor: c.borderSoft, shadowColor: c.aubergine },
                ]}
              >
                <View style={[styles.prefIcon, { backgroundColor: c.amberBg }]}>
                  <Ionicons name="grid-outline" size={18} color={c.goldDark} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.prefTitle, { color: c.text }]}>
                    Room Publisher Workspace
                  </Text>
                  <Text style={{ color: c.textMuted, fontSize: 12, marginTop: 2 }}>
                    Post rooms, set house rules &amp; confirm tenant visit requests
                  </Text>
                </View>
                <Ionicons name="chevron-forward" size={18} color={c.textSubtle} />
              </Pressable>

              {/* Owner KYC Verification Card */}
              <Pressable
                onPress={() => {
                  setKycBusiness(ownerKyc?.businessName ?? user.name);
                  setKycDocRef(ownerKyc?.kycDocRef ?? "");
                  setKycOpen(true);
                }}
                style={[
                  styles.prefCard,
                  { backgroundColor: c.card, borderColor: c.borderSoft, shadowColor: c.aubergine },
                ]}
              >
                <View
                  style={[
                    styles.prefIcon,
                    {
                      backgroundColor:
                        ownerKyc?.kycStatus === "verified" ? c.emeraldBg : c.secondaryBg,
                    },
                  ]}
                >
                  <Ionicons
                    name="shield-checkmark-outline"
                    size={18}
                    color={
                      ownerKyc?.kycStatus === "verified" ? c.emeraldText : c.aubergine
                    }
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.prefTitle, { color: c.text }]}>
                    {ownerKyc?.kycStatus === "verified"
                      ? "Verified Owner · Zero Brokerage"
                      : ownerKyc?.kycStatus === "pending"
                        ? "KYC Verification Pending"
                        : "Verify Owner KYC"}
                  </Text>
                  <Text style={{ color: c.textMuted, fontSize: 12, marginTop: 2 }}>
                    {ownerKyc?.kycStatus === "verified"
                      ? "Your rooms carry the Verified Owner badge"
                      : "Submit property/ID reference for Verified badge"}
                  </Text>
                </View>
                <Ionicons name="chevron-forward" size={18} color={c.textSubtle} />
              </Pressable>

              {/* Publisher Menu */}
              <View
                style={[
                  styles.menuCard,
                  { backgroundColor: c.card, borderColor: c.borderSoft, shadowColor: c.aubergine },
                ]}
              >
                <Pressable
                  onPress={() => router.push("/(tabs)/owner")}
                  style={[styles.menuRow, { borderBottomColor: c.borderSoft }]}
                >
                  <Ionicons name="add-circle-outline" size={18} color={c.goldDark} />
                  <Text style={[styles.menuText, { color: c.text }]}>
                    Owner Dashboard &amp; Leads
                  </Text>
                  <Ionicons name="chevron-forward" size={17} color={c.textSubtle} />
                </Pressable>

                <Pressable
                  onPress={() => router.push("/(tabs)/admin")}
                  style={[styles.menuRow, { borderBottomColor: c.borderSoft }]}
                >
                  <Ionicons name="shield-checkmark-outline" size={18} color={c.aubergine} />
                  <Text style={[styles.menuText, { color: c.text }]}>
                    Moderation &amp; KYC Panel
                  </Text>
                  <Ionicons name="chevron-forward" size={17} color={c.textSubtle} />
                </Pressable>

                <Pressable
                  onPress={() => router.push("/privacy")}
                  style={styles.menuRowNoBorder}
                >
                  <Ionicons name="document-text-outline" size={18} color={c.aubergine} />
                  <Text style={[styles.menuText, { color: c.text }]}>
                    Privacy Policy &amp; Housing Rules
                  </Text>
                  <Ionicons name="chevron-forward" size={17} color={c.textSubtle} />
                </Pressable>
              </View>

              <Pressable
                onPress={() => setUser(null)}
                style={[styles.signOutBtn, { borderColor: c.borderSoft, backgroundColor: c.card }]}
              >
                <Ionicons name="log-out-outline" size={16} color={c.danger} />
                <Text style={{ color: c.danger, fontWeight: "600", fontSize: 14 }}>Sign Out</Text>
              </Pressable>

              <Pressable
                onPress={() => {
                  appAlert(
                    "Delete Account",
                    "This permanently deletes your account, personal details, and hides your listings. This action cannot be undone.",
                    [
                      { text: "Cancel", style: "cancel" },
                      {
                        text: "Delete Permanently",
                        style: "destructive",
                        onPress: () => {
                          void (async () => {
                            try {
                              await deleteAccountApi();
                              setUser(null);
                              appAlert("Account Deleted", "Your account data has been removed.");
                            } catch (err) {
                              appAlert(
                                "Delete Failed",
                                err instanceof Error ? err.message : "Could not delete account",
                              );
                            }
                          })();
                        },
                      },
                    ],
                  );
                }}
                style={[styles.signOutBtn, { borderColor: c.dangerBg, backgroundColor: c.dangerBg }]}
              >
                <Ionicons name="trash-outline" size={16} color={c.danger} />
                <Text style={{ color: c.danger, fontWeight: "600", fontSize: 14 }}>
                  Delete Account &amp; Data
                </Text>
              </Pressable>
            </>
          ) : (
            <>
              {/* Stay Finder Metrics Card */}
              <View
                style={[
                  styles.heroCard,
                  { backgroundColor: c.card, borderColor: c.borderSoft, shadowColor: c.aubergine },
                ]}
              >
                <View style={styles.metricsBar}>
                  <Pressable
                    onPress={() => router.push("/(tabs)/saved")}
                    style={styles.metricCell}
                  >
                    <CountUpText
                      value={savedCount}
                      style={[styles.metricValue, { color: c.text }]}
                    />
                    <Text style={[styles.metricLabel, { color: c.textMuted }]}>Saved</Text>
                  </Pressable>

                  <View style={[styles.metricDivider, { backgroundColor: c.borderSoft }]} />

                  <Pressable onPress={() => router.push("/compare")} style={styles.metricCell}>
                    <Text style={[styles.metricValue, { color: c.text }]}>{compareCount}/3</Text>
                    <Text style={[styles.metricLabel, { color: c.textMuted }]}>Compare</Text>
                  </Pressable>

                  <View style={[styles.metricDivider, { backgroundColor: c.borderSoft }]} />

                  <Pressable
                    onPress={() => {
                      setEditName(user.name);
                      setEditOpen(true);
                    }}
                    style={styles.metricCell}
                  >
                    <CountUpText
                      value={Math.round(Number(budgetMax || 12000) / 1000)}
                      prefix="₹"
                      suffix="k"
                      style={[styles.metricValue, { color: c.aubergine }]}
                    />
                    <Text style={[styles.metricLabel, { color: c.textMuted }]}>Budget</Text>
                  </Pressable>
                </View>
              </View>

              {/* Preferences Summary */}
              <Pressable
                onPress={() => {
                  setEditName(user.name);
                  setEditOpen(true);
                }}
                style={[
                  styles.prefCard,
                  { backgroundColor: c.card, borderColor: c.borderSoft, shadowColor: c.aubergine },
                ]}
              >
                <View style={[styles.prefIcon, { backgroundColor: c.emeraldBg }]}>
                  <Ionicons name="briefcase-outline" size={18} color={c.emeraldText} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.prefTitle, { color: c.text }]}>
                    {collegeOrCompany
                      ? `${occupation === "student" ? "Student" : "Professional"} at ${collegeOrCompany}`
                      : "Complete your room preferences"}
                  </Text>
                  <Text style={{ color: c.textMuted, fontSize: 12, marginTop: 2 }}>
                    {preferredCity} · Budget up to ₹{Number(budgetMax || 12000).toLocaleString("en-IN")}/mo
                  </Text>
                </View>
                <Ionicons name="chevron-forward" size={18} color={c.textSubtle} />
              </Pressable>

              {/* Owner KYC Verification Card */}
              <Pressable
                onPress={() => {
                  setKycBusiness(ownerKyc?.businessName ?? user.name);
                  setKycDocRef(ownerKyc?.kycDocRef ?? "");
                  setKycOpen(true);
                }}
                style={[
                  styles.prefCard,
                  { backgroundColor: c.card, borderColor: c.borderSoft, shadowColor: c.aubergine },
                ]}
              >
                <View
                  style={[
                    styles.prefIcon,
                    {
                      backgroundColor:
                        ownerKyc?.kycStatus === "verified" ? c.emeraldBg : c.secondaryBg,
                    },
                  ]}
                >
                  <Ionicons
                    name="shield-checkmark-outline"
                    size={18}
                    color={
                      ownerKyc?.kycStatus === "verified" ? c.emeraldText : c.aubergine
                    }
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.prefTitle, { color: c.text }]}>
                    {ownerKyc?.kycStatus === "verified"
                      ? "Verified Owner · Zero Brokerage"
                      : ownerKyc?.kycStatus === "pending"
                        ? "KYC Verification Pending"
                        : "Verify Owner KYC"}
                  </Text>
                  <Text style={{ color: c.textMuted, fontSize: 12, marginTop: 2 }}>
                    {ownerKyc?.kycStatus === "verified"
                      ? "Your rooms carry the Verified Owner badge"
                      : "Submit property/ID reference for Verified badge"}
                  </Text>
                </View>
                <Ionicons name="chevron-forward" size={18} color={c.textSubtle} />
              </Pressable>

              {/* My Visit Requests Folder (Seekers) */}
              {myVisits.length > 0 ? (
                <View
                  style={[
                    styles.menuCard,
                    { backgroundColor: c.card, borderColor: c.borderSoft, padding: 16, gap: 10, shadowColor: c.aubergine },
                  ]}
                >
                  <Pressable
                    onPress={() => setVisitsFolderOpen((open) => !open)}
                    style={{
                      flexDirection: "row",
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap: 10,
                    }}
                  >
                    <View style={{ flexDirection: "row", alignItems: "center", gap: 10, flex: 1 }}>
                      <View
                        style={{
                          width: 36,
                          height: 36,
                          borderRadius: 11,
                          backgroundColor: c.secondaryBg,
                          alignItems: "center",
                          justifyContent: "center",
                        }}
                      >
                        <Ionicons
                          name={visitsFolderOpen ? "folder-open" : "folder"}
                          size={18}
                          color={c.aubergine}
                        />
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={{ color: c.text, fontSize: 14, fontWeight: "700" }}>
                          My Visit Requests
                        </Text>
                        <Text style={{ color: c.textMuted, fontSize: 11, marginTop: 1 }}>
                          {visitsFolderOpen ? "Tap to collapse folder" : `${myVisits.length} ${myVisits.length === 1 ? "request" : "requests"} saved inside`}
                        </Text>
                      </View>
                    </View>
                    <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                      <View
                        style={{
                          minWidth: 24,
                          height: 24,
                          borderRadius: 12,
                          paddingHorizontal: 7,
                          backgroundColor: c.aubergine,
                          alignItems: "center",
                          justifyContent: "center",
                        }}
                      >
                        <Text style={{ color: "#FFFFFF", fontSize: 11, fontWeight: "700" }}>
                          {myVisits.length}
                        </Text>
                      </View>
                      <Ionicons
                        name={visitsFolderOpen ? "chevron-up" : "chevron-down"}
                        size={17}
                        color={c.textSubtle}
                      />
                    </View>
                  </Pressable>

                  {visitsFolderOpen
                    ? myVisits.map((v) => {
                        const isApproved = v.status === "approved";
                        const isScheduled = v.status === "visit_scheduled";
                        const isClosed = ["closed", "booked", "rejected", "cancelled", "expired"].includes(v.status);
                        return (
                          <Pressable
                            key={v.id}
                            onPress={() => router.push(`/listings/${v.propertyId}`)}
                            style={{
                              flexDirection: "row",
                              alignItems: "center",
                              justifyContent: "space-between",
                              gap: 8,
                              paddingTop: 10,
                              borderTopWidth: 1,
                              borderTopColor: c.borderSoft,
                            }}
                          >
                            <View style={{ flex: 1 }}>
                              <Text style={{ color: c.text, fontSize: 13, fontWeight: "600" }} numberOfLines={1}>
                                {v.propertyTitle}
                              </Text>
                              <Text style={{ color: c.textMuted, fontSize: 11 }}>
                                {v.visitTime ?? "Flexible"}
                              </Text>
                              {v.visitVerifiedAt ? (
                                <Text style={{ color: c.emeraldText, fontSize: 10, fontWeight: "700", marginTop: 2 }}>
                                  Visit Verified
                                </Text>
                              ) : null}
                            </View>
                            <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                              <Pressable
                                onPress={() => setChatLead(v)}
                                style={{
                                  paddingHorizontal: 8,
                                  paddingVertical: 4,
                                  borderRadius: 999,
                                  backgroundColor: c.secondaryBg,
                                  flexDirection: "row",
                                  alignItems: "center",
                                  gap: 4,
                                }}
                              >
                                <Ionicons name="chatbubble-outline" size={11} color={c.aubergine} />
                                <Text style={{ fontSize: 10, fontWeight: "700", color: c.aubergine }}>
                                  Chat
                                </Text>
                              </Pressable>
                              <View
                                style={{
                                  paddingHorizontal: 8,
                                  paddingVertical: 3,
                                  borderRadius: 999,
                                  backgroundColor: isApproved
                                    ? c.emeraldBg
                                    : isClosed
                                      ? c.secondaryBg
                                      : c.amberBg,
                                }}
                              >
                                <Text
                                  style={{
                                    fontSize: 10,
                                    fontWeight: "700",
                                    color: isApproved
                                      ? c.emeraldText
                                      : isClosed
                                        ? c.textMuted
                                        : c.amberText,
                                  }}
                                >
                                  {isApproved
                                    ? "Approved"
                                    : isScheduled
                                      ? "Scheduled"
                                      : isClosed
                                        ? "Closed"
                                        : "Pending"}
                                </Text>
                              </View>
                            </View>
                          </Pressable>
                        );
                      })
                    : null}
                </View>
              ) : null}

              {/* Saved Search Alerts (Seekers) */}
              {savedSearches.length > 0 ? (
                <View
                  style={[
                    styles.menuCard,
                    { backgroundColor: c.card, borderColor: c.borderSoft, padding: 16, gap: 10, shadowColor: c.aubergine },
                  ]}
                >
                  <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                    <Ionicons name="notifications-outline" size={15} color={c.aubergine} />
                    <Text style={{ color: c.text, fontSize: 14, fontWeight: "700" }}>
                      Saved Search Alerts ({savedSearches.length})
                    </Text>
                  </View>
                  {savedSearches.map((s) => (
                    <View
                      key={s.id}
                      style={{
                        flexDirection: "row",
                        alignItems: "center",
                        justifyContent: "space-between",
                        gap: 8,
                        paddingTop: 8,
                        borderTopWidth: 1,
                        borderTopColor: c.borderSoft,
                      }}
                    >
                      <View style={{ flex: 1 }}>
                        <Text style={{ color: c.text, fontSize: 13, fontWeight: "600" }}>
                          {s.city ?? "All Cities"}
                          {s.type ? ` · ${s.type.replace("_", " ").toUpperCase()}` : ""}
                          {s.maxRent ? ` · ≤ ₹${s.maxRent.toLocaleString("en-IN")}` : ""}
                        </Text>
                        <Text style={{ color: c.emeraldText, fontSize: 11, fontWeight: "600" }}>
                          {s.matchCount} matching vacant {s.matchCount === 1 ? "room" : "rooms"}
                        </Text>
                      </View>
                      <Pressable
                        onPress={() => {
                          void deleteSavedSearchApi(s.id).then(() =>
                            queryClient.invalidateQueries({ queryKey: ["mobile-saved-searches"] }),
                          );
                        }}
                        hitSlop={8}
                      >
                        <Ionicons name="trash-outline" size={15} color={c.textSubtle} />
                      </Pressable>
                    </View>
                  ))}
                </View>
              ) : null}

              {/* Stay Finder Menu */}
              <View
                style={[
                  styles.menuCard,
                  { backgroundColor: c.card, borderColor: c.borderSoft, shadowColor: c.aubergine },
                ]}
              >
                <Pressable
                  onPress={() => router.push("/(tabs)/saved")}
                  style={[styles.menuRow, { borderBottomColor: c.borderSoft }]}
                >
                  <Ionicons name="heart-outline" size={18} color={c.aubergine} />
                  <Text style={[styles.menuText, { color: c.text }]}>Saved Shortlist</Text>
                  <Ionicons name="chevron-forward" size={17} color={c.textSubtle} />
                </Pressable>

                <Pressable
                  onPress={() => router.push("/compare")}
                  style={[styles.menuRow, { borderBottomColor: c.borderSoft }]}
                >
                  <Ionicons name="scale-outline" size={18} color={c.aubergine} />
                  <Text style={[styles.menuText, { color: c.text }]}>Compare Rooms</Text>
                  <Ionicons name="chevron-forward" size={17} color={c.textSubtle} />
                </Pressable>

                <Pressable
                  onPress={() => router.push("/privacy")}
                  style={styles.menuRowNoBorder}
                >
                  <Ionicons name="document-text-outline" size={18} color={c.aubergine} />
                  <Text style={[styles.menuText, { color: c.text }]}>
                    Privacy Policy &amp; Housing Rules
                  </Text>
                  <Ionicons name="chevron-forward" size={17} color={c.textSubtle} />
                </Pressable>
              </View>

              <Pressable
                onPress={() => setUser(null)}
                style={[styles.signOutBtn, { borderColor: c.borderSoft, backgroundColor: c.card }]}
              >
                <Ionicons name="log-out-outline" size={16} color={c.danger} />
                <Text style={{ color: c.danger, fontWeight: "600", fontSize: 14 }}>Sign Out</Text>
              </Pressable>

              <Pressable
                onPress={() => {
                  appAlert(
                    "Delete Account",
                    "This permanently deletes your account, personal details, and hides your listings. This action cannot be undone.",
                    [
                      { text: "Cancel", style: "cancel" },
                      {
                        text: "Delete Permanently",
                        style: "destructive",
                        onPress: () => {
                          void (async () => {
                            try {
                              await deleteAccountApi();
                              setUser(null);
                              appAlert("Account Deleted", "Your account data has been removed.");
                            } catch (err) {
                              appAlert(
                                "Delete Failed",
                                err instanceof Error ? err.message : "Could not delete account",
                              );
                            }
                          })();
                        },
                      },
                    ],
                  );
                }}
                style={[styles.signOutBtn, { borderColor: c.dangerBg, backgroundColor: c.dangerBg }]}
              >
                <Ionicons name="trash-outline" size={16} color={c.danger} />
                <Text style={{ color: c.danger, fontWeight: "600", fontSize: 14 }}>
                  Delete Account &amp; Data
                </Text>
              </Pressable>
            </>
          )
        ) : (
          /* Two-Environment Sign-In Card */
          <View style={{ gap: 16 }}>
            <View
              style={[
                styles.authCard,
                { backgroundColor: c.card, borderColor: c.borderSoft, shadowColor: c.aubergine },
              ]}
            >
              <Text style={[styles.authFieldLabel, { color: c.textMuted }]}>
                Sign in environment
              </Text>
              <View style={styles.envSwitchRow}>
                <Pressable
                  onPress={() => {
                    setAuthRole("seeker");
                    setOnboardingIntent("seeker");
                  }}
                  style={[
                    styles.envCardBtn,
                    {
                      borderColor: authRole === "seeker" ? c.aubergine : c.borderSoft,
                      backgroundColor: authRole === "seeker" ? c.emeraldBg : c.bg,
                    },
                  ]}
                >
                  <Ionicons
                    name="search-outline"
                    size={16}
                    color={authRole === "seeker" ? c.aubergine : c.textMuted}
                  />
                  <Text
                    style={[
                      styles.envCardTitle,
                      { color: authRole === "seeker" ? c.aubergine : c.text },
                    ]}
                  >
                    Stay Finder
                  </Text>
                  <Text style={{ fontSize: 11, color: c.textMuted }}>Find &amp; book rooms</Text>
                </Pressable>

                <Pressable
                  onPress={() => {
                    setAuthRole("owner");
                    setOnboardingIntent("owner");
                  }}
                  style={[
                    styles.envCardBtn,
                    {
                      borderColor: authRole === "owner" ? c.goldDark : c.borderSoft,
                      backgroundColor: authRole === "owner" ? c.amberBg : c.bg,
                    },
                  ]}
                >
                  <Ionicons
                    name="business-outline"
                    size={16}
                    color={authRole === "owner" ? c.goldDark : c.textMuted}
                  />
                  <Text
                    style={[
                      styles.envCardTitle,
                      { color: authRole === "owner" ? c.goldDark : c.text },
                    ]}
                  >
                    Room Publisher
                  </Text>
                  <Text style={{ fontSize: 11, color: c.textMuted }}>List &amp; manage</Text>
                </Pressable>
              </View>

              {/* In-App Mode Switcher (Sign In / Create Account) */}
              <View style={[styles.modeTabsRow, { backgroundColor: c.bg }]}>
                <Pressable
                  onPress={() => setAuthMode("signin")}
                  style={[
                    styles.modeTabBtn,
                    authMode === "signin" && { backgroundColor: c.card },
                  ]}
                >
                  <Text
                    style={{
                      fontSize: 13,
                      fontWeight: "700",
                      color: authMode === "signin" ? c.aubergine : c.textMuted,
                    }}
                  >
                    Sign In
                  </Text>
                </Pressable>
                <Pressable
                  onPress={() => setAuthMode("signup")}
                  style={[
                    styles.modeTabBtn,
                    authMode === "signup" && { backgroundColor: c.card },
                  ]}
                >
                  <Text
                    style={{
                      fontSize: 13,
                      fontWeight: "700",
                      color: authMode === "signup" ? c.aubergine : c.textMuted,
                    }}
                  >
                    Create Account
                  </Text>
                </Pressable>
              </View>

              {authMode !== "otp" ? (
                <View style={{ gap: 14 }}>
                  {authMode === "signup" ? (
                    <View>
                      <Text style={[styles.authFieldLabel, { color: c.textMuted }]}>
                        Full Name
                      </Text>
                      <TextInput
                        value={name}
                        onChangeText={setName}
                        placeholder="e.g. Aarav Kumar"
                        placeholderTextColor={c.textSubtle}
                        style={[
                          styles.authInputBox,
                          { borderColor: c.border, backgroundColor: c.bg, color: c.text },
                        ]}
                      />
                    </View>
                  ) : null}

                  <View>
                    <Text style={[styles.authFieldLabel, { color: c.textMuted }]}>
                      Email or Mobile Number
                    </Text>
                    <TextInput
                      value={identifier}
                      onChangeText={setIdentifier}
                      placeholder="you@gmail.com or 9876543210"
                      placeholderTextColor={c.textSubtle}
                      autoCapitalize="none"
                      keyboardType="email-address"
                      style={[
                        styles.authInputBox,
                        { borderColor: c.border, backgroundColor: c.bg, color: c.text },
                      ]}
                    />
                  </View>

                  <View>
                    <Text style={[styles.authFieldLabel, { color: c.textMuted }]}>
                      Password
                    </Text>
                    <View
                      style={[
                        styles.phoneRow,
                        { borderColor: c.border, backgroundColor: c.bg },
                      ]}
                    >
                      <TextInput
                        value={password}
                        onChangeText={setPassword}
                        placeholder="Minimum 6 characters"
                        placeholderTextColor={c.textSubtle}
                        secureTextEntry={!showPassword}
                        autoCapitalize="none"
                        style={[styles.phoneInput, { color: c.text }]}
                      />
                      <Pressable
                        onPress={() => setShowPassword((v) => !v)}
                        hitSlop={8}
                      >
                        {showPassword ? (
                          <Ionicons name="eye-off-outline" size={18} color={c.textMuted} />
                        ) : (
                          <Ionicons name="eye-outline" size={18} color={c.textMuted} />
                        )}
                      </Pressable>
                    </View>
                  </View>

                  <Pressable
                    onPress={() => void handlePasswordAuth()}
                    disabled={loading}
                    style={[
                      styles.authSubmitBtn,
                      { backgroundColor: authRole === "owner" ? c.goldDark : c.aubergine },
                    ]}
                  >
                    <Text style={styles.authSubmitText}>
                      {loading
                        ? "Please wait..."
                        : authMode === "signup"
                          ? "Create Account"
                          : "Sign In"}
                    </Text>
                  </Pressable>

                  <Pressable
                    onPress={() => {
                      setAuthMode("otp");
                      setStep("phone");
                    }}
                    style={{ alignItems: "center", paddingVertical: 4 }}
                  >
                    <Text style={{ color: c.aubergine, fontSize: 12, fontWeight: "600" }}>
                      Or sign in with Phone OTP
                    </Text>
                  </Pressable>
                </View>
              ) : step === "phone" ? (
                <View style={{ gap: 14 }}>
                  <View>
                    <Text style={[styles.authFieldLabel, { color: c.textMuted }]}>Full Name</Text>
                    <TextInput
                      value={name}
                      onChangeText={setName}
                      placeholder="e.g. Aarav Kumar"
                      placeholderTextColor={c.textSubtle}
                      style={[
                        styles.authInputBox,
                        { borderColor: c.border, backgroundColor: c.bg, color: c.text },
                      ]}
                    />
                  </View>

                  <View>
                    <Text style={[styles.authFieldLabel, { color: c.textMuted }]}>
                      Mobile Number
                    </Text>
                    <View
                      style={[
                        styles.phoneRow,
                        { borderColor: c.border, backgroundColor: c.bg },
                      ]}
                    >
                      <Text style={[styles.countryCode, { color: c.text }]}>+91</Text>
                      <View style={[styles.codeDivider, { backgroundColor: c.border }]} />
                      <TextInput
                        value={phone}
                        onChangeText={setPhone}
                        placeholder="9876543210"
                        placeholderTextColor={c.textSubtle}
                        keyboardType="phone-pad"
                        maxLength={13}
                        style={[styles.phoneInput, { color: c.text }]}
                      />
                    </View>
                  </View>

                  <Pressable
                    onPress={() => void handleSendOtp()}
                    disabled={loading}
                    style={[styles.authSubmitBtn, { backgroundColor: c.aubergine }]}
                  >
                    <Text style={styles.authSubmitText}>
                      {loading ? "Sending code..." : "Send OTP"}
                    </Text>
                  </Pressable>
                </View>
              ) : (
                <View style={{ gap: 14 }}>
                  <View>
                    <Text style={[styles.authFieldLabel, { color: c.textMuted }]}>
                      6-Digit Verification Code
                    </Text>
                    <TextInput
                      value={otp}
                      onChangeText={setOtp}
                      placeholder="000000"
                      placeholderTextColor={c.textSubtle}
                      keyboardType="number-pad"
                      maxLength={6}
                      style={[
                        styles.authInputBox,
                        {
                          borderColor: c.border,
                          backgroundColor: c.bg,
                          color: c.text,
                          fontSize: 18,
                          fontWeight: "700",
                          letterSpacing: 6,
                          textAlign: "center",
                        },
                      ]}
                    />
                  </View>

                  <Pressable
                    onPress={() => void handleVerify()}
                    disabled={loading}
                    style={[styles.authSubmitBtn, { backgroundColor: c.gold }]}
                  >
                    <Text style={styles.authSubmitText}>
                      {loading ? "Verifying..." : "Verify & Sign In"}
                    </Text>
                  </Pressable>

                  <Pressable
                    onPress={() => setStep("phone")}
                    style={{ alignItems: "center", paddingVertical: 4 }}
                  >
                    <Text style={{ color: c.textMuted, fontSize: 13, fontWeight: "600" }}>
                      Use a different number
                    </Text>
                  </Pressable>
                </View>
              )}
            </View>

            <View style={styles.authFooterLinks}>
              <Pressable
                onPress={() =>
                  router.push(authRole === "owner" ? "/(tabs)/owner" : "/(tabs)")
                }
              >
                <Text style={{ color: c.aubergine, fontSize: 13, fontWeight: "600" }}>
                  {authRole === "owner"
                    ? "Open Publisher Dashboard"
                    : "Browse rooms without signing in"}
                </Text>
              </Pressable>
              <Pressable onPress={() => router.push("/privacy")}>
                <Text style={{ color: c.textMuted, fontSize: 12, fontWeight: "500" }}>
                  Privacy Policy &amp; Housing Rules
                </Text>
              </Pressable>
            </View>
          </View>
        )}
      </ScrollView>

      {/* Edit Profile Modal */}
      <Modal
        visible={editOpen}
        animationType="slide"
        transparent
        onRequestClose={() => setEditOpen(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={[styles.sheet, { backgroundColor: c.card, borderColor: c.borderSoft }]}>
            <View style={styles.sheetHeader}>
              <Text style={[styles.sheetTitle, { color: c.text }]}>
                Edit Profile &amp; Preferences
              </Text>
              <Pressable onPress={() => setEditOpen(false)}>
                <Ionicons name="close" size={20} color={c.textMuted} />
              </Pressable>
            </View>

            <Text style={[styles.fieldLabel, { color: c.textMuted }]}>Full Name</Text>
            <TextInput
              value={editName}
              onChangeText={setEditName}
              style={[styles.sheetInput, { borderColor: c.border, color: c.text }]}
            />

            <Text style={[styles.fieldLabel, { color: c.textMuted }]}>I am a</Text>
            <View style={{ flexDirection: "row", gap: 8 }}>
              {(
                [
                  ["student", "Student"],
                  ["working_professional", "Professional"],
                  ["other", "Other"],
                ] as const
              ).map(([key, label]) => (
                <Pressable
                  key={key}
                  onPress={() => setOccupation(key)}
                  style={[
                    styles.langPill,
                    { backgroundColor: occupation === key ? c.aubergine : c.secondaryBg },
                  ]}
                >
                  <Text
                    style={{
                      color: occupation === key ? "#FFFFFF" : c.text,
                      fontSize: 12,
                      fontWeight: "600",
                    }}
                  >
                    {label}
                  </Text>
                </Pressable>
              ))}
            </View>

            <Text style={[styles.fieldLabel, { color: c.textMuted }]}>College or Company</Text>
            <TextInput
              value={collegeOrCompany}
              onChangeText={setCollegeOrCompany}
              placeholder="e.g. IIT Madras, TCS Siruseri"
              placeholderTextColor={c.textSubtle}
              style={[styles.sheetInput, { borderColor: c.border, color: c.text }]}
            />

            <View style={{ flexDirection: "row", gap: 8 }}>
              <View style={{ flex: 1 }}>
                <Text style={[styles.fieldLabel, { color: c.textMuted }]}>Preferred City</Text>
                <TextInput
                  value={preferredCity}
                  onChangeText={setPreferredCity}
                  style={[styles.sheetInput, { borderColor: c.border, color: c.text }]}
                />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.fieldLabel, { color: c.textMuted }]}>Max Budget (₹)</Text>
                <TextInput
                  value={budgetMax}
                  onChangeText={setBudgetMax}
                  keyboardType="numeric"
                  style={[styles.sheetInput, { borderColor: c.border, color: c.text }]}
                />
              </View>
            </View>

            <Pressable
              onPress={() => void handleSaveProfile()}
              disabled={savingProfile}
              style={[styles.authSubmitBtn, { backgroundColor: c.gold, marginTop: 8 }]}
            >
              <Text style={styles.authSubmitText}>
                {savingProfile ? "Saving..." : "Save Preferences"}
              </Text>
            </Pressable>
          </View>
        </View>
      </Modal>

      {/* Owner KYC Modal */}
      <Modal
        visible={kycOpen}
        animationType="slide"
        transparent
        onRequestClose={() => setKycOpen(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={[styles.sheet, { backgroundColor: c.card, borderColor: c.borderSoft }]}>
            <View style={styles.sheetHeader}>
              <Text style={[styles.sheetTitle, { color: c.text }]}>Owner KYC Verification</Text>
              <Pressable onPress={() => setKycOpen(false)}>
                <Ionicons name="close" size={20} color={c.textMuted} />
              </Pressable>
            </View>
            <Text style={[styles.fieldLabel, { color: c.textMuted }]}>
              Property / Business Name
            </Text>
            <TextInput
              value={kycBusiness}
              onChangeText={setKycBusiness}
              placeholder="e.g. GreenNest Stays"
              placeholderTextColor={c.textSubtle}
              style={[styles.sheetInput, { borderColor: c.border, color: c.text }]}
            />
            <Text style={[styles.fieldLabel, { color: c.textMuted }]}>
              Masked ID or Property Tax / EB Ref
            </Text>
            <TextInput
              value={kycDocRef}
              onChangeText={setKycDocRef}
              placeholder="e.g. AADHAAR-XXXX-4821 or EB-0912"
              placeholderTextColor={c.textSubtle}
              style={[styles.sheetInput, { borderColor: c.border, color: c.text }]}
            />
            <Pressable
              onPress={() => void handleSubmitKyc()}
              disabled={savingKyc}
              style={[styles.authSubmitBtn, { backgroundColor: c.aubergine, marginTop: 8 }]}
            >
              <Text style={styles.authSubmitText}>
                {savingKyc ? "Submitting..." : "Submit for Verification"}
              </Text>
            </Pressable>
          </View>
        </View>
      </Modal>

      <TicketChatModal
        visible={Boolean(chatLead)}
        lead={chatLead}
        viewerRole="seeker"
        onClose={() => setChatLead(null)}
      />
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  headerEditBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 12,
  },
  headerUserMeta: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  avatarCircle: {
    width: 46,
    height: 46,
    borderRadius: 23,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: { color: "#FFFFFF", fontSize: 16, fontWeight: "700" },
  scroll: { padding: 16, gap: 14, paddingBottom: 108 },
  heroCard: {
    borderRadius: 22,
    borderWidth: 1,
    overflow: "hidden",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.08,
    shadowRadius: 16,
    elevation: 3,
  },
  metricsBar: { flexDirection: "row", alignItems: "center", paddingVertical: 14 },
  metricCell: { flex: 1, alignItems: "center", gap: 2 },
  metricValue: { fontSize: 16, fontWeight: "700" },
  metricLabel: { fontSize: 11, fontWeight: "500" },
  metricDivider: { width: 1, height: 28 },
  prefCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 16,
    borderRadius: 22,
    borderWidth: 1,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.08,
    shadowRadius: 16,
    elevation: 3,
  },
  prefIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  prefTitle: { fontSize: 14, fontWeight: "700" },
  menuCard: {
    borderRadius: 22,
    borderWidth: 1,
    overflow: "hidden",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.08,
    shadowRadius: 16,
    elevation: 3,
  },
  menuRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 15,
    borderBottomWidth: 1,
  },
  menuRowNoBorder: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 15,
  },
  menuText: { flex: 1, fontSize: 14, fontWeight: "600" },
  langPill: { flex: 1, paddingVertical: 9, borderRadius: 12, alignItems: "center" },
  signOutBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 14,
    borderRadius: 16,
    borderWidth: 1,
  },
  authCard: {
    padding: 20,
    borderRadius: 24,
    borderWidth: 1,
    gap: 14,
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.08,
    shadowRadius: 20,
    elevation: 3,
  },
  envSwitchRow: {
    flexDirection: "row",
    gap: 10,
  },
  envCardBtn: {
    flex: 1,
    padding: 12,
    borderRadius: 14,
    borderWidth: 1.5,
    gap: 4,
  },
  envCardTitle: {
    fontSize: 14,
    fontWeight: "700",
    marginTop: 2,
  },
  authFieldLabel: {
    fontSize: 12,
    fontWeight: "600",
    marginBottom: 6,
  },
  authInputBox: {
    height: 48,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    fontSize: 15,
  },
  phoneRow: {
    height: 48,
    borderWidth: 1,
    borderRadius: 12,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
  },
  countryCode: {
    fontSize: 15,
    fontWeight: "600",
  },
  codeDivider: {
    width: 1,
    height: 20,
    marginHorizontal: 12,
  },
  phoneInput: {
    flex: 1,
    fontSize: 15,
    fontWeight: "500",
  },
  authSubmitBtn: {
    height: 48,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 4,
  },
  authSubmitText: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "700",
  },
  modeTabsRow: {
    flexDirection: "row",
    padding: 4,
    borderRadius: 12,
    gap: 4,
  },
  modeTabBtn: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 9,
    alignItems: "center",
  },
  authFooterLinks: {
    alignItems: "center",
    gap: 10,
    paddingTop: 4,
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
    gap: 10,
  },
  sheetHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 4,
  },
  sheetTitle: { fontSize: 18, fontWeight: "700" },
  fieldLabel: { fontSize: 12, fontWeight: "600", marginTop: 4 },
  sheetInput: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
  },
});
