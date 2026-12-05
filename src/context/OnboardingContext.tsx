import { createContext, useContext } from 'react';

import type { FlameRevealRequest } from '@/components/FlameReveal';

export const ONBOARDED_KEY = 'ladiesaflame.onboarded';

type OnboardingContextValue = {
  // Marks onboarding as done; the root layout's route guards then move on (to
  // Sign up, or Home for someone already signed in or who chose "Maybe
  // later"). With `reveal`, the root layout's FlameReveal draws the light (or
  // the soft glow) over everything and fades it away over the next screen.
  completeOnboarding: (reveal?: FlameRevealRequest) => Promise<void>;
  // TEMP DEV: clears the flag (and "Maybe later") so the guards show
  // onboarding again, then Sign up. Used only
  // by the development-only row on the About screen.
  resetOnboarding: () => Promise<void>;
};

export const OnboardingContext = createContext<OnboardingContextValue>({
  completeOnboarding: async () => {},
  resetOnboarding: async () => {},
});

export const useOnboarding = () => useContext(OnboardingContext);
