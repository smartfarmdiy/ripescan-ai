import React, { createContext, useContext, useState, useCallback } from 'react';

interface OnboardingContextType {
  runTour: boolean;
  startTour: () => void;
  stopTour: () => void;
}

const OnboardingContext = createContext<OnboardingContextType | undefined>(undefined);

export const OnboardingProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [runTour, setRunTour] = useState(false);

  const startTour = useCallback(() => {
    setRunTour(true);
  }, []);

  const stopTour = useCallback(() => {
    setRunTour(false);
  }, []);

  return (
    <OnboardingContext.Provider value={{ runTour, startTour, stopTour }}>
      {children}
    </OnboardingContext.Provider>
  );
};

export const useOnboarding = () => {
  const context = useContext(OnboardingContext);
  if (context === undefined) {
    throw new Error('useOnboarding must be used within an OnboardingProvider');
  }
  return context;
};
