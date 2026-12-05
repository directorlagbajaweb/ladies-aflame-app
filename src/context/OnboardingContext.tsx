import { createContext, useContext } from 'react';

import type { FlameRevealRequest } from '@/components/FlameReveal';

export const ONBOARDED_KEY = 'ladiesaflame.onboarded';

type OnboardingContextValue = {
  // Marks onboarding as done; the root layout's route guards then move to the
  // Home screen. With `reveal`, the root layout's FlameReveal draws the fire
  // (or the soft glow) over everything and fades it away over Home.
  completeOnboarding: (reveal?: FlameRevealRequest) => Promise<void>;
  // TEMP DEV: clears the flag so the guards show onboarding again. Used only
  // by the development-only row on the About screen.
  resetOnboarding: () => Promise<void>;
};

export const OnboardingContext = createContext<OnboardingContextValue>({
  completeOnboarding: async () => {},
  resetOnboarding: async () => {},
});

export const useOnboarding = () => useContext(OnboardingContext);
