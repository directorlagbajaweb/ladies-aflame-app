// First, so release builds log nothing from here on (see the file).
import "@/utils/releaseConsole";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Stack, useRouter, type ErrorBoundaryProps } from "expo-router";
import { StyleSheet, Text, View } from "react-native";
import * as SplashScreen from "expo-splash-screen";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Linking from "expo-linking";
import { useFonts } from "expo-font";
// Per-weight imports so only these four font files are bundled.
import { Poppins_400Regular } from "@expo-google-fonts/poppins/400Regular";
import { Poppins_500Medium } from "@expo-google-fonts/poppins/500Medium";
import { Poppins_600SemiBold } from "@expo-google-fonts/poppins/600SemiBold";
import { Poppins_400Regular_Italic } from "@expo-google-fonts/poppins/400Regular_Italic";

import { AuthProvider, useAuth } from "@/context/AuthContext";
import { ONBOARDED_KEY, OnboardingContext } from "@/context/OnboardingContext";
import { routeFor, sectionHome } from "@/content/account/gate";
import { useNotificationTaps } from "@/hooks/useNotificationTaps";
import { useReminderSync } from "@/hooks/useReminderSync";
import { setUpNotificationDisplay } from "@/services/notifications";
import { readKey } from "@/services/storage";
import { FlameReveal, type FlameRevealRequest } from "@/components/FlameReveal";
import { MessageScreen } from "@/components/MessageScreen";
import { COLORS, FONT_FAMILY, MESSAGE, TYPE_ROLES } from "@/constants/theme";

// Keep the splash screen up until launch work and fonts have finished.
SplashScreen.preventAutoHideAsync().catch(() => {});

// Daily reminders show even while the app is open. Set once, as early as possible.
setUpNotificationDisplay();

// The Poppins faces the theme uses (FACE in the theme: body 400, labels 500,
// headings 600), registered as one family so text picks a face with `fontWeight`.
const FONTS = [
  {
    fontFamily: FONT_FAMILY,
    fontDefinitions: [
      { path: Poppins_400Regular, weight: 400 },
      { path: Poppins_500Medium, weight: 500 },
      { path: Poppins_600SemiBold, weight: 600 },
      // Psalm titles in the Bible reader.
      { path: Poppins_400Regular_Italic, weight: 400, style: "italic" as const },
    ],
  },
];

async function readOnboarded(resetMaybeLater: () => Promise<void>): Promise<boolean> {
  // TEMP DEV: launching with ?reset=onboarding shows onboarding again, and
  // forgets "Maybe later" so Sign up follows it (unless signed in). Doesn't
  // sign out or touch the journal or streak. Dev builds only.
  if (__DEV__) {
    const url = await Linking.getInitialURL();
    if (url && Linking.parse(url).queryParams?.reset === "onboarding") {
      await AsyncStorage.removeItem(ONBOARDED_KEY);
      await resetMaybeLater();
    }
  }
  return (await AsyncStorage.getItem(ONBOARDED_KEY)) === "true";
}

// SDK 58: the boundary for every screen in this layout and the nested ones.
export const unstable_settings = {
  screenErrorBoundary: ErrorBoundary,
};

export default function RootLayout() {
  return (
    <AuthProvider>
      <Root />
    </AuthProvider>
  );
}

function Root() {
  const auth = useAuth();
  const { resetMaybeLater } = auth;
  const [ready, setReady] = useState(false);
  const [onboarded, setOnboarded] = useState(false);
  // Light your flame's ending: the candle light or glow, faded away over Home.
  const [reveal, setReveal] = useState<FlameRevealRequest | null>(null);
  // On a font error we carry on: text falls back to the system font.
  const [fontsLoaded, fontError] = useFonts(FONTS);
  const fontsDone = fontsLoaded || fontError !== null;

  useEffect(() => {
    // Reads the key early so it is ready; never creates one (only saving does).
    Promise.all([readKey(), readOnboarded(resetMaybeLater).then(setOnboarded)])
      .catch(() => {})
      .finally(() => setReady(true));
  }, [resetMaybeLater]);

  // Which part of the app the guards allow: onboarding, then Sign up or Log in
  // (unless signed in or "Maybe later"), then Welcome once after signing up
  // (or the new password after a reset code), then the app.
  const section = routeFor({
    onboarded,
    signedIn: auth.status === "signedIn",
    guest: auth.guest,
    welcomePending: auth.welcomePending,
    recoveryPending: auth.recoveryPending,
  });
  const loaded = ready && fontsDone && auth.loaded;

  useEffect(() => {
    if (loaded) SplashScreen.hideAsync().catch(() => {});
  }, [loaded]);

  // Reminders: keep the next 30 days planned, and open Read from a tap. Only
  // in the app itself (the Reminders screen and Read are there) and on screen.
  const appShown = loaded && section === "app";
  useReminderSync(appShown);
  useNotificationTaps(appShown);

  const completeOnboarding = useCallback(async (request?: FlameRevealRequest) => {
    // First, so the light is drawn here before the onboarding screen goes.
    if (request) setReveal(request);
    try {
      await AsyncStorage.setItem(ONBOARDED_KEY, "true");
    } catch {
      // Never trap someone in onboarding because storage failed.
    }
    setOnboarded(true);
  }, []);

  // TEMP DEV: only reachable from the About screen's development-only row.
  // Also forgets "Maybe later", so Sign up follows the flame (unless signed
  // in). Doesn't sign out or touch the journal or streak.
  const resetOnboarding = useCallback(async () => {
    try {
      await AsyncStorage.removeItem(ONBOARDED_KEY);
    } catch {
      // The guard still flips below; the flag returns on the next launch.
    }
    await resetMaybeLater();
    setReveal(null);
    setOnboarded(false);
  }, [resetMaybeLater]);

  const endReveal = useCallback(() => setReveal(null), []);

  const onboardingContext = useMemo(
    () => ({ completeOnboarding, resetOnboarding }),
    [completeOnboarding, resetOnboarding]
  );

  if (!loaded) return null;

  const home = sectionHome(section, auth.preferLogIn);

  return (
    <OnboardingContext.Provider value={onboardingContext}>
      <View style={styles.root}>
      {/*
        SDK 58: a failing guard redirects instead of removing the screen, and
        when a guard flips off, that screen's history is dropped. So each step
        (onboarding, Sign up, Welcome) leaves nothing to swipe back to. One
        group per section; a screen outside its section goes to the section's
        first screen.
      */}
      <Stack
        screenOptions={{ headerShown: false, contentStyle: { backgroundColor: COLORS.background } }}
      >
        <Stack.Protected guard={section === "app"} redirectTo={home}>
          <Stack.Screen name="(tabs)" />
          {/* Outside the tabs, so the tab bar never shows on these. */}
          <Stack.Screen name="journal-entry" />
          <Stack.Screen name="read/[book]/index" />
          <Stack.Screen name="read/[book]/[chapter]" />
          <Stack.Screen name="today" />
          <Stack.Screen name="earlier-days" />
          <Stack.Screen name="prayer" />
          <Stack.Screen name="about" />
          <Stack.Screen name="reminders" />
          <Stack.Screen name="search" />
          <Stack.Screen name="story/[slug]" />
          {/* TEMP DEV: the component gallery. Its screen is empty in release builds. */}
          <Stack.Screen name="dev-gallery" />
        </Stack.Protected>
        <Stack.Protected guard={section === "onboarding"} redirectTo={home}>
          <Stack.Screen name="onboarding" options={{ gestureEnabled: false }} />
        </Stack.Protected>
        <Stack.Protected guard={section === "account"} redirectTo={home}>
          {/* Nothing behind Sign up to swipe back to. */}
          <Stack.Screen name="sign-up" options={{ gestureEnabled: false }} />
          <Stack.Screen name="verify-email" />
          <Stack.Screen name="log-in" />
          <Stack.Screen name="forgot-password" />
          <Stack.Screen name="reset-code" />
        </Stack.Protected>
        {/* After a reset code signed in: the new password, nothing behind it. */}
        <Stack.Protected guard={section === "recovery"} redirectTo={home}>
          <Stack.Screen name="new-password" options={{ gestureEnabled: false }} />
        </Stack.Protected>
        <Stack.Protected guard={section === "welcome"} redirectTo={home}>
          <Stack.Screen name="welcome" options={{ gestureEnabled: false }} />
        </Stack.Protected>
      </Stack>
      {reveal && <FlameReveal {...reveal} ready={onboarded} onDone={endReveal} />}
      </View>
    </OnboardingContext.Provider>
  );
}

/**
 * Shown when a screen or a layout throws while rendering.
 *
 * Exported as ErrorBoundary, expo-router wraps this whole layout with it, so it
 * catches errors in the layout itself. That replaces the navigator, so after
 * "Try again" the app starts again at Home. It is also set as the screen error
 * boundary below, so an error in a screen is caught around that screen only:
 * the navigator stays, and "Try again" renders the same screen again.
 *
 * Privacy: an error can carry journal text, so this screen never shows or logs
 * the error in release builds. In development only, the message is shown to
 * help debugging.
 */
export function ErrorBoundary({ error, retry }: ErrorBoundaryProps) {
  const router = useRouter();

  const goHome = () => {
    // Around a screen, this leaves it for Home. Around the whole layout the
    // navigator is gone, so the replace may do nothing; retry then starts the
    // app again at Home.
    router.replace("/");
    retry();
  };

  return (
    <MessageScreen
      title="Something went wrong"
      body="Please try again."
      primary={{ label: "Try again", onPress: () => retry() }}
      secondary={{ label: "Go to Home", onPress: goHome }}
    >
      {__DEV__ && (
        <Text style={errorStyles.devMessage} selectable>
          Development only: {error.message}
        </Text>
      )}
    </MessageScreen>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
});

const errorStyles = StyleSheet.create({
  devMessage: {
    ...TYPE_ROLES.caption,
    marginTop: MESSAGE.bodyMarginTop,
    color: COLORS.blush,
    textAlign: "center",
  },
});
