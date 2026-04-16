/**
 * ============================================================================
 * HOME PAGE - Posts Feed
 * ============================================================================
 * 
 * Main page displaying posts from the backend.
 * 
 * IMPORTANT FOR EXAM DEFENSE:
 * - Posts are fetched from GET /api/posts
 * - The BACKEND handles all visibility filtering based on user role
 * - Frontend just displays what the server returns
 * - No need for complex client-side filtering logic
 * ============================================================================
 */

import { useEffect, useState } from "react";
import { Navbar } from "@/components/nav";
import { PostCard } from "@/components/post-card";
import { CreatePostDialog } from "@/components/create-post-dialog";
import { useStore, Post } from "@/lib/store";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Calendar as CalendarIcon, Filter, Trophy, AlertCircle, Loader2, ChevronDown } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getToken, apiGet } from "@/lib/queryClient";
import { useLocation } from "wouter";

export default function HomePage() {
  const [, setLocation] = useLocation();
  const { posts, isLoadingPosts, fetchPosts, currentUser, searchQuery, filters } = useStore();
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [urgentPosts, setUrgentPosts] = useState<Post[]>([]);
  const [showAllUrgent, setShowAllUrgent] = useState(false);
  const [upcomingPosts, setUpcomingPosts] = useState<Post[]>([]);
  const [showAllUpcoming, setShowAllUpcoming] = useState(false);

  // Redirect to login page if user is not authenticated
  useEffect(() => {
    if (!getToken()) {
      setLocation("/auth");
    }
  }, [setLocation]);

  // Fetch posts on mount and when category, search, or advanced filters change
  useEffect(() => {
    const loadPosts = async () => {
      try {
        const apiFilters: { category?: string; search?: string } = {};
        // Sidebar category OR popover category (popover takes priority if set)
        if (filters.category) {
          apiFilters.category = filters.category;
        } else if (selectedCategory) {
          apiFilters.category = selectedCategory;
        }
        if (searchQuery.trim()) apiFilters.search = searchQuery.trim();
        await fetchPosts(Object.keys(apiFilters).length > 0 ? apiFilters : undefined);
      } catch (error) {
        console.error("Failed to load posts:", error);
      }
    };

    // Only fetch if we have a token (user is logged in)
    if (getToken()) {
      // Debounce search queries
      const timer = setTimeout(loadPosts, searchQuery ? 300 : 0);
      return () => clearTimeout(timer);
    }
  }, [fetchPosts, selectedCategory, searchQuery, filters]);

  // Fetch urgent posts separately (independent of category filter)
  useEffect(() => {
    if (getToken()) {
      apiGet<{ posts: Post[] }>('/api/posts?category=urgent')
        .then(data => setUrgentPosts(data.posts || []))
        .catch(err => console.error('Failed to fetch urgent posts:', err));
    }
  }, [posts]); // Re-fetch when posts change (create/delete updates)

  // Fetch upcoming posts separately (independent of category filter)
  useEffect(() => {
    if (getToken()) {
      apiGet<{ posts: Post[] }>('/api/posts?category=upcoming')
        .then(data => setUpcomingPosts(data.posts || []))
        .catch(err => console.error('Failed to fetch upcoming posts:', err));
    }
  }, [posts]);

  const categories = ["announcement", "event", "news", "urgent", "upcoming", "general"];

  return (
    <div className="min-h-screen bg-muted/30">
      <Navbar />

      <main className="container grid grid-cols-1 md:grid-cols-4 gap-6 py-8 px-4">
        {/* Left Sidebar - Filters & Info */}
        <div className="hidden md:flex flex-col gap-6 sticky top-24 h-fit">
          <Card className="border border-border/50 dark:border-slate-800 shadow-sm dark:shadow-black/20 bg-card/50 backdrop-blur-sm">
            <CardHeader className="pb-3">
              <CardTitle className="text-lg flex items-center gap-2">
                <Filter className="h-4 w-4" />
                Филтри
              </CardTitle>
            </CardHeader>
            <CardContent className="grid gap-2">
              <Button
                variant={selectedCategory === null ? "secondary" : "ghost"}
                className={`justify-start font-normal ${selectedCategory === null
                  ? 'dark:bg-blue-500/10 dark:text-blue-400 dark:border-l-2 dark:border-l-blue-400'
                  : 'dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white'
                  }`}
                onClick={() => setSelectedCategory(null)}
              >
                Всички
              </Button>
              {categories.map(category => (
                <Button
                  key={category}
                  variant={selectedCategory === category ? "secondary" : "ghost"}
                  className={`justify-start font-normal ${selectedCategory === category
                    ? 'dark:bg-blue-500/10 dark:text-blue-400 dark:border-l-2 dark:border-l-blue-400'
                    : 'dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white'
                    }`}
                  onClick={() => setSelectedCategory(category)}
                >
                  {category === "announcement" ? "Обявление" :
                    category === "event" ? "Събитие" :
                      category === "news" ? "Новини" :
                        category === "urgent" ? "Спешно" :
                          category === "upcoming" ? "Предстоящи" : "Общи"}
                </Button>
              ))}
            </CardContent>
          </Card>

          <Card className="border border-border/50 dark:border-slate-800 shadow-sm dark:shadow-black/20 bg-accent/10 dark:bg-indigo-500/10">
            <CardHeader className="pb-3">
              <CardTitle className="text-lg flex items-center gap-2 text-accent-foreground dark:text-slate-100">
                <Trophy className="h-4 w-4" />
                Предстоящи
              </CardTitle>
            </CardHeader>
            <CardContent>
              {upcomingPosts.length > 0 ? (() => {
                const monthNames = ['Яну', 'Фев', 'Мар', 'Апр', 'Май', 'Юни', 'Юли', 'Авг', 'Сеп', 'Окт', 'Ное', 'Дек'];

                const renderItem = (uPost: Post) => {
                  const date = uPost.eventDate ? new Date(uPost.eventDate) : null;
                  const monthLabel = date ? monthNames[date.getMonth()] : null;
                  const dayLabel = date ? date.getDate() : null;
                  const details = [uPost.eventTime ? `${uPost.eventTime} ч.` : null, uPost.eventPlace].filter(Boolean).join(' • ');

                  return (
                    <div
                      className="flex gap-3 items-start cursor-pointer group"
                      onClick={() => {
                        const el = document.getElementById(`post-${uPost.id}`);
                        if (el) {
                          el.scrollIntoView({ behavior: 'smooth', block: 'center' });
                          el.classList.add('ring-2', 'ring-primary', 'rounded-lg');
                          setTimeout(() => el.classList.remove('ring-2', 'ring-primary', 'rounded-lg'), 2000);
                        }
                      }}
                    >
                      {date && (
                        <div className="bg-background rounded-md p-2 text-center min-w-[3rem] shadow-sm">
                          <div className="text-xs font-bold text-muted-foreground uppercase">{monthLabel}</div>
                          <div className="text-lg font-bold text-primary">{dayLabel}</div>
                        </div>
                      )}
                      <div>
                        <h4 className="text-sm font-medium leading-tight group-hover:underline">{uPost.title}</h4>
                        {details && <p className="text-xs text-muted-foreground mt-1">{details}</p>}
                      </div>
                    </div>
                  );
                };

                return (
                  <>
                    <div className="space-y-4">
                      {upcomingPosts.slice(0, 3).map((uPost, idx) => (
                        <div key={uPost.id}>
                          {idx > 0 && <Separator className="mb-4" />}
                          {renderItem(uPost)}
                        </div>
                      ))}
                    </div>

                    {/* Overflow section with smooth animated reveal */}
                    {upcomingPosts.length > 3 && (
                      <>
                        <div
                          className="overflow-hidden transition-all duration-300 ease-in-out"
                          style={{
                            maxHeight: showAllUpcoming ? `${(upcomingPosts.length - 3) * 90}px` : '0px',
                            opacity: showAllUpcoming ? 1 : 0,
                          }}
                        >
                          <div className="space-y-4 pt-4">
                            {upcomingPosts.slice(3).map((uPost) => (
                              <div key={uPost.id}>
                                <Separator className="mb-4" />
                                {renderItem(uPost)}
                              </div>
                            ))}
                          </div>
                        </div>

                        {/* Sleek chevron toggle */}
                        <div className="flex justify-center pt-2">
                          <button
                            onClick={() => setShowAllUpcoming(!showAllUpcoming)}
                            className="p-1 rounded-full text-muted-foreground hover:text-primary hover:bg-muted/50 transition-all duration-200"
                            title={showAllUpcoming ? 'Скрий' : `Покажи още ${upcomingPosts.length - 3}`}
                          >
                            <ChevronDown
                              className={`h-5 w-5 transition-transform duration-300 ${showAllUpcoming ? 'rotate-180' : ''}`}
                            />
                          </button>
                        </div>
                      </>
                    )}
                  </>
                );
              })() : (
                <p className="text-sm text-muted-foreground">Няма предстоящи публикации</p>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Main Feed */}
        <div className="md:col-span-2 space-y-6">
          <div className="flex items-center justify-between">
            <h1 className="text-3xl font-bold font-serif text-primary dark:text-slate-100">Новини & Събития</h1>
            {currentUser && <CreatePostDialog />}
          </div>

          {isLoadingPosts ? (
            <div className="flex flex-col items-center justify-center py-12">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
              <p className="text-muted-foreground mt-4">Зареждане на публикации...</p>
            </div>
          ) : posts.length > 0 ? (
            <div className="space-y-6">
              {posts.map(post => (
                <PostCard key={post.id} post={post} />
              ))}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center py-12 text-center text-muted-foreground">
              <AlertCircle className="h-12 w-12 mb-4 opacity-20" />
              <h3 className="text-lg font-medium">Няма намерени публикации</h3>
              <p>
                {currentUser
                  ? "Опитайте да промените филтрите или проверете по-късно."
                  : "Влезте в системата, за да видите публикациите."}
              </p>
            </div>
          )}
        </div>

        {/* Right Sidebar - Important (Urgent Posts) */}
        <div className="hidden md:flex flex-col gap-6 sticky top-24 h-fit">
          <Card className="border border-border/50 dark:border-slate-800 shadow-sm dark:shadow-black/20 bg-card/50 backdrop-blur-sm">
            <CardHeader className="pb-3">
              <CardTitle className="text-lg flex items-center gap-2">
                <AlertCircle className="h-4 w-4 text-destructive" />
                Важно
              </CardTitle>
            </CardHeader>
            <CardContent>
              {urgentPosts.length > 0 ? (
                <>
                  <ul className="space-y-3">
                    {urgentPosts.slice(0, 3).map((uPost, idx) => (
                      <li key={uPost.id}>
                        {idx > 0 && <Separator className="mb-3" />}
                        <div
                          className="text-sm cursor-pointer group"
                          onClick={() => {
                            const el = document.getElementById(`post-${uPost.id}`);
                            if (el) {
                              el.scrollIntoView({ behavior: 'smooth', block: 'center' });
                              el.classList.add('ring-2', 'ring-primary', 'rounded-lg');
                              setTimeout(() => el.classList.remove('ring-2', 'ring-primary', 'rounded-lg'), 2000);
                            }
                          }}
                        >
                          <span className="font-semibold block text-primary leading-tight group-hover:underline">{uPost.title}</span>
                          <span className="text-muted-foreground text-xs line-clamp-2">
                            {uPost.content}
                          </span>
                        </div>
                      </li>
                    ))}
                  </ul>

                  {/* Overflow section with smooth animated reveal */}
                  {urgentPosts.length > 3 && (
                    <>
                      <div
                        className="overflow-hidden transition-all duration-300 ease-in-out"
                        style={{
                          maxHeight: showAllUrgent ? `${(urgentPosts.length - 3) * 80}px` : '0px',
                          opacity: showAllUrgent ? 1 : 0,
                        }}
                      >
                        <ul className="space-y-3 pt-3">
                          {urgentPosts.slice(3).map((uPost) => (
                            <li key={uPost.id}>
                              <Separator className="mb-3" />
                              <div
                                className="text-sm cursor-pointer group"
                                onClick={() => {
                                  const el = document.getElementById(`post-${uPost.id}`);
                                  if (el) {
                                    el.scrollIntoView({ behavior: 'smooth', block: 'center' });
                                    el.classList.add('ring-2', 'ring-primary', 'rounded-lg');
                                    setTimeout(() => el.classList.remove('ring-2', 'ring-primary', 'rounded-lg'), 2000);
                                  }
                                }}
                              >
                                <span className="font-semibold block text-primary leading-tight group-hover:underline">{uPost.title}</span>
                                <span className="text-muted-foreground text-xs line-clamp-2">
                                  {uPost.content}
                                </span>
                              </div>
                            </li>
                          ))}
                        </ul>
                      </div>

                      {/* Sleek chevron toggle */}
                      <div className="flex justify-center pt-2">
                        <button
                          onClick={() => setShowAllUrgent(!showAllUrgent)}
                          className="p-1 rounded-full text-muted-foreground hover:text-primary hover:bg-muted/50 transition-all duration-200"
                          title={showAllUrgent ? 'Скрий' : `Покажи още ${urgentPosts.length - 3}`}
                        >
                          <ChevronDown
                            className={`h-5 w-5 transition-transform duration-300 ${showAllUrgent ? 'rotate-180' : ''}`}
                          />
                        </button>
                      </div>
                    </>
                  )}
                </>
              ) : (
                <p className="text-sm text-muted-foreground">Няма спешни публикации</p>
              )}
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}
