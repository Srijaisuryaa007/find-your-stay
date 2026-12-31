import React, { useEffect } from "react";
import { ActivityIndicator, View } from "react-native";
import { router } from "expo-router";
import { useAppStore } from "@/stores/app-store";
import { useAppColors } from "@/theme/tokens";

export default function AuthCallbackScreen() {
  const c = useAppColors();
  const user = useAppStore((s) => s.user);
  const authToken = useAppStore((s) => s.authToken);
  const onboardingIntent = useAppStore((s) => s.onboardingIntent);

  useEffect(() => {
    if (user && authToken) {
      const dest =
        onboardingIntent === "owner" || user.role === "owner"
          ? "/(tabs)/owner"
          : "/(tabs)";
      router.replace(dest);
    }
  }, [user, authToken, onboardingIntent]);

  return (
    <View
      style={{
        flex: 1,
        backgroundColor: c.aubergine,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <ActivityIndicator size="large" color="#FFFFFF" />
    </View>
  );
}
