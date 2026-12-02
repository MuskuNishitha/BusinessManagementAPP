import React, { createContext, useContext, useEffect, useState } from 'react';
import { Appearance, Platform, useColorScheme } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

export const light = {
  primary: '#4F46E5',
  income: '#15803D',
  expense: '#B91C1C',
  background: '#F6F7FB',
  surface: '#FFFFFF',
  text: '#111827',
  muted: '#64748B',
  border: '#E2E8F0',
  tint: '#EEF2FF',
  incomeTint: '#DCFCE7',
  expenseTint: '#FEE2E2',
  shadow: {
    shadowColor: '#242653',
    shadowOpacity: 0.07,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 1,
  },
  font: {
    regular: Platform.select({
      android: 'Inter_400Regular',
      default: 'System',
    }),
    semibold: Platform.select({
      android: 'Inter_600SemiBold',
      default: 'System',
    }),
    bold: Platform.select({ android: 'Inter_700Bold', default: 'System' }),
    extraBold: Platform.select({
      android: 'Inter_800ExtraBold',
      default: 'System',
    }),
  },
  radius: 16,
  controlHeight: 52,
  strong: '#4338CA',
  onStrong: '#FFFFFF',
  elevated: '#F8FAFC',
  warning: '#B45309',
  warningTint: '#FEF3C7',
  teal: '#0F766E',
  tealTint: '#CCFBF1',
  overlay: '#0F172A99',
  hero: ['#4338CA', '#4F46E5', '#5349DF'],
  welcome: ['#EEF2FF', '#F8FAFC'],
  action: ['#4338CA', '#5349DF'],
};

export const dark = {
  ...light,
  primary: '#818CF8',
  strong: '#4F46E5',
  background: '#0F172A',
  surface: '#1E293B',
  elevated: '#273449',
  text: '#F8FAFC',
  muted: '#94A3B8',
  border: '#334155',
  tint: '#24234D',
  income: '#4ADE80',
  incomeTint: '#143D2B',
  expense: '#F87171',
  expenseTint: '#452525',
  warning: '#FBBF24',
  warningTint: '#453516',
  teal: '#5EEAD4',
  tealTint: '#134E4A',
  hero: ['#312E81', '#4338CA', '#5349DF'],
  welcome: ['#1E1B4B', '#1E293B'],
  shadow: { ...light.shadow, shadowColor: '#000000', shadowOpacity: 0.2 },
};

const preferenceKey = 'appearance.preference';
export const appearances = [
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
  { value: 'system', label: 'System default' },
];
const ThemeContext = createContext(null);

export function ThemeProvider({ children }) {
  const system = useColorScheme();
  const [preference, setPreference] = useState(null);
  useEffect(() => {
    let active = true;
    AsyncStorage.getItem(preferenceKey).then(
      saved => {
        if (active)
          setPreference(
            current =>
              current ??
              (appearances.some(option => option.value === saved)
                ? saved
                : 'system'),
          );
      },
      () => {
        if (active) setPreference(current => current ?? 'system');
      },
    );
    return () => {
      active = false;
    };
  }, []);
  useEffect(() => {
    if (preference) {
      Appearance.setColorScheme(preference === 'system' ? 'auto' : preference);
    }
  }, [preference]);
  const isDark =
    (!preference || preference === 'system' ? system : preference) === 'dark';
  function choose(value) {
    setPreference(value);
    AsyncStorage.setItem(preferenceKey, value).catch(() => {});
  }
  return (
    <ThemeContext.Provider
      value={{
        theme: isDark ? dark : light,
        isDark,
        preference: preference ?? 'system',
        choose,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export const useAppearance = () => useContext(ThemeContext);
export const useTheme = () => useAppearance().theme;

export function themedStyles(create) {
  const styles = new Map([
    [light, create(light)],
    [dark, create(dark)],
  ]);
  return () => styles.get(useTheme());
}
