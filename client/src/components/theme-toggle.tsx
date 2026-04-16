/**
 * ============================================================================
 * THEME TOGGLE BUTTON COMPONENT
 * ============================================================================
 * 
 * A beautiful toggle button for switching between light and dark themes.
 * Uses Sun/Moon icons with smooth animations.
 * ============================================================================
 */

import { useDarkMode } from '@/hooks/useDarkMode';
import { Button } from '@/components/ui/button';
import { Sun, Moon, Monitor } from 'lucide-react';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

/**
 * Simple toggle button (light/dark only)
 */
export function ThemeToggle() {
    const { isDark, toggleTheme } = useDarkMode();

    return (
        <Button
            variant="ghost"
            size="icon"
            onClick={toggleTheme}
            className="h-9 w-9 rounded-full transition-all duration-300 hover:scale-110 hover:bg-accent/50"
            title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
        >
            {isDark ? (
                <Moon className="h-5 w-5 text-yellow-300 transition-transform duration-300" />
            ) : (
                <Sun className="h-5 w-5 text-amber-500 transition-transform duration-300" />
            )}
            <span className="sr-only">Toggle theme</span>
        </Button>
    );
}

/**
 * Dropdown toggle with system option
 */
export function ThemeToggleDropdown() {
    const { theme, isDark, setTheme } = useDarkMode();

    return (
        <DropdownMenu>
            <DropdownMenuTrigger asChild>
                <Button
                    variant="ghost"
                    size="icon"
                    className="h-9 w-9 rounded-full transition-all duration-300 hover:scale-110 hover:bg-accent/50"
                >
                    {isDark ? (
                        <Moon className="h-5 w-5 text-yellow-300" />
                    ) : (
                        <Sun className="h-5 w-5 text-amber-500" />
                    )}
                    <span className="sr-only">Toggle theme</span>
                </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
                <DropdownMenuItem
                    onClick={() => setTheme('light')}
                    className={theme === 'light' ? 'bg-accent' : ''}
                >
                    <Sun className="mr-2 h-4 w-4" />
                    <span>Light</span>
                </DropdownMenuItem>
                <DropdownMenuItem
                    onClick={() => setTheme('dark')}
                    className={theme === 'dark' ? 'bg-accent' : ''}
                >
                    <Moon className="mr-2 h-4 w-4" />
                    <span>Dark</span>
                </DropdownMenuItem>
                <DropdownMenuItem
                    onClick={() => setTheme('system')}
                    className={theme === 'system' ? 'bg-accent' : ''}
                >
                    <Monitor className="mr-2 h-4 w-4" />
                    <span>System</span>
                </DropdownMenuItem>
            </DropdownMenuContent>
        </DropdownMenu>
    );
}
