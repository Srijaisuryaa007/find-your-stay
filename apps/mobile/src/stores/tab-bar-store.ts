import { useCallback, useRef } from "react";
import type { NativeScrollEvent, NativeSyntheticEvent } from "react-native";
import { create } from "zustand";

interface TabBarState {
  visible: boolean;
  setVisible: (visible: boolean) => void;
  show: () => void;
}

export const useTabBarStore = create<TabBarState>((set) => ({
  visible: true,
  setVisible: (visible) => set((s) => (s.visible === visible ? s : { visible })),
  show: () => set((s) => (s.visible ? s : { visible: true })),
}));

/**
 * YouTube-style scroll direction hook:
 * - Scrolling down past the threshold hides the floating footer tab bar
 * - Scrolling up (or returning near top) reveals it immediately
 * Fires Zustand updates ONLY when visibility actually flips (zero per-frame re-renders).
 */
export function useTabBarScroll() {
  const lastY = useRef(0);
  const accumDelta = useRef(0);
  const setVisible = useTabBarStore((s) => s.setVisible);

  const onScroll = useCallback(
    (e: NativeSyntheticEvent<NativeScrollEvent>) => {
      const y = e.nativeEvent.contentOffset.y;
      const dy = y - lastY.current;
      lastY.current = y;

      // Always visible near the top of the screen
      if (y <= 36) {
        accumDelta.current = 0;
        setVisible(true);
        return;
      }

      // Accumulate same-direction deltas to ignore tiny finger jitter
      if ((dy > 0 && accumDelta.current < 0) || (dy < 0 && accumDelta.current > 0)) {
        accumDelta.current = 0;
      }
      accumDelta.current += dy;

      if (accumDelta.current > 14) {
        setVisible(false);
        accumDelta.current = 0;
      } else if (accumDelta.current < -12) {
        setVisible(true);
        accumDelta.current = 0;
      }
    },
    [setVisible],
  );

  return { onScroll, scrollEventThrottle: 16 as const };
}
