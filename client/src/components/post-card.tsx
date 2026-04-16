/**
 * ============================================================================
 * POST CARD COMPONENT
 * ============================================================================
 * 
 * Displays a single post with:
 * - Author info and avatar
 * - Category badge
 * - Content and image
 * - Tags
 * - Like/Comment/Share actions
 * 
 * Now connected to real API for likes and delete actions.
 * ============================================================================
 */

import { useState } from "react";
import { CommentSection } from "@/components/comment-section";
import { format } from "date-fns";
import { bg } from "date-fns/locale";
import {
  Heart,
  MessageCircle,
  MoreVertical,
  Calendar,
  Tag as TagIcon,
  Eye,
  Users,
  Lock,
  FileText,
  Download,
  Trash2,
  X
} from "lucide-react";
import { Post, useStore } from "@/lib/store";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
} from "@/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { motion } from "framer-motion";
import { useToast } from "@/hooks/use-toast";
import { EditPostModal } from "@/components/edit-post-modal";

/**
 * RBAC helper: determines if the current user can delete a given post.
 * Mirrors the backend authorization logic exactly.
 */
function canDeletePost(
  currentUser: { id: string; role: string } | null,
  postAuthorId: string,
  postAuthorRole?: string
): boolean {
  if (!currentUser) return false;
  if (currentUser.role === 'admin') return true;           // Admin → any post
  if (currentUser.id === postAuthorId) return true;        // Owner → own post
  if (currentUser.role === 'teacher' && postAuthorRole === 'student') return true; // Teacher → student's post
  return false;
}

interface PostCardProps {
  post: Post;
  expanded?: boolean;
}

export function PostCard({ post, expanded = false }: PostCardProps) {
  const { toggleLike, currentUser, deletePost } = useStore();
  const { toast } = useToast();
  const [isLiking, setIsLiking] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [showDeleteAlert, setShowDeleteAlert] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showComments, setShowComments] = useState(false);
  const [showLightbox, setShowLightbox] = useState(false);

  // Parse tags if they're a string (from backend JSON)
  const tags = Array.isArray(post.tags)
    ? post.tags
    : (typeof post.tags === 'string' ? JSON.parse(post.tags || '[]') : []);

  const categoryColors: Record<string, string> = {
    'announcement': 'bg-indigo-100 text-indigo-800 dark:bg-indigo-900 dark:text-indigo-300',
    'event': 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300',
    'news': 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300',
    'urgent': 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300',
    'general': 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-300',
  };

  // Visibility icon
  const VisibilityIcon = post.visibilityScope === 'global'
    ? Eye
    : post.visibilityScope === 'teachers_only'
      ? Lock
      : Users;

  const visibilityLabel = post.visibilityScope === 'global'
    ? 'Публична'
    : post.visibilityScope === 'teachers_only'
      ? 'Само учители'
      : `Клас ${post.targetClass}`;

  /**
   * Handle like button click
   * Calls POST /api/posts/:id/like
   */
  const handleLike = async () => {
    if (!currentUser || isLiking) return;

    setIsLiking(true);
    try {
      await toggleLike(post.id);
    } catch (error) {
      toast({
        title: "Грешка",
        description: "Неуспешно харесване",
        variant: "destructive",
      });
    } finally {
      setIsLiking(false);
    }
  };

  /**
   * Handle delete button click
   * Calls DELETE /api/posts/:id
   */
  const handleDelete = async () => {
    if (isDeleting) return;

    setIsDeleting(true);
    try {
      await deletePost(post.id);
      toast({
        title: "Изтрито",
        description: "Публикацията е изтрита успешно",
      });
    } catch (error) {
      toast({
        title: "Грешка",
        description: "Неуспешно изтриване",
        variant: "destructive",
      });
    } finally {
      setIsDeleting(false);
      setShowDeleteAlert(false);
    }
  };

  // Get author name - use currentUser data for own posts (always fresh after profile edits)
  const isOwnPost = currentUser && post.authorId === currentUser.id;
  const authorName = isOwnPost ? currentUser.name : (post.authorName || "Потребител");
  const authorAvatar = isOwnPost ? currentUser.avatarUrl : post.authorAvatarUrl;
  const authorInitial = authorName.charAt(0).toUpperCase();

  return (
    <motion.div
      id={`post-${post.id}`}
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
    >
      <Card className="overflow-hidden border border-border/50 dark:border-slate-800 shadow-sm dark:shadow-black/20 hover:shadow-md dark:hover:border-slate-600 transition-all duration-200">
        <CardHeader className="flex flex-row items-start justify-between space-y-0 pb-2">
          <div className="flex items-center gap-3">
            <Avatar className="h-10 w-10 border-2 border-background">
              {authorAvatar ? (
                <AvatarImage src={authorAvatar} alt={authorName} />
              ) : null}
              <AvatarFallback className="bg-gradient-to-br from-primary to-primary/70 text-primary-foreground font-semibold text-sm">
                {authorInitial}
              </AvatarFallback>
            </Avatar>
            <div className="flex flex-col">
              <p className="text-sm font-semibold leading-none">{authorName}</p>
              <div className="flex items-center gap-2 text-xs text-muted-foreground mt-1">
                <span className="flex items-center gap-1">
                  <Calendar className="h-3 w-3" />
                  {format(new Date(post.createdAt), "d MMMM yyyy", { locale: bg })}
                </span>
                <span>•</span>
                <Badge variant="secondary" className={`text-[10px] px-1.5 py-0 h-5 border-none ${categoryColors[post.category] || categoryColors['General']}`}>
                  {post.category}
                </Badge>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Visibility badge */}
            <Badge variant="outline" className="text-[10px] gap-1">
              <VisibilityIcon className="h-3 w-3" />
              {visibilityLabel}
            </Badge>

            {/* Approval status for pending posts */}
            {!post.isApproved && (
              <Badge variant="secondary" className="text-[10px] bg-amber-100 text-amber-800">
                Чакащ одобрение
              </Badge>
            )}

            {/* Actions menu */}
            {canDeletePost(currentUser, post.authorId, post.authorRole) && (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="icon" className="h-8 w-8">
                    <MoreVertical className="h-4 w-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem onClick={() => setShowEditModal(true)}>
                    Редактирай
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    className="text-destructive focus:text-destructive"
                    onClick={() => setShowDeleteAlert(true)}
                    disabled={isDeleting}
                  >
                    Изтрий
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            )}

            {/* Delete Confirmation Dialog */}
            <AlertDialog open={showDeleteAlert} onOpenChange={setShowDeleteAlert}>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Сигурни ли сте?</AlertDialogTitle>
                  <AlertDialogDescription>
                    Това действие е необратимо. Публикацията ще бъде изтрита завинаги.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Отказ</AlertDialogCancel>
                  <AlertDialogAction
                    onClick={handleDelete}
                    className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                    disabled={isDeleting}
                  >
                    {isDeleting ? "Изтриване..." : "Изтрий"}
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </div>
        </CardHeader>

        <CardContent className="space-y-4">
          <div className="space-y-2">
            <h3 className="font-serif text-xl font-bold tracking-tight text-primary dark:text-slate-100">
              {post.title}
            </h3>
            {post.fileUrl && (
              post.fileUrl.toLowerCase().endsWith('.pdf') ? (
                <a
                  href={post.fileUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-3 p-3 mt-2 border border-border/50 dark:border-slate-700 rounded-lg bg-muted/30 hover:bg-muted/50 transition-colors group/dl"
                >
                  <div className="h-10 w-10 rounded-md bg-red-500/10 dark:bg-red-500/20 flex items-center justify-center shrink-0">
                    <FileText className="h-5 w-5 text-red-500" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">Прикачен документ</p>
                    <p className="text-xs text-muted-foreground">PDF файл</p>
                  </div>
                  <Download className="h-4 w-4 text-muted-foreground group-hover/dl:text-primary transition-colors" />
                </a>
              ) : (
                <div
                  className="relative aspect-video w-full overflow-hidden rounded-md mt-2 cursor-pointer group/img"
                  onClick={() => setShowLightbox(true)}
                >
                  <img
                    src={post.fileUrl}
                    alt={post.title}
                    className="object-cover w-full h-full group-hover/img:scale-105 transition-transform duration-500"
                  />
                </div>
              )
            )}
            <p className={`text-muted-foreground leading-relaxed ${!expanded && 'line-clamp-3'}`}>
              {post.content}
            </p>
          </div>

          {tags.length > 0 && (
            <div className="flex flex-wrap gap-2 pt-2">
              {tags.map((tag: string) => (
                <span key={tag} className="inline-flex items-center text-xs text-muted-foreground bg-muted/50 px-2 py-1 rounded-md">
                  <TagIcon className="h-3 w-3 mr-1 opacity-50" />
                  {tag}
                </span>
              ))}
            </div>
          )}
        </CardContent>

        <CardFooter className="border-t border-border/50 dark:border-slate-800 bg-muted/20 px-6 py-3">
          <div className="flex w-full items-center justify-between">
            <div className="flex items-center gap-4">
              <Button
                variant="ghost"
                size="sm"
                className={`gap-2 hover:text-red-500 ${post.isLikedByUser ? 'text-red-500' : 'text-muted-foreground'}`}
                onClick={handleLike}
                disabled={isLiking || !currentUser}
              >
                <Heart className={`h-4 w-4 ${post.isLikedByUser ? 'fill-current' : ''}`} />
                <span className="text-xs font-medium">{post.likeCount || 0}</span>
              </Button>

              <Button
                variant="ghost"
                size="sm"
                className={`gap-2 hover:text-primary ${showComments ? 'text-primary' : 'text-muted-foreground'}`}
                onClick={() => setShowComments(!showComments)}
              >
                <MessageCircle className={`h-4 w-4 ${showComments ? 'fill-current' : ''}`} />
                <span className="text-xs font-medium">Коментари</span>
                {(post.commentCount ?? 0) > 0 && (
                  <span className="text-xs font-medium">{post.commentCount}</span>
                )}
              </Button>
            </div>

            {canDeletePost(currentUser, post.authorId, post.authorRole) && (
              <Button
                variant="ghost"
                size="sm"
                className="text-muted-foreground hover:text-destructive"
                onClick={() => setShowDeleteAlert(true)}
                disabled={isDeleting}
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            )}
          </div>
        </CardFooter>

        {/* Comment Section (toggled) */}
        {showComments && <CommentSection postId={post.id} />}
      </Card>

      {/* Edit Modal */}
      {showEditModal && (
        <EditPostModal
          post={post}
          isOpen={showEditModal}
          onClose={() => setShowEditModal(false)}
        />
      )}

      {/* Image Lightbox */}
      {showLightbox && post.fileUrl && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm animate-in fade-in duration-200"
          onClick={() => setShowLightbox(false)}
          onKeyDown={(e) => { if (e.key === 'Escape') setShowLightbox(false); }}
        >
          <button
            className="absolute top-4 right-4 text-white/80 hover:text-white transition-colors z-10"
            onClick={() => setShowLightbox(false)}
            aria-label="Затвори"
          >
            <X className="h-8 w-8" />
          </button>
          <img
            src={post.fileUrl}
            alt={post.title}
            className="max-h-[90vh] max-w-[90vw] object-contain rounded-lg shadow-2xl animate-in zoom-in-95 duration-200"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}
    </motion.div>
  );
}
