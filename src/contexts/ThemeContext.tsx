import AsyncStorage from '@react-native-async-storage/async-storage';
import React, {
  PropsWithChildren,
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { AppTheme, ThemeMode, darkTheme, lightTheme } from '../theme/palettes';

interface ThemeContextValue {
  theme: AppTheme;
  mode: ThemeMode;
  setMode(mode: ThemeMode): void;
}

const ThemeContext = createContext<ThemeContextValue | undefined>(undefined);
const THEME_MODE_STORAGE_KEY = 'app_theme_mode';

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
        console.warn('Unable to load saved theme mode', error);
      }
    };

    loadStoredMode().catch(error => {
      console.warn('Unable to initialize theme mode', error);
    });

    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    AsyncStorage.setItem(THEME_MODE_STORAGE_KEY, mode).catch(error => {
      console.warn('Unable to persist theme mode', error);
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
