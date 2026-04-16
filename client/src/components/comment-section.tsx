import { useState, useEffect } from "react";
import { Send, Trash2, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { useStore } from "@/lib/store";
import { apiGet, apiPost, apiDelete } from "@/lib/queryClient";

interface CommentUser {
    id: string;
    name: string;
    role: string;
}

interface Comment {
    id: string;
    postId: string;
    userId: string;
    content: string;
    createdAt: string;
    user?: CommentUser;
}

interface CommentSectionProps {
    postId: string;
}

export function CommentSection({ postId }: CommentSectionProps) {
    const { currentUser } = useStore();
    const { toast } = useToast();
    const [commentsList, setCommentsList] = useState<Comment[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [newComment, setNewComment] = useState("");
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [deletingId, setDeletingId] = useState<string | null>(null);

    // Fetch comments
    useEffect(() => {
        let cancelled = false;
        const load = async () => {
            try {
                setIsLoading(true);
                const data = await apiGet<{ comments: Comment[] }>("/api/posts/" + postId + "/comments");
                if (!cancelled) setCommentsList(data.comments || []);
            } catch (err) {
                console.error("Failed to load comments:", err);
            } finally {
                if (!cancelled) setIsLoading(false);
            }
        };
        load();
        return () => { cancelled = true; };
    }, [postId]);

    // Add comment
    const handleSubmit = async () => {
        const content = newComment.trim();
        if (!content || isSubmitting || !currentUser) return;
        setIsSubmitting(true);

        const tempId = "temp-" + Date.now();
        const optimistic: Comment = {
            id: tempId,
            postId: postId,
            userId: currentUser.id,
            content: content,
            createdAt: new Date().toISOString(),
            user: { id: currentUser.id, name: currentUser.name, role: currentUser.role },
        };
        setCommentsList((prev) => [optimistic, ...prev]);
        setNewComment("");

        try {
            const data = await apiPost<{ comment: Comment }>("/api/posts/" + postId + "/comments", { content: content });
            setCommentsList((prev) =>
                prev.map((c) => c.id === tempId ? { ...data.comment, user: optimistic.user } : c)
            );
        } catch (err) {
            setCommentsList((prev) => prev.filter((c) => c.id !== tempId));
            toast({ title: "\u0413\u0440\u0435\u0448\u043a\u0430", description: "\u041d\u0435\u0443\u0441\u043f\u0435\u0448\u043d\u043e \u0434\u043e\u0431\u0430\u0432\u044f\u043d\u0435 \u043d\u0430 \u043a\u043e\u043c\u0435\u043d\u0442\u0430\u0440", variant: "destructive" });
        } finally {
            setIsSubmitting(false);
        }
    };

    // Delete comment
    const handleDeleteComment = async (commentId: string) => {
        setDeletingId(commentId);
        try {
            await apiDelete("/api/comments/" + commentId);
            setCommentsList((prev) => prev.filter((c) => c.id !== commentId));
            toast({ title: "\u041a\u043e\u043c\u0435\u043d\u0442\u0430\u0440\u044a\u0442 \u0435 \u0438\u0437\u0442\u0440\u0438\u0442" });
        } catch (err) {
            toast({ title: "\u0413\u0440\u0435\u0448\u043a\u0430", description: "\u041d\u0435\u0443\u0441\u043f\u0435\u0448\u043d\u043e \u0438\u0437\u0442\u0440\u0438\u0432\u0430\u043d\u0435", variant: "destructive" });
        } finally {
            setDeletingId(null);
        }
    };

    const canDelete = (comment: Comment) => {
        if (!currentUser) return false;
        return comment.userId === currentUser.id || currentUser.role === "admin";
    };

    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault();
            handleSubmit();
        }
    };

    const formatDate = (dateStr: string) => {
        try {
            const d = new Date(dateStr);
            const day = d.getDate();
            const months = ["\u044f\u043d\u0443", "\u0444\u0435\u0432", "\u043c\u0430\u0440", "\u0430\u043f\u0440", "\u043c\u0430\u0439", "\u044e\u043d\u0438", "\u044e\u043b\u0438", "\u0430\u0432\u0433", "\u0441\u0435\u043f", "\u043e\u043a\u0442", "\u043d\u043e\u0435", "\u0434\u0435\u043a"];
            const month = months[d.getMonth()];
            const hours = String(d.getHours()).padStart(2, "0");
            const mins = String(d.getMinutes()).padStart(2, "0");
            return day + " " + month + ", " + hours + ":" + mins;
        } catch {
            return dateStr;
        }
    };

    const getInitial = (name: string) => {
        return name && name.length > 0 ? name.charAt(0).toUpperCase() : "?";
    };

    return (
        <div className="px-6 pb-4">
            <div className="h-px w-full bg-border mb-4" />

            {/* Add Comment Form */}
            {currentUser ? (
                <div className="flex gap-3 mb-4">
                    <div className="w-8 h-8 rounded-full bg-primary/10 text-primary flex items-center justify-center text-sm font-semibold shrink-0">
                        {getInitial(currentUser.name)}
                    </div>
                    <div className="flex-1 flex gap-2">
                        <textarea
                            value={newComment}
                            onChange={(e) => setNewComment(e.target.value)}
                            onKeyDown={handleKeyDown}
                            placeholder={"\u041d\u0430\u043f\u0438\u0448\u0435\u0442\u0435 \u043a\u043e\u043c\u0435\u043d\u0442\u0430\u0440..."}
                            rows={1}
                            className="flex-1 resize-none rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                        />
                        <Button
                            size="icon"
                            variant="ghost"
                            onClick={handleSubmit}
                            disabled={!newComment.trim() || isSubmitting}
                            className="shrink-0 text-primary hover:text-primary"
                        >
                            {isSubmitting
                                ? <Loader2 className="h-4 w-4 animate-spin" />
                                : <Send className="h-4 w-4" />
                            }
                        </Button>
                    </div>
                </div>
            ) : null}

            {/* Comments List */}
            {isLoading ? (
                <div className="flex items-center justify-center py-4">
                    <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
                    <span className="text-xs text-muted-foreground ml-2">{"\u0417\u0430\u0440\u0435\u0436\u0434\u0430\u043d\u0435..."}</span>
                </div>
            ) : commentsList.length > 0 ? (
                <div className="space-y-3">
                    {commentsList.map((comment) => {
                        const authorName = (comment.user && comment.user.name) ? comment.user.name : "\u041f\u043e\u0442\u0440\u0435\u0431\u0438\u0442\u0435\u043b";
                        return (
                            <div key={comment.id} className="flex gap-3 group">
                                <div className="w-7 h-7 rounded-full bg-muted text-muted-foreground flex items-center justify-center text-[10px] font-semibold shrink-0">
                                    {getInitial(authorName)}
                                </div>
                                <div className="flex-1 min-w-0">
                                    <div className="bg-muted/50 rounded-lg px-3 py-2">
                                        <div className="flex items-center justify-between gap-2">
                                            <span className="text-xs font-semibold">{authorName}</span>
                                            <div className="flex items-center gap-1">
                                                <span className="text-[10px] text-muted-foreground">
                                                    {formatDate(comment.createdAt)}
                                                </span>
                                                {canDelete(comment) ? (
                                                    <Button
                                                        variant="ghost"
                                                        size="icon"
                                                        className="h-5 w-5 opacity-0 group-hover:opacity-100 transition-opacity text-muted-foreground hover:text-destructive"
                                                        onClick={() => handleDeleteComment(comment.id)}
                                                        disabled={deletingId === comment.id}
                                                    >
                                                        <Trash2 className="h-3 w-3" />
                                                    </Button>
                                                ) : null}
                                            </div>
                                        </div>
                                        <p className="text-sm text-foreground/90 mt-0.5 whitespace-pre-wrap break-words">
                                            {comment.content}
                                        </p>
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </div>
            ) : (
                <p className="text-xs text-muted-foreground text-center py-2">
                    {"\u041d\u044f\u043c\u0430 \u043a\u043e\u043c\u0435\u043d\u0442\u0430\u0440\u0438. \u0411\u044a\u0434\u0435\u0442\u0435 \u043f\u044a\u0440\u0432\u0438!"}
                </p>
            )}
        </div>
    );
}
