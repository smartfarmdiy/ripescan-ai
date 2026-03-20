import React, { createContext, useContext, useState, useEffect } from 'react';

export const ALL_FRUITS = [
  'strawberry', 'mango', 'orange', 'melon', 'apple', 'banana', 'grapes', 
  'avocado', 'pineapple', 'peach', 'pear', 'lemon', 'lime', 'kiwi', 
  'watermelon', 'blueberry', 'raspberry', 'blackberry', 'cherry', 
  'papaya', 'dragonfruit', 'passionfruit', 'lychee', 'durian'
];

export const CORE_FRUITS = ['strawberry', 'mango', 'orange', 'melon', 'apple'];

interface SettingsContextType {
  detectedFruits: string[];
  setDetectedFruits: (fruits: string[]) => void;
  resetToDefaults: () => void;
}

const SettingsContext = createContext<SettingsContextType | undefined>(undefined);

export function SettingsProvider({ children }: { children: React.ReactNode }) {
  const [detectedFruits, setDetectedFruits] = useState<string[]>(ALL_FRUITS);

  useEffect(() => {
    const saved = localStorage.getItem('ripescan_settings');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed.detectedFruits)) {
          setDetectedFruits(parsed.detectedFruits);
        }
      } catch (e) {
        if (process.env.NODE_ENV === 'development') {
          console.error("Failed to parse settings", e);
        }
      }
    }
  }, []);

  const saveSettings = React.useCallback((fruits: string[]) => {
    setDetectedFruits(fruits);
    localStorage.setItem('ripescan_settings', JSON.stringify({ detectedFruits: fruits }));
  }, []);

  const resetToDefaults = React.useCallback(() => {
    saveSettings(ALL_FRUITS);
  }, [saveSettings]);

  const value = React.useMemo(() => ({ 
    detectedFruits, 
    setDetectedFruits: saveSettings, 
    resetToDefaults 
  }), [detectedFruits, saveSettings, resetToDefaults]);

  return (
    <SettingsContext.Provider value={value}>
      {children}
    </SettingsContext.Provider>
  );
}

export function useSettings() {
  const context = useContext(SettingsContext);
  if (context === undefined) {
    throw new Error('useSettings must be used within a SettingsProvider');
  }
  return context;
}
