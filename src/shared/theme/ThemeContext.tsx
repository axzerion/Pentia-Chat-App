import AsyncStorage from '@react-native-async-storage/async-storage';
import React, {
  createContext,
  PropsWithChildren,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { warnWithError } from '../utils/errors';
import { AppTheme, darkTheme, lightTheme, ThemeMode } from './palettes';

interface ThemeContextValue {
  theme: AppTheme;
  mode: ThemeMode;
  setMode(mode: ThemeMode): void;
}

const ThemeContext = createContext<ThemeContextValue | undefined>(undefined);
const THEME_MODE_STORAGE_KEY = 'app_theme_mode';

// Exposes the current theme and theme toggle through context.
export function ThemeProvider({
  children,
}: PropsWithChildren): React.JSX.Element {
  const [mode, setMode] = useState<ThemeMode>('light');

  useEffect(() => {
    let isMounted = true;

    const loadStoredMode = async (): Promise<void> => {
      try {
        const storedMode = await AsyncStorage.getItem(THEME_MODE_STORAGE_KEY);

        if (!isMounted) {
          return;
        }

        if (storedMode === 'light' || storedMode === 'dark') {
          setMode(storedMode);
        }
      } catch (error) {
        warnWithError('Unable to load saved theme mode', error);
      }
    };

    loadStoredMode().catch(error => {
      warnWithError('Unable to initialize theme mode', error);
    });

    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    AsyncStorage.setItem(THEME_MODE_STORAGE_KEY, mode).catch(error => {
      warnWithError('Unable to persist theme mode', error);
    });
  }, [mode]);

  const value = useMemo<ThemeContextValue>(() => {
    return {
      theme: mode === 'dark' ? darkTheme : lightTheme,
      mode,
      setMode,
    };
  }, [mode]);

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useAppTheme(): ThemeContextValue {
  const context = useContext(ThemeContext);

  if (context === undefined) {
    throw new Error('useAppTheme must be used within a ThemeProvider');
  }

  return context;
}
