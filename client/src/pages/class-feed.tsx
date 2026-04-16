/**
 * ============================================================================
 * CLASS FEED PAGE - Posts filtered by target class
 * ============================================================================
 *
 * Shows posts targeted at a specific class (e.g. /classes/12A).
 * Uses the targetClass query param on GET /api/posts.
 *
 * LAYOUT:
 * - Teachers/Admins see a two-column layout: Feed + Student Roster sidebar
 * - Students see only the feed (single column)
 * ============================================================================
 */

import { useEffect } from "react";
import { useRoute, Link } from "wouter";
import { Navbar } from "@/components/nav";
import { PostCard } from "@/components/post-card";
import { CreatePostDialog } from "@/components/create-post-dialog";
import { ClassRoster } from "@/components/class-roster";
import { useStore } from "@/lib/store";
import { Button } from "@/components/ui/button";
import { ArrowLeft, AlertCircle, Loader2, GraduationCap } from "lucide-react";
import { getToken } from "@/lib/queryClient";

export default function ClassFeedPage() {
    const [, params] = useRoute("/classes/:className");
    const className = params?.className || "";
    const { posts, isLoadingPosts, fetchPosts, currentUser } = useStore();

    const isTeacherOrAdmin =
        currentUser?.role === "teacher" || currentUser?.role === "admin";

    useEffect(() => {
        if (getToken() && className) {
            fetchPosts({ targetClass: className }).catch((err) =>
                console.error("Failed to load class posts:", err)
            );
        }
    }, [fetchPosts, className]);

    return (
        <div className="min-h-screen bg-muted/30">
            <Navbar />

            <main className="w-full max-w-6xl mx-auto py-8 px-4">
                {/* Header with back button */}
                <div className="mb-8">
                    <Link href="/classes">
                        <Button variant="ghost" className="mb-2 -ml-2">
                            <ArrowLeft className="w-4 h-4 mr-2" />
                            Всички класове
                        </Button>
                    </Link>
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                            <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center">
                                <GraduationCap className="h-5 w-5 text-primary" />
                            </div>
                            <div>
                                <h1 className="text-3xl font-bold font-serif text-primary">Клас {className}</h1>
                                <p className="text-sm text-muted-foreground">Публикации за {className}</p>
                            </div>
                        </div>
                        {currentUser && <CreatePostDialog defaultClass={className} />}
                    </div>
                </div>

                {/* Two-column layout: Feed + Sidebar (sidebar only for teachers/admins) */}
                <div
                    className={
                        isTeacherOrAdmin
                            ? "grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-8 items-start"
                            : ""
                    }
                >
                    {/* Left column — Posts Feed */}
                    <div>
                        {isLoadingPosts ? (
                            <div className="flex flex-col items-center justify-center py-12">
                                <Loader2 className="h-8 w-8 animate-spin text-primary" />
                                <p className="text-muted-foreground mt-4">Зареждане на публикации...</p>
                            </div>
                        ) : posts.length > 0 ? (
                            <div className="space-y-6">
                                {posts.map((post) => (
                                    <PostCard key={post.id} post={post} />
                                ))}
                            </div>
                        ) : (
                            <div className="flex flex-col items-center justify-center py-12 text-center text-muted-foreground w-full">
                                <AlertCircle className="h-12 w-12 mb-4 opacity-20" />
                                <h3 className="text-lg font-medium">Няма публикации за {className}</h3>
                                <p>Все още няма публикации, насочени към този клас.</p>
                            </div>
                        )}
                    </div>

                    {/* Right column — Student Roster (teachers/admins only) */}
                    {isTeacherOrAdmin && (
                        <aside className="lg:sticky lg:top-24">
                            <ClassRoster classId={className} />
                        </aside>
                    )}
                </div>
            </main>
        </div>
    );
}
