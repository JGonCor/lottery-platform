import { colors, lightColors, darkColors } from './colors';
import { breakpoints, mediaQueries, responsiveTheme, spacing, typography, components } from './responsive';

export type ThemeMode = 'light' | 'dark';

export interface Theme {
  mode: ThemeMode;
  colors: typeof lightColors | typeof darkColors;
  spacing: typeof spacing;
  typography: typeof typography;
  components: typeof components;
  borderRadius: {
    sm: string;
    md: string;
    lg: string;
    xl: string;
    xxl: string;
    full: string;
    circle: string;
  };
  breakpoints: typeof breakpoints;
  mediaQueries: typeof mediaQueries;
  responsive: typeof responsiveTheme;
  transition: string;
  shadows: {
    sm: string;
    md: string;
    lg: string;
    xl: string;
  };
}

export const createTheme = (mode: ThemeMode): Theme => {
  const themeColors = mode === 'dark' ? darkColors : lightColors;
  
  return {
    mode,
    colors: themeColors,
    spacing,
    typography,
    components,
    borderRadius: {
      sm: '4px',
      md: '8px',
      lg: '16px',
      xl: '24px',
      xxl: '32px',
      full: '9999px',
      circle: '50%',
    },
    breakpoints,
    mediaQueries,
    responsive: responsiveTheme,
    transition: 'all 0.2s ease-in-out',
    shadows: {
      sm: mode === 'dark' 
        ? '0 1px 3px rgba(0, 0, 0, 0.5)' 
        : '0 1px 3px rgba(0, 0, 0, 0.12)',
      md: mode === 'dark' 
        ? '0 4px 12px rgba(0, 0, 0, 0.4)' 
        : '0 4px 12px rgba(0, 0, 0, 0.08)',
      lg: mode === 'dark' 
        ? '0 10px 20px rgba(0, 0, 0, 0.5)' 
        : '0 10px 20px rgba(0, 0, 0, 0.1)',
      xl: mode === 'dark' 
        ? '0 20px 40px rgba(0, 0, 0, 0.6)' 
        : '0 20px 40px rgba(0, 0, 0, 0.12)',
    },
  };
};