import { createContext, useContext } from 'react';

export const ONBOARDED_KEY = 'ladiesaflame.onboarded';

type OnboardingContextValue = {
  // Marks onboarding as done; the root layout's route guards then move to the Home screen.
  completeOnboarding: () => Promise<void>;
  // TEMP DEV: clears the flag so the guards show onboarding again. Used only
  // by the development-only row on the About screen.
  resetOnboarding: () => Promise<void>;
};

export const OnboardingContext = createContext<OnboardingContextValue>({
  completeOnboarding: async () => {},
  resetOnboarding: async () => {},
});

export const useOnboarding = () => useContext(OnboardingContext);
