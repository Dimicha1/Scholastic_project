/**
 * Profile Background Presets
 * 
 * Each preset has a light and dark gradient variant.
 * Stored in localStorage under "profile_background".
 */

export interface ProfileBackground {
    id: string;
    label: string;
    dark: string;
    light: string;
}

export const PROFILE_BACKGROUNDS: ProfileBackground[] = [
    {
        id: "default",
        label: "По подразбиране",
        dark: "bg-gradient-to-r from-blue-900 via-blue-800 to-indigo-900",
        light: "bg-gradient-to-r from-blue-400 via-blue-300 to-indigo-400",
    },
    {
        id: "sunset",
        label: "Залез",
        dark: "bg-gradient-to-r from-orange-900 via-rose-800 to-purple-900",
        light: "bg-gradient-to-r from-orange-300 via-rose-300 to-purple-300",
    },
    {
        id: "emerald",
        label: "Изумруд",
        dark: "bg-gradient-to-r from-emerald-900 via-teal-800 to-cyan-900",
        light: "bg-gradient-to-r from-emerald-300 via-teal-300 to-cyan-300",
    },
    {
        id: "aurora",
        label: "Аврора",
        dark: "bg-gradient-to-r from-violet-900 via-purple-800 to-fuchsia-900",
        light: "bg-gradient-to-r from-violet-300 via-purple-300 to-fuchsia-300",
    },
    {
        id: "ocean",
        label: "Океан",
        dark: "bg-gradient-to-r from-sky-900 via-cyan-800 to-blue-900",
        light: "bg-gradient-to-r from-sky-300 via-cyan-200 to-blue-300",
    },
    {
        id: "crimson",
        label: "Пурпур",
        dark: "bg-gradient-to-r from-red-900 via-rose-800 to-pink-900",
        light: "bg-gradient-to-r from-red-300 via-rose-300 to-pink-300",
    },
    {
        id: "midnight",
        label: "Полунощ",
        dark: "bg-gradient-to-r from-slate-900 via-gray-800 to-zinc-900",
        light: "bg-gradient-to-r from-slate-400 via-gray-300 to-zinc-400",
    },
    {
        id: "golden",
        label: "Златен",
        dark: "bg-gradient-to-r from-amber-900 via-yellow-800 to-orange-900",
        light: "bg-gradient-to-r from-amber-300 via-yellow-200 to-orange-300",
    },
];

const STORAGE_KEY = "profile_background";

export function getSelectedBackgroundId(): string {
    return localStorage.getItem(STORAGE_KEY) || "default";
}

export function setSelectedBackgroundId(id: string): void {
    if (id === "default") {
        localStorage.removeItem(STORAGE_KEY);
    } else {
        localStorage.setItem(STORAGE_KEY, id);
    }
}

export function getSelectedBackground(): ProfileBackground {
    const id = getSelectedBackgroundId();
    return PROFILE_BACKGROUNDS.find((bg) => bg.id === id) || PROFILE_BACKGROUNDS[0];
}

/**
 * Returns the correct gradient class based on the current theme.
 */
export function getBackgroundClass(isDark: boolean): string {
    const bg = getSelectedBackground();
    return isDark ? bg.dark : bg.light;
}
