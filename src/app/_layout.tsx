import { useCallback, useEffect, useMemo, useState } from "react";
import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Linking from "expo-linking";
import { useFonts } from "expo-font";
// Per-weight imports so only these five font files are bundled.
import { Inter_400Regular } from "@expo-google-fonts/inter/400Regular";
import { Inter_500Medium } from "@expo-google-fonts/inter/500Medium";
import { Inter_600SemiBold } from "@expo-google-fonts/inter/600SemiBold";
import { Inter_700Bold } from "@expo-google-fonts/inter/700Bold";
import { Inter_800ExtraBold } from "@expo-google-fonts/inter/800ExtraBold";
import { Inter_400Regular_Italic } from "@expo-google-fonts/inter/400Regular_Italic";

import { ONBOARDED_KEY, OnboardingContext } from "@/context/OnboardingContext";
import { getOrCreateKey } from "@/services/storage";
import { COLORS, FONT_FAMILY } from "@/constants/theme";

// Keep the splash screen up until launch work and fonts have finished.
SplashScreen.preventAutoHideAsync().catch(() => {});

// All the Inter weights the design uses, registered as one family so text
// picks a face with `fontWeight`.
const FONTS = [
  {
    fontFamily: FONT_FAMILY,
    fontDefinitions: [
      { path: Inter_400Regular, weight: 400 },
      { path: Inter_500Medium, weight: 500 },
      { path: Inter_600SemiBold, weight: 600 },
      { path: Inter_700Bold, weight: 700 },
      { path: Inter_800ExtraBold, weight: 800 },
      // Psalm titles in the Bible reader.
      { path: Inter_400Regular_Italic, weight: 400, style: "italic" as const },
    ],
  },
];

async function readOnboarded(): Promise<boolean> {
  // TEMP DEV: launching with ?reset=onboarding shows onboarding again. Dev builds only.
  if (__DEV__) {
    const url = await Linking.getInitialURL();
    if (url && Linking.parse(url).queryParams?.reset === "onboarding") {
      await AsyncStorage.removeItem(ONBOARDED_KEY);
    }
  }
  return (await AsyncStorage.getItem(ONBOARDED_KEY)) === "true";
}

export default function RootLayout() {
  const [ready, setReady] = useState(false);
  const [onboarded, setOnboarded] = useState(false);
  // On a font error we carry on: text falls back to the system font.
  const [fontsLoaded, fontError] = useFonts(FONTS);
  const fontsDone = fontsLoaded || fontError !== null;

  useEffect(() => {
    Promise.all([getOrCreateKey(), readOnboarded().then(setOnboarded)])
      .catch(() => {})
      .finally(() => setReady(true));
  }, []);

  useEffect(() => {
    if (ready && fontsDone) SplashScreen.hideAsync().catch(() => {});
  }, [ready, fontsDone]);

  const completeOnboarding = useCallback(async () => {
    try {
      await AsyncStorage.setItem(ONBOARDED_KEY, "true");
    } catch {
      // Never trap someone in onboarding because storage failed.
    }
    setOnboarded(true);
  }, []);

  // TEMP DEV: only reachable from the About screen's development-only row.
  const resetOnboarding = useCallback(async () => {
    try {
      await AsyncStorage.removeItem(ONBOARDED_KEY);
    } catch {
      // The guard still flips below; the flag returns on the next launch.
    }
    setOnboarded(false);
  }, []);

  const onboardingContext = useMemo(
    () => ({ completeOnboarding, resetOnboarding }),
    [completeOnboarding, resetOnboarding]
  );

  if (!ready || !fontsDone) return null;

  return (
    <OnboardingContext.Provider value={onboardingContext}>
      {/*
        SDK 58: a failing guard redirects instead of removing the screen, and
        when a guard flips off, that screen's history is dropped. So finishing
        onboarding lands on the tabs with nothing to swipe back to.
      */}
      <Stack
        screenOptions={{ headerShown: false, contentStyle: { backgroundColor: COLORS.background } }}
      >
        <Stack.Protected guard={onboarded} redirectTo="/onboarding">
          <Stack.Screen name="(tabs)" />
          {/* Outside the tabs, so the floating bar never shows on these. */}
          <Stack.Screen name="journal-entry" />
          <Stack.Screen name="read/[book]/index" />
          <Stack.Screen name="read/[book]/[chapter]" />
          <Stack.Screen name="about" />
          <Stack.Screen name="reminders" />
          <Stack.Screen name="search" />
        </Stack.Protected>
        <Stack.Protected guard={!onboarded} redirectTo="/">
          <Stack.Screen name="onboarding" options={{ gestureEnabled: false }} />
        </Stack.Protected>
      </Stack>
    </OnboardingContext.Provider>
  );
}
