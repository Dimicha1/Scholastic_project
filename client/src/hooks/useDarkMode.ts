/**
 * ============================================================================
 * USE DARK MODE HOOK
 * ============================================================================
 * 
 * Custom hook for managing dark/light theme with:
 * - localStorage persistence (remembers user preference)
 * - System preference detection (prefers-color-scheme)
 * - Toggles 'dark' class on <html> element
 * 
 * PRIORITY ORDER:
 * 1. User's saved preference in localStorage
 * 2. System preference (dark/light mode from OS)
 * 3. Default to light mode
 * ============================================================================
 */

import { useState, useEffect, useCallback } from 'react';

type Theme = 'light' | 'dark' | 'system';

const STORAGE_KEY = 'theme-preference';

/**
 * Get the system's preferred color scheme
 */
function getSystemTheme(): 'light' | 'dark' {
    if (typeof window === 'undefined') return 'light';
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

/**
 * Apply the theme to the document
 */
function applyTheme(theme: 'light' | 'dark') {
    const root = document.documentElement;

    if (theme === 'dark') {
        root.classList.add('dark');
    } else {
        root.classList.remove('dark');
    }
}

/**
 * Get stored theme from localStorage
 */
function getStoredTheme(): Theme | null {
    if (typeof window === 'undefined') return null;
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored === 'light' || stored === 'dark' || stored === 'system') {
        return stored;
    }
    return null;
}

/**
 * useDarkMode Hook
 * 
 * @returns {Object} - { theme, isDark, setTheme, toggleTheme }
 * 
 * EXAMPLE USAGE:
 * ```tsx
 * const { isDark, toggleTheme } = useDarkMode();
 * 
 * return (
 *   <button onClick={toggleTheme}>
 *     {isDark ? '🌙' : '☀️'}
 *   </button>
 * );
 * ```
 */
export function useDarkMode() {
    // Initialize with stored preference, system preference, or light
    const [theme, setThemeState] = useState<Theme>(() => {
        // During SSR or initial load, default to 'system'
        if (typeof window === 'undefined') return 'system';
        return getStoredTheme() || 'system';
    });

    // Calculate if dark mode is active
    const isDark = theme === 'dark' || (theme === 'system' && getSystemTheme() === 'dark');

    /**
     * Set and persist theme preference
     */
    const setTheme = useCallback((newTheme: Theme) => {
        setThemeState(newTheme);
        localStorage.setItem(STORAGE_KEY, newTheme);

        // Apply the effective theme
        if (newTheme === 'system') {
            applyTheme(getSystemTheme());
        } else {
            applyTheme(newTheme);
        }
    }, []);

    /**
     * Toggle between light and dark
     * (Ignores system - direct toggle)
     */
    const toggleTheme = useCallback(() => {
        const newTheme = isDark ? 'light' : 'dark';
        setTheme(newTheme);
    }, [isDark, setTheme]);

    // Apply theme on mount and when theme changes
    useEffect(() => {
        const effectiveTheme = theme === 'system' ? getSystemTheme() : theme;
        applyTheme(effectiveTheme);
    }, [theme]);

    // Listen for system preference changes
    useEffect(() => {
        if (theme !== 'system') return;

        const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');

        const handleChange = (e: MediaQueryListEvent) => {
            applyTheme(e.matches ? 'dark' : 'light');
        };

        mediaQuery.addEventListener('change', handleChange);
        return () => mediaQuery.removeEventListener('change', handleChange);
    }, [theme]);

    // Check for stored theme on mount
    useEffect(() => {
        const stored = getStoredTheme();
        if (stored) {
            setThemeState(stored);
        }
    }, []);

    return {
        theme,      // Current setting: 'light' | 'dark' | 'system'
        isDark,     // Effective dark mode state
        setTheme,   // Set specific theme
        toggleTheme // Quick toggle light/dark
    };
}
