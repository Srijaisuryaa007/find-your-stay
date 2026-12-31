import React, { useEffect, useState } from "react";
import { ActivityIndicator, View } from "react-native";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Stack, router } from "expo-router";
import { StatusBar } from "expo-status-bar";
import {
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
  Inter_800ExtraBold,
  useFonts,
} from "@expo-google-fonts/inter";
import {
  PlusJakartaSans_600SemiBold,
  PlusJakartaSans_700Bold,
  PlusJakartaSans_800ExtraBold,
} from "@expo-google-fonts/plus-jakarta-sans";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { AuthGateScreen } from "@/components/auth-gate-screen";
import { PostLoginLoader } from "@/components/post-login-loader";
import { AppAlertHost } from "@/components/ui/app-alert";
import { registerPushTokenIfAvailable } from "@/services/push";
import { useAppStore } from "@/stores/app-store";
import { FONT_FAMILY, useAppColors } from "@/theme/tokens";

export default function RootLayout() {
  const c = useAppColors();
  const [fontsLoaded] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
    Inter_800ExtraBold,
    PlusJakartaSans_600SemiBold,
    PlusJakartaSans_700Bold,
    PlusJakartaSans_800ExtraBold,
  });
  const hasHydrated = useAppStore((s) => s.hasHydrated);
  const user = useAppStore((s) => s.user);
  const authToken = useAppStore((s) => s.authToken);
  const [postLoginRole, setPostLoginRole] = useState<"seeker" | "owner" | null>(null);

  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 60_000,
            gcTime: 5 * 60_000,
            retry: 2,
            retryDelay: (attempt) => Math.min(1000 * 2 ** attempt, 6000),
          },
        },
      }),
  );

  const isAuthenticated = Boolean(user && authToken);

  useEffect(() => {
    if (isAuthenticated) {
      void registerPushTokenIfAvailable();
    }
  }, [isAuthenticated, user?.id]);

  return (
    <SafeAreaProvider>
      <QueryClientProvider client={queryClient}>
        <StatusBar style="light" />
        {!hasHydrated || !fontsLoaded ? (
          <View
            style={{
              flex: 1,
              backgroundColor: "#FFFFFF",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <ActivityIndicator size="large" color={c.aubergine} />
          </View>
        ) : !isAuthenticated ? (
          <AuthGateScreen
            onAuthenticated={(role) => {
              setPostLoginRole(role);
            }}
          />
        ) : postLoginRole ? (
          <PostLoginLoader
            role={postLoginRole}
            onDone={() => {
              const dest = postLoginRole === "owner" ? "/(tabs)/owner" : "/(tabs)";
              setPostLoginRole(null);
              setTimeout(() => {
                router.replace(dest);
              }, 0);
            }}
          />
        ) : (
          <Stack
            screenOptions={{
              headerStyle: { backgroundColor: c.aubergine },
              headerTintColor: "#FFFFFF",
              headerTitleStyle: {
                fontFamily: FONT_FAMILY.semiBold,
                fontSize: 17,
              },
              headerShadowVisible: false,
              contentStyle: { backgroundColor: c.bg },
            }}
          >
            <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
            <Stack.Screen name="auth/callback" options={{ headerShown: false }} />
            <Stack.Screen name="listings/[id]" options={{ title: "Room Details" }} />
            <Stack.Screen name="compare" options={{ title: "Compare Rooms" }} />
            <Stack.Screen name="privacy" options={{ title: "Privacy Policy & Rules" }} />
          </Stack>
        )}
        <AppAlertHost />
      </QueryClientProvider>
    </SafeAreaProvider>
  );
}
