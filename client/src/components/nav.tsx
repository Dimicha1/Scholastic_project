/**
 * ============================================================================
 * NAVIGATION BAR COMPONENT
 * ============================================================================
 * 
 * Top navigation with:
 * - Logo and brand
 * - Navigation links
 * - Search input
 * - User menu with profile, dashboard, logout
 * 
 * Now connected to real user state from Zustand store.
 * ============================================================================
 */

import { useEffect, useState } from "react";
import { Link, useLocation } from "wouter";
import { useStore, type AdvancedFilters } from "@/lib/store";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Menu, Search, LogOut, LayoutDashboard, User, Shield, SlidersHorizontal } from "lucide-react";
import { clearToken, getToken, apiGet } from "@/lib/queryClient";
import { ThemeToggleDropdown } from "@/components/theme-toggle";

export function Navbar() {
  const [location, setLocation] = useLocation();
  const { currentUser, setCurrentUser, reset, fetchPosts, searchQuery, setSearchQuery, filters, setFilters, clearFilters } = useStore();

  // Local state for the filter popover fields (only committed on "Apply")
  const [localSort, setLocalSort] = useState<string>(filters.sort || '');
  const [localCategory, setLocalCategory] = useState<string>(filters.category || '');
  const [localAuthor, setLocalAuthor] = useState<string>(filters.author || '');
  const [localKeyword, setLocalKeyword] = useState<string>(filters.keyword || '');
  const [localDateFrom, setLocalDateFrom] = useState<string>(filters.dateFrom || '');
  const [localDateTo, setLocalDateTo] = useState<string>(filters.dateTo || '');
  const [filterOpen, setFilterOpen] = useState(false);

  // Count active filters for badge
  const activeFilterCount = [
    filters.sort, filters.category, filters.author,
    filters.keyword, filters.dateFrom, filters.dateTo,
  ].filter(Boolean).length;

  const handleApplyFilters = () => {
    const newFilters: AdvancedFilters = {};
    if (localSort) newFilters.sort = localSort as 'newest' | 'oldest';
    if (localCategory) newFilters.category = localCategory;
    if (localAuthor.trim()) newFilters.author = localAuthor.trim();
    if (localKeyword.trim()) newFilters.keyword = localKeyword.trim();
    if (localDateFrom) newFilters.dateFrom = localDateFrom;
    if (localDateTo) newFilters.dateTo = localDateTo;
    setFilters(newFilters);
    setFilterOpen(false);
  };

  const handleClearFilters = () => {
    setLocalSort('');
    setLocalCategory('');
    setLocalAuthor('');
    setLocalKeyword('');
    setLocalDateFrom('');
    setLocalDateTo('');
    clearFilters();
    setFilterOpen(false);
  };

  /**
   * Load user from token on mount
   * If we have a token but no user in store, fetch user info
   */
  useEffect(() => {
    const loadUser = async () => {
      const token = getToken();
      if (token && !currentUser) {
        try {
          const response = await apiGet<{
            user: {
              id: string;
              name: string;
              email: string;
              role: "student" | "teacher" | "admin";
              class?: string;
              avatarUrl?: string | null;
            };
          }>("/api/auth/me");
          setCurrentUser(response.user);
        } catch {
          // Token invalid, clear it
          clearToken();
        }
      }
    };
    loadUser();
  }, [currentUser, setCurrentUser]);

  /**
   * Handle logout
   * Clears token and store, redirects to auth
   */
  const handleLogout = () => {
    clearToken();
    reset();
    setLocation('/auth');
  };

  // Role labels in Bulgarian
  const roleLabels = {
    admin: 'Администратор',
    teacher: 'Учител',
    student: 'Ученик',
  };

  // Shared input class for the filter popover
  const filterInputClass = "flex h-8 w-full rounded-md border border-input bg-background px-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring";

  return (
    <nav className="sticky top-0 z-50 w-full border-b dark:border-slate-800 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="container flex h-16 items-center px-4">
        <div className="mr-4 hidden md:flex">
          <Link href="/" className="mr-6 flex items-center space-x-2">
            <span className="h-8 w-8 rounded-lg bg-primary flex items-center justify-center text-primary-foreground font-serif font-bold text-xl">
              S
            </span>
            <span className="hidden font-serif font-bold text-xl text-primary dark:text-slate-100 sm:inline-block">
              Scholastic
            </span>
          </Link>
          <nav className="flex items-center space-x-6 text-sm font-medium">
            <Link href="/" className={location === '/' ? "text-foreground" : "text-foreground/60 transition-colors hover:text-foreground"}>
              Новини
            </Link>
            <Link href="/events" className={location === '/events' ? "text-foreground" : "text-foreground/60 transition-colors hover:text-foreground"}>
              Събития
            </Link>
            <Link href="/classes" className={location.startsWith('/classes') ? "text-foreground" : "text-foreground/60 transition-colors hover:text-foreground"}>
              Класове
            </Link>
            {currentUser?.role === 'admin' && (
              <Link href="/admin" className={location.startsWith('/admin') ? "text-foreground flex items-center gap-1" : "text-foreground/60 transition-colors hover:text-foreground flex items-center gap-1"}>
                <Shield className="h-4 w-4" />
                Админ панел
              </Link>
            )}
          </nav>
        </div>

        <div className="flex flex-1 items-center justify-between space-x-2 md:justify-end">
          <div className="w-full flex-1 md:w-auto md:flex-none">
            <div className="relative flex items-center">
              <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground pointer-events-none" />
              <input
                placeholder="Търсене..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="flex h-9 w-full rounded-md border border-input dark:border-slate-700 bg-background dark:bg-slate-900 pl-8 pr-9 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 md:w-[200px] lg:w-[300px]"
              />

              {/* Advanced Filter Popover Trigger */}
              <Popover open={filterOpen} onOpenChange={setFilterOpen}>
                <PopoverTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="absolute right-0.5 top-1/2 -translate-y-1/2 h-7 w-7 text-muted-foreground hover:text-foreground hover:bg-transparent"
                    title="Разширено търсене"
                  >
                    <SlidersHorizontal className="h-4 w-4" />
                    {activeFilterCount > 0 && (
                      <span className="absolute -top-0.5 -right-0.5 flex h-3.5 w-3.5 items-center justify-center rounded-full bg-primary text-[9px] font-bold text-primary-foreground">
                        {activeFilterCount}
                      </span>
                    )}
                  </Button>
                </PopoverTrigger>
                <PopoverContent
                  align="end"
                  sideOffset={8}
                  className="w-80 rounded-xl border border-border bg-popover p-4 shadow-2xl"
                >
                  <div className="space-y-4">
                    <h4 className="text-sm font-semibold text-popover-foreground tracking-wide">Разширено търсене</h4>

                    {/* Sort */}
                    <div className="space-y-1.5">
                      <label className="text-xs font-medium text-muted-foreground">Сортиране</label>
                      <select
                        value={localSort}
                        onChange={(e) => setLocalSort(e.target.value)}
                        className={filterInputClass}
                      >
                        <option value="">По подразбиране</option>
                        <option value="newest">Най-нови</option>
                        <option value="oldest">Най-стари</option>
                      </select>
                    </div>

                    {/* Category */}
                    <div className="space-y-1.5">
                      <label className="text-xs font-medium text-muted-foreground">Категория</label>
                      <select
                        value={localCategory}
                        onChange={(e) => setLocalCategory(e.target.value)}
                        className={filterInputClass}
                      >
                        <option value="">Всички</option>
                        <option value="announcement">Обявление</option>
                        <option value="event">Събитие</option>
                        <option value="news">Новини</option>
                        <option value="urgent">Спешно</option>
                        <option value="upcoming">Предстоящи</option>
                        <option value="general">Общи</option>
                      </select>
                    </div>

                    {/* Author */}
                    <div className="space-y-1.5">
                      <label className="text-xs font-medium text-muted-foreground">Автор</label>
                      <input
                        type="text"
                        placeholder="Име на автор..."
                        value={localAuthor}
                        onChange={(e) => setLocalAuthor(e.target.value)}
                        className={filterInputClass}
                      />
                    </div>

                    {/* Keywords / Tags */}
                    <div className="space-y-1.5">
                      <label className="text-xs font-medium text-muted-foreground">Тагове (ключови думи)</label>
                      <input
                        type="text"
                        placeholder="напр. изпит, проект..."
                        value={localKeyword}
                        onChange={(e) => setLocalKeyword(e.target.value)}
                        className={filterInputClass}
                      />
                    </div>

                    {/* Date Range */}
                    <div className="space-y-1.5">
                      <label className="text-xs font-medium text-muted-foreground">Дата</label>
                      <div className="flex items-center gap-2">
                        <div className="flex-1">
                          <input
                            type="date"
                            value={localDateFrom}
                            onChange={(e) => setLocalDateFrom(e.target.value)}
                            className={filterInputClass + " text-xs"}
                            placeholder="От"
                          />
                        </div>
                        <span className="text-xs text-muted-foreground">—</span>
                        <div className="flex-1">
                          <input
                            type="date"
                            value={localDateTo}
                            onChange={(e) => setLocalDateTo(e.target.value)}
                            className={filterInputClass + " text-xs"}
                            placeholder="До"
                          />
                        </div>
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="flex items-center justify-between pt-2 border-t border-border">
                      <button
                        type="button"
                        onClick={handleClearFilters}
                        className="text-xs text-muted-foreground hover:text-foreground transition-colors"
                      >
                        Изчисти
                      </button>
                      <Button
                        size="sm"
                        onClick={handleApplyFilters}
                        className="h-8 px-4 text-xs font-semibold"
                      >
                        Приложи
                      </Button>
                    </div>
                  </div>
                </PopoverContent>
              </Popover>
            </div>
          </div>

          {currentUser ? (
            <div className="flex items-center gap-2">
              <ThemeToggleDropdown />

              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" className="relative h-8 w-8 rounded-full">
                    <Avatar className="h-8 w-8">
                      {currentUser.avatarUrl ? (
                        <AvatarImage
                          src={currentUser.avatarUrl}
                          alt={currentUser.name || 'User'}
                        />
                      ) : null}
                      <AvatarFallback className="bg-gradient-to-br from-primary to-primary/70 text-primary-foreground font-semibold text-xs">
                        {(currentUser.name || 'U').substring(0, 2).toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent className="w-56" align="end" forceMount>
                  <div className="flex items-center justify-start gap-2 p-2">
                    <div className="flex flex-col space-y-1 leading-none">
                      <p className="font-medium">{currentUser.name || 'User'}</p>
                      <p className="text-xs leading-none text-muted-foreground">
                        {currentUser.email || ''}
                      </p>
                      <div className="flex items-center gap-2 mt-1">
                        <Badge variant="secondary" className="text-[10px]">
                          {roleLabels[currentUser.role]}
                        </Badge>
                        {currentUser.class && (
                          <Badge variant="outline" className="text-[10px]">
                            {currentUser.class}
                          </Badge>
                        )}
                      </div>
                    </div>
                  </div>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={() => setLocation('/profile')}>
                    <User className="mr-2 h-4 w-4" />
                    <span>Профил</span>
                  </DropdownMenuItem>
                  {(currentUser.role === 'admin' || currentUser.role === 'teacher') && (
                    <DropdownMenuItem onClick={() => setLocation('/dashboard')}>
                      <LayoutDashboard className="mr-2 h-4 w-4" />
                      <span>Управление</span>
                    </DropdownMenuItem>
                  )}
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={handleLogout} className="text-destructive focus:text-destructive">
                    <LogOut className="mr-2 h-4 w-4" />
                    <span>Изход</span>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <ThemeToggleDropdown />
              <Button onClick={() => setLocation('/auth')}>
                Вход
              </Button>
            </div>
          )}
        </div>
      </div>
    </nav>
  );
}
