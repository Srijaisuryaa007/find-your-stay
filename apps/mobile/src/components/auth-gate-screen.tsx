import React, { useEffect, useRef, useState } from "react";
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TurboModuleRegistry,
  View,
} from "react-native";
import Constants from "expo-constants";
import * as Haptics from "expo-haptics";
import * as Linking from "expo-linking";
import * as WebBrowser from "expo-web-browser";
import Animated, { FadeIn } from "react-native-reanimated";
import Ionicons from "@expo/vector-icons/Ionicons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Path } from "react-native-svg";
import type { UserRole } from "@stayfinder/validators";
import { IsometricRoom3D } from "@/components/isometric-room-3d";
import { SpringPressable } from "@/components/motion";
import {
  getGoogleAuthUrlApi,
  passwordAuthApi,
  requestOtpApi,
  verifyGoogleAuthApi,
  verifyGoogleNativeApi,
  verifyOtpApi,
} from "@/services/api";
import { useAppStore } from "@/stores/app-store";
import { FONT_FAMILY, TYPOGRAPHY, useAppColors } from "@/theme/tokens";

WebBrowser.maybeCompleteAuthSession();

const GOOGLE_WEB_CLIENT_ID =
  "648921591929-s7dvoiae3660tg1j5a7rb9unior5j15r.apps.googleusercontent.com";

interface AuthGateScreenProps {
  onAuthenticated: (role: "seeker" | "owner") => void;
}

const COPY = {
  en: {
    step1Title: "Choose your language",
    step1Sub: "Pick the language you're most comfortable with.",
    step2Title: "How will you use StayFinder?",
    step2Sub: "We'll tailor your screens and sign-in experience.",
    seekerTitle: "Stay Finder",
    seekerDesc: "Search verified PGs, hostels & rooms near you",
    ownerTitle: "Room Publisher",
    ownerDesc: "Post room details, photos & manage tenant visits",
    loginTitle: "Welcome back",
    signupTitle: "Create your account",
    loginBtn: "Log In",
    signupBtn: "Sign Up",
    back: "Back",
    next: "Continue",
  },
  hi: {
    step1Title: "अपनी भाषा चुनें",
    step1Sub: "अपनी पसंदीदा भाषा चुनें।",
    step2Title: "आप StayFinder का उपयोग कैसे करेंगे?",
    step2Sub: "हम आपकी स्क्रीन उसी अनुसार तैयार करेंगे।",
    seekerTitle: "Stay Finder (रूम खोजें)",
    seekerDesc: "अपने पास सत्यापित PG, हॉस्टल और कमरे खोजें",
    ownerTitle: "Room Publisher (रूम पोस्ट करें)",
    ownerDesc: "कमरे पोस्ट करें और विज़िट अनुरोध प्रबंधित करें",
    loginTitle: "वापसी पर स्वागत है",
    signupTitle: "नया खाता बनाएं",
    loginBtn: "लॉग इन",
    signupBtn: "साइन अप",
    back: "पीछे",
    next: "आगे बढ़ें",
  },
  ta: {
    step1Title: "உங்கள் மொழியைத் தேர்ந்தெடுக்கவும்",
    step1Sub: "நீங்கள் விரும்பும் மொழியைத் தேர்வு செய்யவும்.",
    step2Title: "StayFinder-ஐ எவ்வாறு பயன்படுத்துவீர்கள்?",
    step2Sub: "உங்கள் தேவைக்கேற்ப திரைகள் அமைக்கப்படும்.",
    seekerTitle: "Stay Finder (அறை தேட)",
    seekerDesc: "அருகிலுள்ள PG, ஹாஸ்டல் மற்றும் அறைகளைத் தேடுங்கள்",
    ownerTitle: "Room Publisher (அறை பதிவிட)",
    ownerDesc: "அறை விவரங்களைப் பதிவிட்டு பார்வைகளை நிர்வகிக்கவும்",
    loginTitle: "மீண்டும் வருக",
    signupTitle: "புதிய கணக்கை உருவாக்கவும்",
    loginBtn: "உள்நுழைக",
    signupBtn: "பதிவு செய்க",
    back: "பின்செல்",
    next: "தொடரவும்",
  },
} as const;

export function AuthGateScreen({ onAuthenticated }: AuthGateScreenProps) {
  const c = useAppColors();
  const insets = useSafeAreaInsets();
  const language = useAppStore((s) => s.language);
  const setLanguage = useAppStore((s) => s.setLanguage);
  const setUser = useAppStore((s) => s.setUser);
  const setAuthToken = useAppStore((s) => s.setAuthToken);
  const setOnboardingIntent = useAppStore((s) => s.setOnboardingIntent);

  const [wizardStep, setWizardStep] = useState<1 | 2 | 3>(1);
  const [tab, setTab] = useState<"login" | "signup">("login");
  const [role, setRole] = useState<"seeker" | "owner">("seeker");
  const [useOtp, setUseOtp] = useState(false);

  const [name, setName] = useState("");
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const [phone, setPhone] = useState("");
  const [otp, setOtp] = useState("");
  const [otpStep, setOtpStep] = useState<"phone" | "code">("phone");
  const [loading, setLoading] = useState(false);
  const googleInFlightRef = useRef(false);
  const googleVerifyingRef = useRef(false);

  const t = COPY[language] ?? COPY.en;

  function showAuthError(title: string, err: unknown) {
    const msg = err instanceof Error ? err.message : "Unable to authenticate";
    if (tab === "login" && msg.toLowerCase().includes("sign up")) {
      Alert.alert("Account Not Found", msg, [
        { text: "Cancel", style: "cancel" },
        {
          text: "Sign Up",
          onPress: () => {
            setTab("signup");
            setOtpStep("phone");
          },
        },
      ]);
      return;
    }
    Alert.alert(title, msg);
  }

  async function processGoogleCallbackUrl(callbackUrl: string): Promise<boolean> {
    if (googleVerifyingRef.current) return true;
    const hashPart = callbackUrl.split("#")[1] ?? "";
    const queryPart = callbackUrl.split("?")[1]?.split("#")[0] ?? "";
    const hashParams = new URLSearchParams(hashPart);
    const queryParams = new URLSearchParams(queryPart);
    const accessToken =
      hashParams.get("access_token") ?? queryParams.get("access_token");

    if (!accessToken) {
      return false;
    }

    googleVerifyingRef.current = true;
    try {
      const { user, token } = await verifyGoogleAuthApi({
        accessToken,
        role: role as UserRole,
        mode: tab === "login" ? "signin" : "signup",
      });
      completeAuth(user, token);
      return true;
    } finally {
      googleVerifyingRef.current = false;
    }
  }

  useEffect(() => {
    const sub = Linking.addEventListener("url", (event) => {
      if (!googleInFlightRef.current || !event.url) return;
      void (async () => {
        try {
          const ok = await processGoogleCallbackUrl(event.url);
          if (ok) {
            googleInFlightRef.current = false;
            setLoading(false);
            try {
              WebBrowser.dismissBrowser();
            } catch {
              // ignore if already closed
            }
          }
        } catch (err) {
          googleInFlightRef.current = false;
          setLoading(false);
          Alert.alert(
            "Google Sign-In Failed",
            err instanceof Error ? err.message : "Unable to verify Google login",
          );
        }
      })();
    });
    return () => sub.remove();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [role, tab]);

  function completeAuth(verifiedUser: Parameters<typeof setUser>[0], token: string) {
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setAuthToken(token);
    setUser(verifiedUser);
    setOnboardingIntent(role);
    setPassword("");
    setOtp("");
    setOtpStep("phone");
    onAuthenticated(role);
  }

  async function handlePasswordSubmit() {
    if (tab === "signup" && name.trim().length < 2) {
      Alert.alert("Name Required", "Enter your full name (at least 2 characters).");
      return;
    }
    if (!identifier.trim()) {
      Alert.alert("Account Required", "Enter your email address or 10-digit mobile number.");
      return;
    }
    if (password.length < 6) {
      Alert.alert("Password Too Short", "Password must be at least 6 characters.");
      return;
    }

    setLoading(true);
    try {
      const { user, token } = await passwordAuthApi({
        mode: tab === "signup" ? "signup" : "signin",
        identifier: identifier.trim(),
        password,
        role: role as UserRole,
        name: tab === "signup" ? name.trim() : undefined,
      });
      completeAuth(user, token);
    } catch (err) {
      showAuthError(tab === "signup" ? "Sign Up Failed" : "Log In Failed", err);
    } finally {
      setLoading(false);
    }
  }

  async function handleSendOtp() {
    if (!/^(\+91|0)?[6-9]\d{9}$/.test(phone.trim())) {
      Alert.alert("Invalid Phone", "Enter a valid 10-digit Indian mobile number.");
      return;
    }
    setLoading(true);
    try {
      const res = await requestOtpApi(phone.trim());
      if (res.devCode) {
        setOtp(res.devCode);
        Alert.alert("OTP Sent", `Verification code: ${res.devCode}`);
      } else {
        Alert.alert("OTP Sent", "Enter the 6-digit code sent to your phone.");
      }
      setOtpStep("code");
    } catch (err) {
      Alert.alert("Error", err instanceof Error ? err.message : "Failed to send OTP");
    } finally {
      setLoading(false);
    }
  }

  async function handleVerifyOtp() {
    if (otp.trim().length !== 6) {
      Alert.alert("Invalid OTP", "Enter the 6-digit verification code.");
      return;
    }
    setLoading(true);
    try {
      const { user, token } = await verifyOtpApi({
        phone: phone.trim(),
        code: otp.trim(),
        role: role as UserRole,
        mode: tab === "login" ? "signin" : "signup",
        name: tab === "signup" && name.trim() ? name.trim() : undefined,
      });
      completeAuth(user, token);
    } catch (err) {
      showAuthError("Verification Failed", err);
    } finally {
      setLoading(false);
    }
  }

  async function handleNativeGoogleSignIn() {
    if (TurboModuleRegistry.get("RNGoogleSignin")) {
      setLoading(true);
      try {
        // eslint-disable-next-line @typescript-eslint/no-require-imports
        const { GoogleSignin } = require("@react-native-google-signin/google-signin") as typeof import("@react-native-google-signin/google-signin");

        GoogleSignin.configure({
          webClientId: GOOGLE_WEB_CLIENT_ID,
        });
        await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
        const response = await GoogleSignin.signIn();
        const idToken = response.data?.idToken;
        if (!idToken) return;

        const { user, token } = await verifyGoogleNativeApi({
          idToken,
          role: role as UserRole,
          mode: tab === "login" ? "signin" : "signup",
        });
        completeAuth(user, token);
      } catch (err) {
        showAuthError("Google Sign-In", err);
      } finally {
        setLoading(false);
      }
      return;
    }

    // Expo Go fallback (uses Supabase OAuth + /auth/callback route)
    setLoading(true);
    googleInFlightRef.current = true;
    try {
      const hostUri = Constants.expoConfig?.hostUri ?? Constants.expoGoConfig?.debuggerHost;
      const redirectTo = hostUri
        ? `exp://${hostUri}/--/auth/callback`
        : Linking.createURL("auth/callback");

      const authUrl = await getGoogleAuthUrlApi(redirectTo);
      const result = await WebBrowser.openAuthSessionAsync(authUrl, redirectTo);
      if (!googleInFlightRef.current) {
        return;
      }
      if (result.type !== "success" || !result.url) {
        return;
      }
      const ok = await processGoogleCallbackUrl(result.url);
      if (!ok) {
        const errPart = result.url.split("#")[1] ?? result.url.split("?")[1] ?? "";
        const errParams = new URLSearchParams(errPart);
        const errDesc =
          errParams.get("error_description") ??
          errParams.get("error") ??
          `Callback keys: ${Array.from(errParams.keys()).join(", ") || "none"}`;
        Alert.alert("Google Sign-In", errDesc);
      }
    } catch (err) {
      showAuthError("Google Sign-In Failed", err);
    } finally {
      googleInFlightRef.current = false;
      setLoading(false);
    }
  }

  return (
    <KeyboardAvoidingView
      style={[styles.screen, { backgroundColor: c.bg }]}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <View
        style={[
          styles.hero,
          {
            backgroundColor: c.aubergine,
            paddingTop: insets.top + 20,
            shadowColor: c.aubergineDark,
          },
        ]}
      >
        <View style={styles.heroTopRow}>
          <View style={styles.brandRow}>
            <View style={[styles.brandDot, { backgroundColor: c.gold }]} />
            <Text style={[styles.eyebrow, { color: c.headerSubtle }]}>
              STAYFINDER · STEP {wizardStep} OF 3
            </Text>
          </View>
          {wizardStep > 1 ? (
            <SpringPressable
              haptic
              onPress={() => setWizardStep((s) => (s === 3 ? 2 : 1))}
              style={styles.backPill}
            >
              <Ionicons name="arrow-back" size={13} color="#FFFFFF" />
              <Text style={styles.backPillText}>{t.back}</Text>
            </SpringPressable>
          ) : null}
        </View>

        {/* Minimal 3-Segment Progress Bar */}
        <View style={styles.progressRow}>
          {[1, 2, 3].map((stepNum) => (
            <View
              key={stepNum}
              style={[
                styles.progressSegment,
                {
                  backgroundColor:
                    stepNum <= wizardStep ? c.gold : "rgba(255,255,255,0.18)",
                },
              ]}
            />
          ))}
        </View>

        <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
          <View style={{ flex: 1 }}>
            <Text style={styles.title}>
              {wizardStep === 1
                ? t.step1Title
                : wizardStep === 2
                  ? t.step2Title
                  : tab === "login"
                    ? t.loginTitle
                    : t.signupTitle}
            </Text>
            <Text style={[styles.subtitle, { color: c.headerSubtle }]}>
              {wizardStep === 1
                ? t.step1Sub
                : wizardStep === 2
                  ? t.step2Sub
                  : role === "owner"
                    ? t.ownerTitle
                    : t.seekerTitle}
            </Text>
          </View>
          {wizardStep < 3 ? <IsometricRoom3D size={102} /> : null}
        </View>
      </View>

      <ScrollView
        contentContainerStyle={[
          styles.body,
          { paddingBottom: Math.max(insets.bottom + 24, 32) },
        ]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {wizardStep === 1 ? (
          /* Step 1: Preferred Language */
          <Animated.View
            key="step-1"
            entering={FadeIn.duration(200)}
            style={[
              styles.card,
              { backgroundColor: c.card, borderColor: c.borderSoft, shadowColor: c.aubergine },
            ]}
          >
            {(
              [
                { code: "en", badge: "EN", label: "English", sub: "Default app language" },
                { code: "hi", badge: "हि", label: "हिन्दी · Hindi", sub: "हिन्दी में जारी रखें" },
                { code: "ta", badge: "த", label: "தமிழ் · Tamil", sub: "தமிழில் தொடரவும்" },
              ] as const
            ).map((opt) => {
              const active = language === opt.code;
              return (
                <SpringPressable
                  key={opt.code}
                  haptic
                  onPress={() => {
                    void Haptics.selectionAsync();
                    setLanguage(opt.code);
                    setWizardStep(2);
                  }}
                  style={[
                    styles.choiceCard,
                    {
                      borderColor: active ? c.aubergine : c.borderSoft,
                      backgroundColor: active ? "#F5F3F8" : c.bg,
                    },
                  ]}
                >
                  <View
                    style={[
                      styles.choiceIcon,
                      {
                        backgroundColor: active ? c.aubergine : c.card,
                        borderColor: active ? c.aubergine : c.borderSoft,
                        borderWidth: 1,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.langBadgeText,
                        { color: active ? "#FFFFFF" : c.aubergine },
                      ]}
                    >
                      {opt.badge}
                    </Text>
                  </View>
                  <View style={{ flex: 1, gap: 2 }}>
                    <Text style={[styles.choiceTitle, { color: c.text }]}>{opt.label}</Text>
                    <Text style={[styles.choiceSub, { color: c.textMuted }]}>{opt.sub}</Text>
                  </View>
                  <View
                    style={[
                      styles.checkCircle,
                      {
                        borderColor: active ? c.aubergine : c.border,
                        backgroundColor: active ? c.aubergine : "transparent",
                      },
                    ]}
                  >
                    {active ? <Ionicons name="checkmark" size={13} color="#FFFFFF" /> : null}
                  </View>
                </SpringPressable>
              );
            })}

            <SpringPressable
              haptic
              onPress={() => setWizardStep(2)}
              style={[styles.submitBtn, { backgroundColor: c.aubergine }]}
            >
              <Text style={styles.submitText}>{t.next}</Text>
              <Ionicons name="arrow-forward" size={17} color="#FFFFFF" />
            </SpringPressable>

            <Pressable
              onPress={() => {
                setTab("login");
                setWizardStep(3);
              }}
              style={styles.textLinkWrap}
            >
              <Text style={[styles.textLinkMuted, { color: c.textMuted }]}>
                Already have an account?{" "}
                <Text style={[styles.textLinkStrong, { color: c.aubergine }]}>
                  {t.loginBtn}
                </Text>
              </Text>
            </Pressable>
          </Animated.View>
        ) : wizardStep === 2 ? (
          /* Step 2: Stay Finder vs Room Publisher */
          <Animated.View
            key="step-2"
            entering={FadeIn.duration(200)}
            style={[
              styles.card,
              { backgroundColor: c.card, borderColor: c.borderSoft, shadowColor: c.aubergine },
            ]}
          >
            <SpringPressable
              haptic
              onPress={() => {
                void Haptics.selectionAsync();
                setRole("seeker");
                setWizardStep(3);
              }}
              style={[
                styles.choiceCard,
                {
                  borderColor: role === "seeker" ? c.aubergine : c.borderSoft,
                  backgroundColor: role === "seeker" ? "#F5F3F8" : c.bg,
                },
              ]}
            >
              <View
                style={[
                  styles.choiceIcon,
                  { backgroundColor: role === "seeker" ? c.aubergine : c.card, borderColor: c.borderSoft, borderWidth: 1 },
                ]}
              >
                <Ionicons
                  name="search-outline"
                  size={19}
                  color={role === "seeker" ? "#FFFFFF" : c.aubergine}
                />
              </View>
              <View style={{ flex: 1, gap: 3 }}>
                <Text style={[styles.choiceTitle, { color: c.text }]}>
                  {t.seekerTitle}
                </Text>
                <Text style={[styles.choiceSub, { color: c.textMuted }]}>
                  {t.seekerDesc}
                </Text>
                <Text style={[styles.choiceMeta, { color: c.emeraldText }]}>
                  Verified stays · Cost breakdown · Instant visits
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color={c.textSubtle} />
            </SpringPressable>

            <SpringPressable
              haptic
              onPress={() => {
                void Haptics.selectionAsync();
                setRole("owner");
                setWizardStep(3);
              }}
              style={[
                styles.choiceCard,
                {
                  borderColor: role === "owner" ? c.goldDark : c.borderSoft,
                  backgroundColor: role === "owner" ? c.amberBg : c.bg,
                },
              ]}
            >
              <View
                style={[
                  styles.choiceIcon,
                  { backgroundColor: role === "owner" ? c.goldDark : c.card, borderColor: c.borderSoft, borderWidth: 1 },
                ]}
              >
                <Ionicons
                  name="business-outline"
                  size={19}
                  color={role === "owner" ? "#FFFFFF" : c.goldDark}
                />
              </View>
              <View style={{ flex: 1, gap: 3 }}>
                <Text style={[styles.choiceTitle, { color: c.text }]}>
                  {t.ownerTitle}
                </Text>
                <Text style={[styles.choiceSub, { color: c.textMuted }]}>
                  {t.ownerDesc}
                </Text>
                <Text style={[styles.choiceMeta, { color: c.amberText }]}>
                  List rooms · Track visits · Direct approvals
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color={c.textSubtle} />
            </SpringPressable>
          </Animated.View>
        ) : (
        /* Step 3: Polished Log In / Sign Up Card */
        <Animated.View
          key="step-3"
          entering={FadeIn.duration(200)}
          style={[
            styles.card,
            { backgroundColor: c.card, borderColor: c.borderSoft, shadowColor: c.aubergine },
          ]}
        >
          {/* Segmented Control */}
          <View style={[styles.tabRow, { backgroundColor: c.secondaryBg }]}>
            <Pressable
              onPress={() => {
                void Haptics.selectionAsync();
                setTab("login");
                setOtpStep("phone");
              }}
              style={[
                styles.tabBtn,
                tab === "login" && [styles.tabBtnActive, { backgroundColor: c.card, shadowColor: c.aubergine }],
              ]}
            >
              <Text
                style={[
                  styles.tabText,
                  {
                    color: tab === "login" ? c.aubergine : c.textMuted,
                    fontFamily: tab === "login" ? FONT_FAMILY.bold : FONT_FAMILY.medium,
                  },
                ]}
              >
                {t.loginBtn}
              </Text>
            </Pressable>
            <Pressable
              onPress={() => {
                void Haptics.selectionAsync();
                setTab("signup");
                setOtpStep("phone");
              }}
              style={[
                styles.tabBtn,
                tab === "signup" && [styles.tabBtnActive, { backgroundColor: c.card, shadowColor: c.aubergine }],
              ]}
            >
              <Text
                style={[
                  styles.tabText,
                  {
                    color: tab === "signup" ? c.aubergine : c.textMuted,
                    fontFamily: tab === "signup" ? FONT_FAMILY.bold : FONT_FAMILY.medium,
                  },
                ]}
              >
                {t.signupBtn}
              </Text>
            </Pressable>
          </View>

          {!useOtp ? (
            <View style={{ gap: 14 }}>
              {tab === "signup" ? (
                <View>
                  <Text style={[styles.label, { color: c.textMuted }]}>Full Name</Text>
                  <View style={[styles.inputRow, { borderColor: c.border, backgroundColor: c.bg }]}>
                    <Ionicons name="person-outline" size={17} color={c.textSubtle} style={styles.inputIcon} />
                    <TextInput
                      value={name}
                      onChangeText={setName}
                      placeholder="Aarav Kumar"
                      placeholderTextColor={c.textSubtle}
                      style={[styles.flexInput, { color: c.text }]}
                    />
                  </View>
                </View>
              ) : null}

              <View>
                <Text style={[styles.label, { color: c.textMuted }]}>
                  Email or Mobile Number
                </Text>
                <View style={[styles.inputRow, { borderColor: c.border, backgroundColor: c.bg }]}>
                  <Ionicons name="mail-outline" size={17} color={c.textSubtle} style={styles.inputIcon} />
                  <TextInput
                    value={identifier}
                    onChangeText={setIdentifier}
                    placeholder="you@gmail.com or 9876543210"
                    placeholderTextColor={c.textSubtle}
                    autoCapitalize="none"
                    keyboardType="email-address"
                    style={[styles.flexInput, { color: c.text }]}
                  />
                </View>
              </View>

              <View>
                <Text style={[styles.label, { color: c.textMuted }]}>Password</Text>
                <View style={[styles.inputRow, { borderColor: c.border, backgroundColor: c.bg }]}>
                  <Ionicons name="lock-closed-outline" size={17} color={c.textSubtle} style={styles.inputIcon} />
                  <TextInput
                    value={password}
                    onChangeText={setPassword}
                    placeholder="Minimum 6 characters"
                    placeholderTextColor={c.textSubtle}
                    secureTextEntry={!showPassword}
                    autoCapitalize="none"
                    style={[styles.flexInput, { color: c.text }]}
                  />
                  <Pressable onPress={() => setShowPassword((v) => !v)} hitSlop={10}>
                    <Ionicons
                      name={showPassword ? "eye-off-outline" : "eye-outline"}
                      size={18}
                      color={c.textMuted}
                    />
                  </Pressable>
                </View>
              </View>

              <SpringPressable
                haptic
                onPress={() => void handlePasswordSubmit()}
                disabled={loading}
                style={[
                  styles.submitBtn,
                  {
                    backgroundColor: role === "owner" ? c.goldDark : c.aubergine,
                    opacity: loading ? 0.72 : 1,
                  },
                ]}
              >
                <Text style={styles.submitText}>
                  {loading
                    ? "Please wait..."
                    : tab === "signup"
                      ? "Create Account"
                      : "Log In"}
                </Text>
                {!loading ? <Ionicons name="arrow-forward" size={16} color="#FFFFFF" /> : null}
              </SpringPressable>

              <Pressable
                onPress={() => {
                  setUseOtp(true);
                  setOtpStep("phone");
                }}
                style={styles.altMethodBtn}
              >
                <Ionicons name="call-outline" size={14} color={c.aubergine} />
                <Text style={[styles.altMethodText, { color: c.aubergine }]}>
                  {tab === "signup"
                    ? "Sign up with Phone OTP"
                    : "Log in with Phone OTP"}
                </Text>
              </Pressable>

              <View style={styles.orRow}>
                <View style={[styles.orLine, { backgroundColor: c.borderSoft }]} />
                <Text style={[styles.orText, { color: c.textSubtle }]}>OR</Text>
                <View style={[styles.orLine, { backgroundColor: c.borderSoft }]} />
              </View>

              <SpringPressable
                haptic
                onPress={() => void handleNativeGoogleSignIn()}
                disabled={loading}
                style={[
                  styles.googleBtn,
                  { borderColor: c.border, backgroundColor: c.card },
                ]}
              >
                <Svg width={18} height={18} viewBox="0 0 24 24">
                  <Path
                    fill="#4285F4"
                    d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                  />
                  <Path
                    fill="#34A853"
                    d="M12 24c3.3 0 6.08-1.09 8.1-2.96l-3.88-3.05c-1.09.73-2.48 1.16-4.22 1.16-3.24 0-5.99-2.19-6.97-5.13H1.03v3.14C3.04 21.14 7.21 24 12 24Z"
                  />
                  <Path
                    fill="#FBBC05"
                    d="M5.03 14.02c-.25-.73-.39-1.52-.39-2.32s.14-1.59.39-2.32V6.24H1.03C.37 7.56 0 9.04 0 11.7s.37 4.14 1.03 5.46l4-3.14Z"
                  />
                  <Path
                    fill="#EA4335"
                    d="M12 4.75c1.8 0 3.41.62 4.68 1.83l3.51-3.51C18.07 1.09 15.3 0 12 0 7.21 0 3.04 2.86 1.03 7.04l4 3.14c.98-2.94 3.73-5.13 6.97-5.13Z"
                  />
                </Svg>
                <Text style={[styles.googleBtnText, { color: c.text }]}>
                  Continue with Google
                </Text>
              </SpringPressable>
            </View>
          ) : otpStep === "phone" ? (
            <View style={{ gap: 14 }}>
              {tab === "signup" ? (
                <View>
                  <Text style={[styles.label, { color: c.textMuted }]}>Full Name</Text>
                  <View style={[styles.inputRow, { borderColor: c.border, backgroundColor: c.bg }]}>
                    <Ionicons name="person-outline" size={17} color={c.textSubtle} style={styles.inputIcon} />
                    <TextInput
                      value={name}
                      onChangeText={setName}
                      placeholder="Aarav Kumar"
                      placeholderTextColor={c.textSubtle}
                      style={[styles.flexInput, { color: c.text }]}
                    />
                  </View>
                </View>
              ) : null}

              <View>
                <Text style={[styles.label, { color: c.textMuted }]}>Mobile Number</Text>
                <View style={[styles.inputRow, { borderColor: c.border, backgroundColor: c.bg }]}>
                  <Text style={[styles.prefixText, { color: c.text }]}>+91</Text>
                  <View style={[styles.divider, { backgroundColor: c.border }]} />
                  <TextInput
                    value={phone}
                    onChangeText={setPhone}
                    placeholder="9876543210"
                    placeholderTextColor={c.textSubtle}
                    keyboardType="phone-pad"
                    maxLength={13}
                    style={[styles.flexInput, { color: c.text, fontVariant: ["tabular-nums"] }]}
                  />
                </View>
              </View>

              <SpringPressable
                haptic
                onPress={() => void handleSendOtp()}
                disabled={loading}
                style={[
                  styles.submitBtn,
                  {
                    backgroundColor: role === "owner" ? c.goldDark : c.aubergine,
                    opacity: loading ? 0.72 : 1,
                  },
                ]}
              >
                <Text style={styles.submitText}>
                  {loading ? "Sending code..." : "Send OTP"}
                </Text>
                {!loading ? <Ionicons name="arrow-forward" size={16} color="#FFFFFF" /> : null}
              </SpringPressable>

              <Pressable onPress={() => setUseOtp(false)} style={styles.altMethodBtn}>
                <Ionicons name="mail-outline" size={14} color={c.aubergine} />
                <Text style={[styles.altMethodText, { color: c.aubergine }]}>
                  Back to Email &amp; Password
                </Text>
              </Pressable>
            </View>
          ) : (
            <View style={{ gap: 14 }}>
              <View>
                <Text style={[styles.label, { color: c.textMuted }]}>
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
                    styles.inputBox,
                    {
                      borderColor: c.border,
                      backgroundColor: c.bg,
                      color: c.text,
                      fontFamily: FONT_FAMILY.bold,
                      fontSize: 20,
                      letterSpacing: 8,
                      textAlign: "center",
                      fontVariant: ["tabular-nums"],
                    },
                  ]}
                />
              </View>

              <SpringPressable
                haptic
                onPress={() => void handleVerifyOtp()}
                disabled={loading}
                style={[
                  styles.submitBtn,
                  {
                    backgroundColor: role === "owner" ? c.goldDark : c.aubergine,
                    opacity: loading ? 0.72 : 1,
                  },
                ]}
              >
                <Text style={styles.submitText}>
                  {loading ? "Verifying..." : "Verify & Continue"}
                </Text>
                {!loading ? <Ionicons name="checkmark" size={17} color="#FFFFFF" /> : null}
              </SpringPressable>

              <Pressable onPress={() => setOtpStep("phone")} style={styles.textLinkWrap}>
                <Text style={[styles.textLinkStrong, { color: c.textMuted }]}>
                  Change mobile number
                </Text>
              </Pressable>
            </View>
          )}

          {/* Subtle Trust Footer */}
          <View style={[styles.trustRow, { borderTopColor: c.borderSoft }]}>
            <Ionicons name="shield-checkmark-outline" size={13} color={c.emeraldText} />
            <Text style={[styles.trustText, { color: c.textSubtle }]}>
              Private &amp; encrypted · Verified stays only
            </Text>
          </View>
        </Animated.View>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  hero: {
    paddingHorizontal: 22,
    paddingBottom: 26,
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.14,
    shadowRadius: 18,
    elevation: 6,
  },
  heroTopRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 12,
  },
  brandRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
  },
  brandDot: {
    width: 6,
    height: 6,
    borderRadius: 999,
  },
  eyebrow: {
    ...TYPOGRAPHY.eyebrow,
  },
  backPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: "rgba(255,255,255,0.14)",
  },
  backPillText: {
    fontFamily: FONT_FAMILY.semiBold,
    color: "#FFFFFF",
    fontSize: 12,
  },
  progressRow: {
    flexDirection: "row",
    gap: 6,
    marginBottom: 16,
  },
  progressSegment: {
    flex: 1,
    height: 3,
    borderRadius: 999,
  },
  title: {
    fontFamily: FONT_FAMILY.bold,
    fontSize: 26,
    lineHeight: 32,
    color: "#FFFFFF",
    letterSpacing: -0.6,
  },
  subtitle: {
    fontFamily: FONT_FAMILY.regular,
    fontSize: 13.5,
    lineHeight: 20,
    marginTop: 5,
    opacity: 0.88,
  },
  body: {
    padding: 16,
  },
  card: {
    padding: 18,
    borderRadius: 22,
    borderWidth: 1,
    gap: 14,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.06,
    shadowRadius: 18,
    elevation: 3,
  },
  choiceCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 13,
    padding: 15,
    borderRadius: 16,
    borderWidth: 1.25,
  },
  choiceIcon: {
    width: 42,
    height: 42,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  langBadgeText: {
    fontFamily: FONT_FAMILY.bold,
    fontSize: 14,
  },
  choiceTitle: {
    fontFamily: FONT_FAMILY.semiBold,
    fontSize: 15,
    lineHeight: 20,
    letterSpacing: -0.15,
  },
  choiceSub: {
    fontFamily: FONT_FAMILY.regular,
    fontSize: 12.5,
    lineHeight: 17,
  },
  choiceMeta: {
    fontFamily: FONT_FAMILY.medium,
    fontSize: 11.5,
    lineHeight: 15,
    marginTop: 2,
  },
  checkCircle: {
    width: 22,
    height: 22,
    borderRadius: 999,
    borderWidth: 1.5,
    alignItems: "center",
    justifyContent: "center",
  },
  tabRow: {
    flexDirection: "row",
    padding: 4,
    borderRadius: 13,
    gap: 4,
  },
  tabBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 10,
    alignItems: "center",
  },
  tabBtnActive: {
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 2,
  },
  tabText: {
    fontSize: 13.5,
    letterSpacing: -0.1,
  },
  label: {
    fontFamily: FONT_FAMILY.semiBold,
    fontSize: 12,
    marginBottom: 6,
    letterSpacing: -0.05,
  },
  inputBox: {
    height: 52,
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 14,
    fontFamily: FONT_FAMILY.medium,
    fontSize: 15,
  },
  inputRow: {
    height: 52,
    borderWidth: 1,
    borderRadius: 14,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
  },
  inputIcon: {
    marginRight: 10,
  },
  prefixText: {
    fontFamily: FONT_FAMILY.semiBold,
    fontSize: 14.5,
    fontVariant: ["tabular-nums"],
  },
  divider: {
    width: 1,
    height: 20,
    marginHorizontal: 12,
  },
  flexInput: {
    flex: 1,
    fontFamily: FONT_FAMILY.medium,
    fontSize: 14.5,
  },
  submitBtn: {
    height: 52,
    borderRadius: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    marginTop: 2,
  },
  submitText: {
    fontFamily: FONT_FAMILY.bold,
    color: "#FFFFFF",
    fontSize: 15,
    letterSpacing: -0.15,
  },
  altMethodBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 6,
  },
  altMethodText: {
    fontFamily: FONT_FAMILY.semiBold,
    fontSize: 12.5,
  },
  textLinkWrap: {
    alignItems: "center",
    paddingVertical: 4,
  },
  textLinkMuted: {
    fontFamily: FONT_FAMILY.regular,
    fontSize: 12.5,
  },
  textLinkStrong: {
    fontFamily: FONT_FAMILY.semiBold,
    fontSize: 12.5,
  },
  orRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginVertical: 2,
  },
  orLine: {
    flex: 1,
    height: 1,
  },
  orText: {
    fontFamily: FONT_FAMILY.semiBold,
    fontSize: 11,
    letterSpacing: 0.8,
  },
  googleBtn: {
    height: 50,
    borderRadius: 14,
    borderWidth: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
  },
  googleBtnText: {
    fontFamily: FONT_FAMILY.semiBold,
    fontSize: 14,
    letterSpacing: -0.1,
  },
  trustRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingTop: 12,
    marginTop: 2,
    borderTopWidth: 1,
  },
  trustText: {
    fontFamily: FONT_FAMILY.medium,
    fontSize: 11.5,
  },
});
