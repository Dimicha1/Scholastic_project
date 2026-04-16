/**
 * ============================================================================
 * ADMIN PANEL - Full Administration Dashboard
 * ============================================================================
 * 
 * Admin-only page with 3 tabs:
 * - Overview: Statistics cards (users, posts, pending)
 * - User Management: All registered users table
 * - Post Moderation: Approve/reject pending posts + manage all posts
 * 
 * Endpoints used:
 * - GET /api/admin/users
 * - GET /api/admin/pending-posts
 * - GET /api/posts
 * - PUT /api/posts/:id/approve
 * - DELETE /api/posts/:id
 * ============================================================================
 */

import { useEffect, useState } from "react";
import { Navbar } from "@/components/nav";
import { useStore } from "@/lib/store";
import { Button } from "@/components/ui/button";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
    CheckCircle,
    XCircle,
    Trash2,
    Loader2,
    Users,
    FileText,
    Clock,
    Shield,
    ShieldCheck,
    BarChart3,
    UserCog,
    AlertTriangle,
} from "lucide-react";
import { useLocation } from "wouter";
import { useToast } from "@/hooks/use-toast";
import { apiGet, apiPut, apiDelete } from "@/lib/queryClient";
import { UserAvatar } from "@/components/UserAvatar";
import { format } from "date-fns";
import { bg } from "date-fns/locale";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface AdminUser {
    id: string;
    name: string;
    email: string;
    role: "student" | "teacher" | "admin";
    class?: string | null;
    avatarUrl?: string | null;
    createdAt: string;
}

interface PendingPost {
    id: string;
    title: string;
    content: string;
    authorId: string;
    authorName?: string;
    author?: { id: string; name: string; role: string };
    category: string;
    createdAt: string;
    visibilityScope: string;
    targetClass?: string;
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export default function AdminPage() {
    const { posts, currentUser, approvePost, deletePost, fetchPosts, isLoadingPosts } = useStore();
    const [, setLocation] = useLocation();
    const { toast } = useToast();

    const [users, setUsers] = useState<AdminUser[]>([]);
    const [pendingPosts, setPendingPosts] = useState<PendingPost[]>([]);
    const [isLoadingUsers, setIsLoadingUsers] = useState(false);
    const [isLoadingPending, setIsLoadingPending] = useState(false);
    const [actionLoading, setActionLoading] = useState<string | null>(null);

    // -------------------------------------------------------------------------
    // Access guard — redirect non-admin users
    // -------------------------------------------------------------------------
    useEffect(() => {
        if (currentUser && currentUser.role !== "admin") {
            setLocation("/");
        }
    }, [currentUser, setLocation]);

    // -------------------------------------------------------------------------
    // Data fetching
    // -------------------------------------------------------------------------
    useEffect(() => {
        if (currentUser?.role !== "admin") return;

        const loadData = async () => {
            // Fetch users
            setIsLoadingUsers(true);
            try {
                const res = await apiGet<{ users: AdminUser[] }>("/api/admin/users");
                setUsers(res.users);
            } catch (e) {
                console.error("Failed to load users:", e);
            } finally {
                setIsLoadingUsers(false);
            }

            // Fetch pending posts
            setIsLoadingPending(true);
            try {
                const res = await apiGet<{ posts: PendingPost[] }>("/api/admin/pending-posts");
                setPendingPosts(res.posts);
            } catch (e) {
                console.error("Failed to load pending posts:", e);
            } finally {
                setIsLoadingPending(false);
            }

            // Fetch all posts (store)
            try {
                await fetchPosts();
            } catch (e) {
                console.error("Failed to fetch posts:", e);
            }
        };

        loadData();
    }, [currentUser, fetchPosts]);

    // -------------------------------------------------------------------------
    // Actions
    // -------------------------------------------------------------------------
    const handleApprove = async (postId: string, approved: boolean) => {
        setActionLoading(postId);
        try {
            await approvePost(postId, approved);
            setPendingPosts((prev) => prev.filter((p) => p.id !== postId));
            toast({
                title: approved ? "Одобрено" : "Отхвърлено",
                description: approved
                    ? "Публикацията е одобрена и е вече видима."
                    : "Публикацията е отхвърлена.",
            });
        } catch {
            toast({ title: "Грешка", description: "Неуспешна операция", variant: "destructive" });
        } finally {
            setActionLoading(null);
        }
    };

    const handleDelete = async (postId: string) => {
        setActionLoading(postId);
        try {
            await deletePost(postId);
            toast({ title: "Изтрито", description: "Публикацията е изтрита успешно" });
        } catch {
            toast({ title: "Грешка", description: "Неуспешно изтриване", variant: "destructive" });
        } finally {
            setActionLoading(null);
        }
    };

    const handlePromoteToAdmin = async (userId: string, userName: string) => {
        const confirmed = window.confirm(
            `Сигурни ли сте, че искате да дадете Администраторски права на ${userName}?`
        );
        if (!confirmed) return;

        setActionLoading(userId);
        try {
            await apiPut(`/api/admin/users/${userId}/role`, { newRole: "admin" });
            // Update local state — change role to admin so they disappear from teachers list
            setUsers((prev) =>
                prev.map((u) => (u.id === userId ? { ...u, role: "admin" as const } : u))
            );
            toast({
                title: "Успех",
                description: `${userName} вече е Администратор.`,
            });
        } catch (error: any) {
            toast({
                title: "Грешка",
                description: error.message || "Неуспешна промяна на ролята",
                variant: "destructive",
            });
        } finally {
            setActionLoading(null);
        }
    };

    const handleDeleteUser = async (userId: string, userName: string) => {
        const confirmed = window.confirm(
            `ВНИМАНИЕ: Сигурни ли сте, че искате да изтриете потребителя "${userName}" и всичките му публикации завинаги? Това действие е необратимо!`
        );
        if (!confirmed) return;

        setActionLoading(userId);
        try {
            await apiDelete(`/api/admin/users/${userId}`);
            setUsers((prev) => prev.filter((u) => u.id !== userId));
            toast({
                title: "Изтрит потребител",
                description: `${userName} и всички свързани данни бяха изтрити успешно.`,
            });
        } catch (error: any) {
            toast({
                title: "Грешка",
                description: error.message || "Неуспешно изтриване на потребителя",
                variant: "destructive",
            });
        } finally {
            setActionLoading(null);
        }
    };

    // -------------------------------------------------------------------------
    // Derived stats
    // -------------------------------------------------------------------------
    const totalUsers = users.length;
    const studentCount = users.filter((u) => u.role === "student").length;
    const teacherCount = users.filter((u) => u.role === "teacher").length;
    const adminCount = users.filter((u) => u.role === "admin").length;
    const totalPosts = posts.length;
    const pendingCount = pendingPosts.length;
    const approvedPosts = posts.filter((p) => p.isApproved).length;

    // -------------------------------------------------------------------------
    // Labels
    // -------------------------------------------------------------------------
    const roleLabels: Record<string, string> = {
        admin: "Администратор",
        teacher: "Учител",
        student: "Ученик",
    };

    const roleBadgeVariant = (role: string) => {
        switch (role) {
            case "admin": return "destructive" as const;
            case "teacher": return "default" as const;
            default: return "secondary" as const;
        }
    };

    const visibilityLabels: Record<string, string> = {
        global: "Публична",
        teachers_only: "Само учители",
        class_only: "Само клас",
    };

    // -------------------------------------------------------------------------
    // Loading state
    // -------------------------------------------------------------------------
    if (!currentUser) {
        return (
            <div className="min-h-screen flex items-center justify-center">
                <Loader2 className="h-8 w-8 animate-spin" />
            </div>
        );
    }

    if (currentUser.role !== "admin") return null;

    // -------------------------------------------------------------------------
    // Render
    // -------------------------------------------------------------------------
    return (
        <div className="min-h-screen bg-muted/30">
            <Navbar />

            <div className="container py-8 px-4 max-w-7xl mx-auto">
                {/* Header */}
                <div className="flex items-center gap-3 mb-8">
                    <div className="p-2.5 rounded-xl bg-primary/10 dark:bg-primary/20">
                        <Shield className="h-7 w-7 text-primary" />
                    </div>
                    <div>
                        <h1 className="text-3xl font-bold font-serif text-primary dark:text-slate-100">
                            Админ панел
                        </h1>
                        <p className="text-sm text-muted-foreground">
                            Управление на потребители, публикации и настройки
                        </p>
                    </div>
                </div>

                <Tabs defaultValue="overview" className="space-y-6">
                    <TabsList className="grid w-full grid-cols-4 lg:w-auto lg:inline-grid">
                        <TabsTrigger value="overview" className="gap-2">
                            <BarChart3 className="h-4 w-4" />
                            <span className="hidden sm:inline">Преглед</span>
                        </TabsTrigger>
                        <TabsTrigger value="users" className="gap-2">
                            <UserCog className="h-4 w-4" />
                            <span className="hidden sm:inline">Потребители</span>
                        </TabsTrigger>
                        <TabsTrigger value="posts" className="gap-2">
                            <FileText className="h-4 w-4" />
                            <span className="hidden sm:inline">Публикации</span>
                            {pendingCount > 0 && (
                                <Badge
                                    variant="destructive"
                                    className="ml-1 h-5 w-5 p-0 flex items-center justify-center text-[10px]"
                                >
                                    {pendingCount}
                                </Badge>
                            )}
                        </TabsTrigger>
                        <TabsTrigger value="roles" className="gap-2">
                            <ShieldCheck className="h-4 w-4" />
                            <span className="hidden sm:inline">Роли</span>
                        </TabsTrigger>
                    </TabsList>

                    {/* ================================================================
              OVERVIEW TAB
              ================================================================ */}
                    <TabsContent value="overview" className="space-y-6">
                        {/* Stat cards */}
                        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                            <Card className="border border-border/50 dark:border-slate-800">
                                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                                    <CardTitle className="text-sm font-medium">Общо потребители</CardTitle>
                                    <Users className="h-4 w-4 text-muted-foreground" />
                                </CardHeader>
                                <CardContent>
                                    <div className="text-2xl font-bold">{totalUsers}</div>
                                    <p className="text-xs text-muted-foreground mt-1">
                                        {studentCount} ученици · {teacherCount} учители · {adminCount} админи
                                    </p>
                                </CardContent>
                            </Card>

                            <Card className="border border-border/50 dark:border-slate-800">
                                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                                    <CardTitle className="text-sm font-medium">Общо публикации</CardTitle>
                                    <FileText className="h-4 w-4 text-muted-foreground" />
                                </CardHeader>
                                <CardContent>
                                    <div className="text-2xl font-bold">{totalPosts}</div>
                                    <p className="text-xs text-muted-foreground mt-1">
                                        {approvedPosts} одобрени
                                    </p>
                                </CardContent>
                            </Card>

                            <Card className="border border-border/50 dark:border-slate-800">
                                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                                    <CardTitle className="text-sm font-medium">Чакащи одобрение</CardTitle>
                                    <Clock className="h-4 w-4 text-muted-foreground" />
                                </CardHeader>
                                <CardContent>
                                    <div className="text-2xl font-bold">{pendingCount}</div>
                                    <p className="text-xs text-muted-foreground mt-1">
                                        {pendingCount > 0 ? "Изискват внимание" : "Всичко е одобрено"}
                                    </p>
                                </CardContent>
                            </Card>

                            <Card className="border border-border/50 dark:border-slate-800">
                                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                                    <CardTitle className="text-sm font-medium">Нови потребители</CardTitle>
                                    <UserCog className="h-4 w-4 text-muted-foreground" />
                                </CardHeader>
                                <CardContent>
                                    <div className="text-2xl font-bold">
                                        {users.filter((u) => {
                                            const d = new Date(u.createdAt);
                                            const now = new Date();
                                            return now.getTime() - d.getTime() < 7 * 24 * 60 * 60 * 1000;
                                        }).length}
                                    </div>
                                    <p className="text-xs text-muted-foreground mt-1">
                                        През последните 7 дни
                                    </p>
                                </CardContent>
                            </Card>
                        </div>

                        {/* Pending alert */}
                        {pendingCount > 0 && (
                            <Card className="border-orange-200 dark:border-orange-900/50 bg-orange-50/50 dark:bg-orange-950/20">
                                <CardContent className="flex items-center gap-4 py-4">
                                    <AlertTriangle className="h-5 w-5 text-orange-500 shrink-0" />
                                    <div className="flex-1">
                                        <p className="text-sm font-medium">
                                            Имате {pendingCount} публикации, чакащи одобрение
                                        </p>
                                        <p className="text-xs text-muted-foreground">
                                            Отидете в раздел "Публикации", за да ги прегледате.
                                        </p>
                                    </div>
                                </CardContent>
                            </Card>
                        )}

                        {/* Recent users */}
                        <Card className="border border-border/50 dark:border-slate-800">
                            <CardHeader>
                                <CardTitle className="text-lg">Последни регистрации</CardTitle>
                                <CardDescription>Най-новите потребители в системата</CardDescription>
                            </CardHeader>
                            <CardContent>
                                {isLoadingUsers ? (
                                    <div className="flex justify-center py-8">
                                        <Loader2 className="h-6 w-6 animate-spin" />
                                    </div>
                                ) : (
                                    <Table>
                                        <TableHeader>
                                            <TableRow>
                                                <TableHead>Име</TableHead>
                                                <TableHead>Имейл</TableHead>
                                                <TableHead>Роля</TableHead>
                                                <TableHead>Регистриран</TableHead>
                                            </TableRow>
                                        </TableHeader>
                                        <TableBody>
                                            {[...users]
                                                .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
                                                .slice(0, 5)
                                                .map((user) => (
                                                    <TableRow key={user.id}>
                                                        <TableCell className="font-medium">{user.name}</TableCell>
                                                        <TableCell className="text-muted-foreground">{user.email}</TableCell>
                                                        <TableCell>
                                                            <Badge variant={roleBadgeVariant(user.role)}>
                                                                {roleLabels[user.role] || user.role}
                                                            </Badge>
                                                        </TableCell>
                                                        <TableCell className="text-muted-foreground">
                                                            {format(new Date(user.createdAt), "d MMM yyyy", { locale: bg })}
                                                        </TableCell>
                                                    </TableRow>
                                                ))}
                                        </TableBody>
                                    </Table>
                                )}
                            </CardContent>
                        </Card>
                    </TabsContent>

                    {/* ================================================================
              USERS TAB
              ================================================================ */}
                    <TabsContent value="users">
                        <Card className="border border-border/50 dark:border-slate-800">
                            <CardHeader>
                                <div className="flex items-center justify-between">
                                    <div>
                                        <CardTitle className="flex items-center gap-2">
                                            <Users className="h-5 w-5" />
                                            Всички потребители
                                        </CardTitle>
                                        <CardDescription className="mt-1">
                                            {totalUsers} регистрирани потребители
                                        </CardDescription>
                                    </div>
                                </div>
                            </CardHeader>
                            <CardContent>
                                {isLoadingUsers ? (
                                    <div className="flex justify-center py-8">
                                        <Loader2 className="h-6 w-6 animate-spin" />
                                    </div>
                                ) : users.length === 0 ? (
                                    <div className="text-center py-8 text-muted-foreground">
                                        <Users className="h-12 w-12 mx-auto mb-4 opacity-20" />
                                        <p>Няма регистрирани потребители</p>
                                    </div>
                                ) : (
                                    <div className="overflow-x-auto">
                                        <Table>
                                            <TableHeader>
                                                <TableRow>
                                                    <TableHead>Име</TableHead>
                                                    <TableHead>Имейл</TableHead>
                                                    <TableHead>Роля</TableHead>
                                                    <TableHead>Клас</TableHead>
                                                    <TableHead>Регистриран на</TableHead>
                                                    <TableHead className="text-right">Действия</TableHead>
                                                </TableRow>
                                            </TableHeader>
                                            <TableBody>
                                                {users.map((user) => (
                                                    <TableRow key={user.id}>
                                                        <TableCell className="font-medium">{user.name}</TableCell>
                                                        <TableCell className="text-muted-foreground">{user.email}</TableCell>
                                                        <TableCell>
                                                            <Badge variant={roleBadgeVariant(user.role)}>
                                                                {roleLabels[user.role] || user.role}
                                                            </Badge>
                                                        </TableCell>
                                                        <TableCell>
                                                            {user.class ? (
                                                                <Badge variant="outline">{user.class}</Badge>
                                                            ) : (
                                                                <span className="text-muted-foreground text-xs">—</span>
                                                            )}
                                                        </TableCell>
                                                        <TableCell className="text-muted-foreground">
                                                            {format(new Date(user.createdAt), "d MMM yyyy, HH:mm", { locale: bg })}
                                                        </TableCell>
                                                        <TableCell className="text-right">
                                                            {user.id !== currentUser?.id && (
                                                                <Button
                                                                    size="sm"
                                                                    variant="ghost"
                                                                    className="text-red-500 hover:text-red-600 hover:bg-red-500/10 p-2 rounded"
                                                                    onClick={() => handleDeleteUser(user.id, user.name)}
                                                                    disabled={actionLoading === user.id}
                                                                    title="Изтрий потребител"
                                                                >
                                                                    {actionLoading === user.id ? (
                                                                        <Loader2 className="h-4 w-4 animate-spin" />
                                                                    ) : (
                                                                        <Trash2 className="h-4 w-4" />
                                                                    )}
                                                                </Button>
                                                            )}
                                                        </TableCell>
                                                    </TableRow>
                                                ))}
                                            </TableBody>
                                        </Table>
                                    </div>
                                )}
                            </CardContent>
                        </Card>
                    </TabsContent>

                    {/* ================================================================
              POSTS TAB
              ================================================================ */}
                    <TabsContent value="posts" className="space-y-6">
                        {/* Pending Posts */}
                        <Card className="border border-border/50 dark:border-slate-800">
                            <CardHeader>
                                <CardTitle className="flex items-center gap-2">
                                    <Clock className="h-5 w-5" />
                                    Чакащи одобрение
                                    {pendingCount > 0 && (
                                        <Badge variant="destructive" className="ml-2">
                                            {pendingCount}
                                        </Badge>
                                    )}
                                </CardTitle>
                                <CardDescription>Публикации, които чакат вашето одобрение</CardDescription>
                            </CardHeader>
                            <CardContent>
                                {isLoadingPending ? (
                                    <div className="flex justify-center py-8">
                                        <Loader2 className="h-6 w-6 animate-spin" />
                                    </div>
                                ) : pendingPosts.length === 0 ? (
                                    <div className="text-center py-8 text-muted-foreground">
                                        <CheckCircle className="h-12 w-12 mx-auto mb-4 opacity-20" />
                                        <p>Няма публикации за одобрение</p>
                                    </div>
                                ) : (
                                    <Table>
                                        <TableHeader>
                                            <TableRow>
                                                <TableHead>Заглавие</TableHead>
                                                <TableHead>Автор</TableHead>
                                                <TableHead>Категория</TableHead>
                                                <TableHead>Видимост</TableHead>
                                                <TableHead>Дата</TableHead>
                                                <TableHead className="text-right">Действия</TableHead>
                                            </TableRow>
                                        </TableHeader>
                                        <TableBody>
                                            {pendingPosts.map((post) => (
                                                <TableRow key={post.id}>
                                                    <TableCell className="font-medium max-w-[200px] truncate">
                                                        {post.title}
                                                    </TableCell>
                                                    <TableCell>
                                                        {post.author?.name || post.authorName || "Неизвестен"}
                                                    </TableCell>
                                                    <TableCell>
                                                        <Badge variant="outline">{post.category}</Badge>
                                                    </TableCell>
                                                    <TableCell>
                                                        <Badge variant="secondary" className="text-[10px]">
                                                            {visibilityLabels[post.visibilityScope] || post.visibilityScope}
                                                        </Badge>
                                                    </TableCell>
                                                    <TableCell className="text-muted-foreground">
                                                        {format(new Date(post.createdAt), "d MMM yyyy", { locale: bg })}
                                                    </TableCell>
                                                    <TableCell className="text-right space-x-2">
                                                        <Button
                                                            size="sm"
                                                            variant="outline"
                                                            className="text-green-600 hover:text-green-700 hover:bg-green-50 dark:hover:bg-green-950/30"
                                                            onClick={() => handleApprove(post.id, true)}
                                                            disabled={actionLoading === post.id}
                                                        >
                                                            {actionLoading === post.id ? (
                                                                <Loader2 className="h-4 w-4 animate-spin" />
                                                            ) : (
                                                                <>
                                                                    <CheckCircle className="h-4 w-4 mr-1" />
                                                                    Одобри
                                                                </>
                                                            )}
                                                        </Button>
                                                        <Button
                                                            size="sm"
                                                            variant="outline"
                                                            className="text-red-600 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-950/30"
                                                            onClick={() => handleApprove(post.id, false)}
                                                            disabled={actionLoading === post.id}
                                                        >
                                                            <XCircle className="h-4 w-4 mr-1" />
                                                            Отхвърли
                                                        </Button>
                                                    </TableCell>
                                                </TableRow>
                                            ))}
                                        </TableBody>
                                    </Table>
                                )}
                            </CardContent>
                        </Card>

                        {/* All Posts */}
                        <Card className="border border-border/50 dark:border-slate-800">
                            <CardHeader>
                                <CardTitle className="flex items-center gap-2">
                                    <FileText className="h-5 w-5" />
                                    Всички публикации
                                </CardTitle>
                                <CardDescription>{totalPosts} публикации в системата</CardDescription>
                            </CardHeader>
                            <CardContent>
                                {isLoadingPosts ? (
                                    <div className="flex justify-center py-8">
                                        <Loader2 className="h-6 w-6 animate-spin" />
                                    </div>
                                ) : posts.length === 0 ? (
                                    <div className="text-center py-8 text-muted-foreground">
                                        <FileText className="h-12 w-12 mx-auto mb-4 opacity-20" />
                                        <p>Няма публикации</p>
                                    </div>
                                ) : (
                                    <div className="overflow-x-auto">
                                        <Table>
                                            <TableHeader>
                                                <TableRow>
                                                    <TableHead>Заглавие</TableHead>
                                                    <TableHead>Автор</TableHead>
                                                    <TableHead>Категория</TableHead>
                                                    <TableHead>Видимост</TableHead>
                                                    <TableHead>Статус</TableHead>
                                                    <TableHead>Дата</TableHead>
                                                    <TableHead className="text-right">Действия</TableHead>
                                                </TableRow>
                                            </TableHeader>
                                            <TableBody>
                                                {posts.map((post) => (
                                                    <TableRow key={post.id}>
                                                        <TableCell className="font-medium max-w-[200px] truncate">
                                                            {post.title}
                                                        </TableCell>
                                                        <TableCell>{post.authorName || "Неизвестен"}</TableCell>
                                                        <TableCell>
                                                            <Badge variant="outline">{post.category}</Badge>
                                                        </TableCell>
                                                        <TableCell>
                                                            <Badge variant="secondary" className="text-[10px]">
                                                                {visibilityLabels[post.visibilityScope] || post.visibilityScope}
                                                            </Badge>
                                                        </TableCell>
                                                        <TableCell>
                                                            <Badge variant={post.isApproved ? "default" : "secondary"}>
                                                                {post.isApproved ? "Одобрен" : "Чакащ"}
                                                            </Badge>
                                                        </TableCell>
                                                        <TableCell className="text-muted-foreground">
                                                            {format(new Date(post.createdAt), "d MMM yyyy", { locale: bg })}
                                                        </TableCell>
                                                        <TableCell className="text-right space-x-2">
                                                            {!post.isApproved && (
                                                                <Button
                                                                    size="sm"
                                                                    variant="outline"
                                                                    className="text-green-600"
                                                                    onClick={() => handleApprove(post.id, true)}
                                                                    disabled={actionLoading === post.id}
                                                                >
                                                                    <CheckCircle className="h-4 w-4" />
                                                                </Button>
                                                            )}
                                                            <Button
                                                                size="sm"
                                                                variant="destructive"
                                                                onClick={() => handleDelete(post.id)}
                                                                disabled={actionLoading === post.id}
                                                            >
                                                                {actionLoading === post.id ? (
                                                                    <Loader2 className="h-4 w-4 animate-spin" />
                                                                ) : (
                                                                    <Trash2 className="h-4 w-4" />
                                                                )}
                                                            </Button>
                                                        </TableCell>
                                                    </TableRow>
                                                ))}
                                            </TableBody>
                                        </Table>
                                    </div>
                                )}
                            </CardContent>
                        </Card>
                    </TabsContent>

                    {/* ================================================================
              ROLES TAB
              ================================================================ */}
                    <TabsContent value="roles" className="space-y-6">
                        <Card className="border border-border/50 dark:border-slate-800">
                            <CardHeader>
                                <CardTitle className="flex items-center gap-2">
                                    <ShieldCheck className="h-5 w-5" />
                                    Управление на роли
                                </CardTitle>
                                <CardDescription>
                                    Направете учител Администратор. Само учители могат да бъдат повишени.
                                </CardDescription>
                            </CardHeader>
                            <CardContent>
                                {isLoadingUsers ? (
                                    <div className="flex justify-center py-8">
                                        <Loader2 className="h-6 w-6 animate-spin" />
                                    </div>
                                ) : users.filter((u) => u.role === "teacher").length === 0 ? (
                                    <div className="text-center py-8 text-muted-foreground">
                                        <Users className="h-12 w-12 mx-auto mb-4 opacity-20" />
                                        <p>Няма учители за повишаване</p>
                                    </div>
                                ) : (
                                    <div className="overflow-x-auto">
                                        <Table>
                                            <TableHeader>
                                                <TableRow>
                                                    <TableHead className="w-[48px]"></TableHead>
                                                    <TableHead>Име</TableHead>
                                                    <TableHead>Имейл</TableHead>
                                                    <TableHead>Роля</TableHead>
                                                    <TableHead className="text-right">Действие</TableHead>
                                                </TableRow>
                                            </TableHeader>
                                            <TableBody>
                                                {users
                                                    .filter((u) => u.role === "teacher")
                                                    .map((teacher) => (
                                                        <TableRow key={teacher.id}>
                                                            <TableCell>
                                                                <UserAvatar
                                                                    name={teacher.name}
                                                                    image={teacher.avatarUrl || undefined}
                                                                    size="sm"
                                                                />
                                                            </TableCell>
                                                            <TableCell className="font-medium">
                                                                {teacher.name}
                                                            </TableCell>
                                                            <TableCell className="text-muted-foreground">
                                                                {teacher.email}
                                                            </TableCell>
                                                            <TableCell>
                                                                <Badge variant="default">
                                                                    {roleLabels[teacher.role]}
                                                                </Badge>
                                                            </TableCell>
                                                            <TableCell className="text-right">
                                                                <Button
                                                                    size="sm"
                                                                    className="gap-1.5"
                                                                    onClick={() =>
                                                                        handlePromoteToAdmin(teacher.id, teacher.name)
                                                                    }
                                                                    disabled={actionLoading === teacher.id}
                                                                >
                                                                    {actionLoading === teacher.id ? (
                                                                        <Loader2 className="h-4 w-4 animate-spin" />
                                                                    ) : (
                                                                        <>
                                                                            <ShieldCheck className="h-4 w-4" />
                                                                            Направи Администратор
                                                                        </>
                                                                    )}
                                                                </Button>
                                                            </TableCell>
                                                        </TableRow>
                                                    ))}
                                            </TableBody>
                                        </Table>
                                    </div>
                                )}
                            </CardContent>
                        </Card>
                    </TabsContent>
                </Tabs>
            </div>
        </div>
    );
}
