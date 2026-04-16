/**
 * ============================================================================
 * EVENTS PAGE - Displays school events
 * ============================================================================
 */

import { useEffect } from "react";
import { Navbar } from "@/components/nav";
import { Card, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { CalendarDays, Loader2 } from "lucide-react";
import { useStore } from "@/lib/store";
import { PostCard } from "@/components/post-card";

export default function EventsPage() {
    const { posts, isLoadingPosts, fetchPosts, searchQuery } = useStore();

    // Fetch only events on mount and when search query changes
    useEffect(() => {
        const loadPosts = () => {
            fetchPosts({ category: 'event', search: searchQuery });
        };
        const timer = setTimeout(loadPosts, searchQuery ? 300 : 0);
        return () => clearTimeout(timer);
    }, [fetchPosts, searchQuery]);

    return (
        <div className="min-h-screen bg-muted/30">
            <Navbar />

            <main className="max-w-5xl mx-auto py-8 px-4">
                {/* Header */}
                <div className="flex items-center gap-3 mb-8">
                    <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center">
                        <CalendarDays className="h-5 w-5 text-primary" />
                    </div>
                    <div>
                        <h1 className="text-3xl font-bold font-serif text-primary">Събития</h1>
                        <p className="text-sm text-muted-foreground">Предстоящи училищни събития</p>
                    </div>
                </div>

                {isLoadingPosts ? (
                    <div className="flex flex-col items-center justify-center py-12">
                        <Loader2 className="h-8 w-8 animate-spin text-primary" />
                        <p className="text-muted-foreground mt-4">Зареждане на събития...</p>
                    </div>
                ) : posts.length > 0 ? (
                    <div className="space-y-6">
                        {posts.map(post => (
                            <PostCard key={post.id} post={post} />
                        ))}
                    </div>
                ) : (
                    <Card className="border-none shadow-sm bg-card/50 backdrop-blur-sm">
                        <CardHeader>
                            <CardTitle className="text-lg">Няма предстоящи събития</CardTitle>
                            <CardDescription>Все още няма добавени събития.</CardDescription>
                        </CardHeader>
                    </Card>
                )}
            </main>
        </div>
    );
}
