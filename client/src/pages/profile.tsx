/**
 * ============================================================================
 * PROFILE PAGE — Modern Social Media Layout
 * ============================================================================
 *
 * Twitter/GitHub-style profile with:
 * - Hero banner with overlapping avatar
 * - Name, role badge, and action bar
 * - Two-column layout: About (1/3) + Activity Feed (2/3)
 * - Activity feed uses the real PostCard component
 * ============================================================================
 */

import { useState, useEffect, useCallback } from "react";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
    LogOut,
    FileText,
    Mail,
    GraduationCap,
    CalendarDays,
    Pencil,
    ArrowLeft,
    Sparkles,
} from "lucide-react";
import { apiGet, clearToken, getToken } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useDarkMode } from "@/hooks/useDarkMode";
import { useStore, type Post } from "@/lib/store";
import { UserAvatar } from "@/components/UserAvatar";
import { PostCard } from "@/components/post-card";
import { Navbar } from "@/components/nav";
import { EditProfileDialog } from "@/components/edit-profile-dialog";
import { getBackgroundClass } from "@/lib/profile-backgrounds";

// Types
interface UserData {
    id: string;
    name: string;
    email: string;
    role: "student" | "teacher" | "admin";
    class?: string | null;
    avatarUrl?: string | null;
    createdAt: string;
}

interface ApiPostData {
    id: string;
    title: string;
    content: string;
    authorId: string;
    category: string;
    tags: string[];
    fileUrl?: string;
    visibilityScope: string;
    targetClass?: string;
    validUntil?: string;
    isApproved: boolean;
    eventDate?: string;
    eventTime?: string;
    eventPlace?: string;
    createdAt: string;
    updatedAt: string;
    likeCount: number;
    commentCount: number;
    isLikedByUser: boolean;
    author?: {
        id: string;
        name: string;
        role: string;
        avatarUrl?: string | null;
    };
}

export default function ProfilePage() {
    const [, setLocation] = useLocation();
    const { toast } = useToast();
    const { setCurrentUser, currentUser } = useStore();

    const [user, setUser] = useState<UserData | null>(null);
    const [posts, setPosts] = useState<Post[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const { isDark } = useDarkMode();
    const [bgVersion, setBgVersion] = useState(0);

    // Get the current banner gradient class (reactive to theme and background changes)
    const bannerBg = getBackgroundClass(isDark);
    // Force re-render when background changes in the dialog
    const handleBackgroundChange = useCallback(() => setBgVersion((v) => v + 1), []);

    // Protected route: redirect to login if no token
    useEffect(() => {
        const token = getToken();
        if (!token) {
            setLocation("/auth");
            return;
        }

        async function fetchData() {
            try {
                setIsLoading(true);

                // Fetch user info from /api/auth/me
                const userResponse = await apiGet<{ user: UserData }>("/api/auth/me");
                setUser(userResponse.user);

                // Fetch user's posts from /api/posts/my-posts
                const postsResponse = await apiGet<{ posts: ApiPostData[] }>("/api/posts/my-posts");

                // Map API response to store Post type for PostCard compatibility
                const mappedPosts: Post[] = postsResponse.posts.map((p) => ({
                    ...p,
                    authorName: p.author?.name || userResponse.user.name,
                    authorRole: p.author?.role || userResponse.user.role,
                    authorAvatarUrl: p.author?.avatarUrl || userResponse.user.avatarUrl,
                    category: p.category as Post["category"],
                    visibilityScope: p.visibilityScope as Post["visibilityScope"],
                }));

                setPosts(mappedPosts);
            } catch (err: any) {
                const message = err.message || "Failed to load profile";
                if (
                    message.includes("401") ||
                    message.includes("DOCTYPE") ||
                    message.includes("Unexpected token")
                ) {
                    clearToken();
                    setCurrentUser(null);
                    setLocation("/auth");
                    return;
                }
                setError(message);
            } finally {
                setIsLoading(false);
            }
        }

        fetchData();
    }, [setLocation, setCurrentUser]);

    // Sync local user state when store's currentUser updates (e.g., after profile edit)
    useEffect(() => {
        if (currentUser && user) {
            setUser((prev) =>
                prev
                    ? {
                        ...prev,
                        name: currentUser.name,
                        avatarUrl: currentUser.avatarUrl || null,
                    }
                    : prev
            );
        }
    }, [currentUser?.name, currentUser?.avatarUrl]);

    // Handle logout
    const handleLogout = () => {
        clearToken();
        setCurrentUser(null);
        toast({
            title: "Logged out",
            description: "You have been successfully logged out.",
        });
        setLocation("/auth");
    };

    // Role badge styling
    const getRoleBadgeClass = (role: string) => {
        switch (role) {
            case "student":
                return "bg-blue-500/20 text-blue-400 border-blue-500/30";
            case "teacher":
                return "bg-purple-500/20 text-purple-400 border-purple-500/30";
            case "admin":
                return "bg-red-500/20 text-red-400 border-red-500/30";
            default:
                return "";
        }
    };

    const getRoleLabel = (role: string) => {
        switch (role) {
            case "admin":
                return "Администратор";
            case "teacher":
                return "Учител";
            case "student":
            default:
                return "Ученик";
        }
    };

    const formatDate = (dateString: string) => {
        return new Date(dateString).toLocaleDateString("bg-BG", {
            year: "numeric",
            month: "long",
            day: "numeric",
        });
    };

    // Loading state
    if (isLoading) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-background">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
            </div>
        );
    }

    // Error state
    if (error) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-background">
                <div className="max-w-md bg-card border border-border rounded-xl p-6">
                    <p className="text-destructive text-center">{error}</p>
                    <Button
                        onClick={() => window.location.reload()}
                        className="w-full mt-4"
                    >
                        Опитай отново
                    </Button>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-background pb-12">
            <Navbar />
            <div className="max-w-5xl mx-auto px-4">
                {/* Back button */}
                <div className="pt-4 pb-2">
                    <Button
                        variant="ghost"
                        className="text-muted-foreground hover:text-foreground hover:bg-muted/50 -ml-2"
                        onClick={() => setLocation("/")}
                    >
                        <ArrowLeft className="w-4 h-4 mr-2" />
                        Назад
                    </Button>
                </div>

                {/* ============================================================
            HERO SECTION — Banner + Overlapping Avatar
            ============================================================ */}
                <div className="relative">
                    {/* Cover Banner */}
                    <div key={bgVersion} className={`h-48 md:h-56 rounded-t-2xl ${bannerBg} overflow-hidden relative transition-colors duration-500`}>
                        {/* Subtle pattern overlay */}
                        <div className="absolute inset-0 opacity-10">
                            <div className="absolute inset-0" style={{
                                backgroundImage: `radial-gradient(circle at 25% 25%, rgba(59, 130, 246, 0.3) 0%, transparent 50%),
                                  radial-gradient(circle at 75% 75%, rgba(99, 102, 241, 0.2) 0%, transparent 50%)`
                            }} />
                        </div>
                        {/* Decorative sparkle */}
                        <Sparkles className="absolute top-6 right-8 w-6 h-6 text-blue-400/20" />
                    </div>

                    {/* Avatar + Name + Actions row */}
                    <div className="relative bg-card border-x border-b border-border rounded-b-2xl px-6 pb-6">
                        {/* Avatar overlapping the banner */}
                        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
                            <div className="flex flex-col sm:flex-row sm:items-end gap-4">
                                <div className="-mt-16 relative">
                                    <UserAvatar
                                        name={user?.name || "?"}
                                        image={user?.avatarUrl}
                                        size="2xl"
                                        className="border-4 border-background shadow-xl shadow-black/20"
                                    />
                                </div>

                                {/* Name + Badge */}
                                <div className="pb-1">
                                    <h1 className="text-2xl font-bold text-foreground">{user?.name}</h1>
                                    <Badge
                                        variant="outline"
                                        className={`mt-1 text-xs font-medium ${getRoleBadgeClass(user?.role || "student")}`}
                                    >
                                        {getRoleLabel(user?.role || "student")}
                                    </Badge>
                                </div>
                            </div>

                            {/* Action Buttons */}
                            <div className="flex items-center gap-3 pb-1">
                                <EditProfileDialog onBackgroundChange={handleBackgroundChange}>
                                    <Button
                                        className="bg-secondary hover:bg-secondary/80 text-secondary-foreground border border-border transition-colors"
                                    >
                                        <Pencil className="w-4 h-4 mr-2" />
                                        Редактирай
                                    </Button>
                                </EditProfileDialog>
                                <Button
                                    variant="outline"
                                    className="border border-red-500/50 text-red-500 bg-transparent hover:bg-red-500/10 transition-colors"
                                    onClick={handleLogout}
                                >
                                    <LogOut className="w-4 h-4 mr-2" />
                                    Изход
                                </Button>
                            </div>
                        </div>
                    </div>
                </div>

                {/* ============================================================
            MAIN CONTENT — 2-Column Grid
            ============================================================ */}
                <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-6">

                    {/* ========== Left Column (1/3) — About / Details ========== */}
                    <div className="md:col-span-1">
                        <div className="bg-card/50 border border-border rounded-xl p-5 space-y-5">
                            <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">
                                За Мен
                            </h2>

                            {/* Email */}
                            <div className="flex items-center gap-3">
                                <Mail className="w-4 h-4 text-muted-foreground shrink-0" />
                                <div className="min-w-0">
                                    <p className="text-xs text-muted-foreground">Имейл</p>
                                    <p className="text-sm text-foreground truncate">{user?.email}</p>
                                </div>
                            </div>

                            {/* Class — only for students */}
                            {user?.role === "student" && user?.class && (
                                <div className="flex items-center gap-3">
                                    <GraduationCap className="w-4 h-4 text-muted-foreground shrink-0" />
                                    <div>
                                        <p className="text-xs text-muted-foreground">Клас</p>
                                        <p className="text-sm text-foreground">{user.class}</p>
                                    </div>
                                </div>
                            )}

                            {/* Member since */}
                            <div className="flex items-center gap-3">
                                <CalendarDays className="w-4 h-4 text-muted-foreground shrink-0" />
                                <div>
                                    <p className="text-xs text-muted-foreground">Член от</p>
                                    <p className="text-sm text-foreground">
                                        {user?.createdAt ? formatDate(user.createdAt) : "N/A"}
                                    </p>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* ========== Right Column (2/3) — Activity Feed ========== */}
                    <div className="md:col-span-2">
                        {/* Section header */}
                        <div className="flex items-center gap-3 mb-4">
                            <FileText className="w-5 h-5 text-muted-foreground" />
                            <h2 className="text-lg font-semibold text-foreground">Моята Активност</h2>
                            <Badge
                                variant="outline"
                                className="text-xs bg-muted/50 text-muted-foreground border-border"
                            >
                                {posts.length}
                            </Badge>
                        </div>

                        {posts.length === 0 ? (
                            /* Empty state */
                            <div className="bg-card/50 border border-border rounded-xl py-16 text-center">
                                <FileText className="w-12 h-12 mx-auto mb-4 text-muted-foreground/30" />
                                <p className="text-lg text-muted-foreground">Няма скорошна активност</p>
                                <p className="text-sm text-muted-foreground/60 mt-1">
                                    Създайте първата си публикация от началната страница.
                                </p>
                                <Button
                                    variant="outline"
                                    className="mt-6"
                                    onClick={() => setLocation("/")}
                                >
                                    Към началната страница
                                </Button>
                            </div>
                        ) : (
                            /* Posts rendered with the real PostCard component */
                            <div className="space-y-4">
                                {posts.map((post) => (
                                    <PostCard key={post.id} post={post} />
                                ))}
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}
