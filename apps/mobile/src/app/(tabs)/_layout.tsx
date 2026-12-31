import React from "react";
import { Tabs } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { FloatingTabBar } from "@/components/floating-tab-bar";
import { TabIconPop } from "@/components/ui/kinetic";
import { FONT_FAMILY, useAppColors } from "@/theme/tokens";
import { useAppStore } from "@/stores/app-store";

export default function TabsLayout() {
  const c = useAppColors();
  const insets = useSafeAreaInsets();
  const savedCount = useAppStore((s) => s.savedIds.length);
  const onboardingIntent = useAppStore((s) => s.onboardingIntent);

  const isOwnerMode = onboardingIntent === "owner";

  return (
    <Tabs
      safeAreaInsets={{ bottom: 0 }}
      tabBar={(props) => (
        <FloatingTabBar
          {...(props as unknown as React.ComponentProps<typeof FloatingTabBar>)}
        />
      )}
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: isOwnerMode ? c.goldDark : c.aubergine,
        tabBarInactiveTintColor: c.textSubtle,
        tabBarLabelStyle: {
          fontFamily: FONT_FAMILY.semiBold,
          fontSize: 11,
          letterSpacing: 0.1,
          marginTop: 2,
        },
        tabBarItemStyle: {
          justifyContent: "center",
          alignItems: "center",
          paddingVertical: 8,
        },
        tabBarStyle: {
          position: "absolute",
          left: 0,
          right: 0,
          marginHorizontal: 20,
          bottom: Math.max(insets.bottom, 14),
          height: 64,
          borderRadius: 999,
          backgroundColor: c.card,
          borderWidth: 1,
          borderTopWidth: 1,
          borderColor: c.borderSoft,
          paddingHorizontal: 10,
          paddingTop: 0,
          paddingBottom: 0,
          shadowColor: c.aubergineDark,
          shadowOffset: { width: 0, height: 10 },
          shadowOpacity: 0.14,
          shadowRadius: 20,
          elevation: 10,
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: isOwnerMode ? "Market" : "Explore",
          tabBarIcon: ({ color, size, focused }) => (
            <TabIconPop focused={focused}>
              {isOwnerMode ? (
                <Ionicons
                  name={focused ? "storefront" : "storefront-outline"}
                  size={size - 2}
                  color={typeof color === "string" ? color : c.textSubtle}
                />
              ) : (
                <Ionicons
                  name={focused ? "compass" : "compass-outline"}
                  size={size - 1}
                  color={typeof color === "string" ? color : c.textSubtle}
                />
              )}
            </TabIconPop>
          ),
        }}
      />
      <Tabs.Screen
        name="saved"
        options={{
          href: isOwnerMode ? null : undefined,
          title: savedCount > 0 ? `Saved (${savedCount})` : "Saved",
          tabBarIcon: ({ color, size, focused }) => (
            <TabIconPop focused={focused}>
              <Ionicons
                name={focused ? "bookmark" : "bookmark-outline"}
                size={size - 2}
                color={typeof color === "string" ? color : c.textSubtle}
              />
            </TabIconPop>
          ),
        }}
      />
      <Tabs.Screen
        name="owner"
        options={{
          href: isOwnerMode ? undefined : null,
          title: "Dashboard",
          tabBarIcon: ({ color, size, focused }) => (
            <TabIconPop focused={focused}>
              <Ionicons
                name={focused ? "grid" : "grid-outline"}
                size={size - 2}
                color={typeof color === "string" ? color : c.textSubtle}
              />
            </TabIconPop>
          ),
        }}
      />
      <Tabs.Screen
        name="admin"
        options={{
          href: null,
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: "Profile",
          tabBarIcon: ({ color, size, focused }) => (
            <TabIconPop focused={focused}>
              <Ionicons
                name={focused ? "person" : "person-outline"}
                size={size - 2}
                color={typeof color === "string" ? color : c.textSubtle}
              />
            </TabIconPop>
          ),
        }}
      />
    </Tabs>
  );
}
