/**
 * ============================================================================
 * ADMIN DASHBOARD - Post Management
 * ============================================================================
 * 
 * Dashboard for teachers and admins to manage posts:
 * - View all posts with status
 * - Approve/Reject pending posts (Admin only)
 * - Delete posts
 * 
 * Fetches data from:
 * - GET /api/posts (all visible posts)
 * - GET /api/admin/pending-posts (for admins)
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
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { CheckCircle, XCircle, Trash2, Loader2, Eye, Clock } from "lucide-react";
import { useLocation } from "wouter";
import { useToast } from "@/hooks/use-toast";
import { apiGet } from "@/lib/queryClient";
import { format } from "date-fns";
import { bg } from "date-fns/locale";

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
}

export default function DashboardPage() {
  const { posts, currentUser, approvePost, deletePost, fetchPosts, isLoadingPosts } = useStore();
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [pendingPosts, setPendingPosts] = useState<PendingPost[]>([]);
  const [isLoadingPending, setIsLoadingPending] = useState(false);
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  // Redirect if not authorized
  useEffect(() => {
    if (currentUser && currentUser.role !== 'admin' && currentUser.role !== 'teacher') {
      setLocation('/');
    }
  }, [currentUser, setLocation]);

  // Fetch posts on mount
  useEffect(() => {
    if (currentUser) {
      fetchPosts();
    }
  }, [currentUser, fetchPosts]);

  // Fetch pending posts for admin
  useEffect(() => {
    const loadPendingPosts = async () => {
      if (currentUser?.role !== 'admin') return;

      setIsLoadingPending(true);
      try {
        const response = await apiGet<{ posts: PendingPost[] }>('/api/admin/pending-posts');
        setPendingPosts(response.posts);
      } catch (error) {
        console.error('Failed to load pending posts:', error);
      } finally {
        setIsLoadingPending(false);
      }
    };

    loadPendingPosts();
  }, [currentUser]);

  if (!currentUser) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  /**
   * Handle approve/reject button click
   */
  const handleApprove = async (postId: string, approved: boolean) => {
    setActionLoading(postId);
    try {
      await approvePost(postId, approved);
      // Remove from pending list
      setPendingPosts(prev => prev.filter(p => p.id !== postId));
      toast({
        title: approved ? "Одобрено" : "Отхвърлено",
        description: approved
          ? "Публикацията е одобрена и е вече видима."
          : "Публикацията е отхвърлена.",
      });
    } catch (error) {
      toast({
        title: "Грешка",
        description: "Неуспешна операция",
        variant: "destructive",
      });
    } finally {
      setActionLoading(null);
    }
  };

  /**
   * Handle delete button click
   */
  const handleDelete = async (postId: string) => {
    setActionLoading(postId);
    try {
      await deletePost(postId);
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
      setActionLoading(null);
    }
  };

  // Visibility labels
  const visibilityLabels: Record<string, string> = {
    global: 'Публична',
    teachers_only: 'Само учители',
    class_only: 'Само клас',
  };

  return (
    <div className="min-h-screen bg-muted/30">
      <Navbar />
      <div className="container py-8 px-4">
        <h1 className="text-3xl font-bold font-serif text-primary mb-6">Управление на Публикации</h1>

        <Tabs defaultValue={currentUser.role === 'admin' ? 'pending' : 'all'} className="space-y-6">
          <TabsList>
            {currentUser.role === 'admin' && (
              <TabsTrigger value="pending" className="gap-2">
                <Clock className="h-4 w-4" />
                Чакащи одобрение
                {pendingPosts.length > 0 && (
                  <Badge variant="destructive" className="ml-1 h-5 w-5 p-0 flex items-center justify-center text-[10px]">
                    {pendingPosts.length}
                  </Badge>
                )}
              </TabsTrigger>
            )}
            <TabsTrigger value="all" className="gap-2">
              <Eye className="h-4 w-4" />
              Всички Публикации
            </TabsTrigger>
          </TabsList>

          {/* Pending Posts Tab (Admin Only) */}
          {currentUser.role === 'admin' && (
            <TabsContent value="pending">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Clock className="h-5 w-5" />
                    Публикации за одобрение
                  </CardTitle>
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
                          <TableHead>Дата</TableHead>
                          <TableHead className="text-right">Действия</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {pendingPosts.map((post) => (
                          <TableRow key={post.id}>
                            <TableCell className="font-medium">{post.title}</TableCell>
                            <TableCell>{post.author?.name || post.authorName || 'Неизвестен'}</TableCell>
                            <TableCell>
                              <Badge variant="outline">{post.category}</Badge>
                            </TableCell>
                            <TableCell>
                              {format(new Date(post.createdAt), "d MMM yyyy", { locale: bg })}
                            </TableCell>
                            <TableCell className="text-right space-x-2">
                              <Button
                                size="sm"
                                variant="outline"
                                className="text-green-600 hover:text-green-700 hover:bg-green-50"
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
                                className="text-red-600 hover:text-red-700 hover:bg-red-50"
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
            </TabsContent>
          )}

          {/* All Posts Tab */}
          <TabsContent value="all">
            <Card>
              <CardHeader>
                <CardTitle>Всички Публикации</CardTitle>
              </CardHeader>
              <CardContent>
                {isLoadingPosts ? (
                  <div className="flex justify-center py-8">
                    <Loader2 className="h-6 w-6 animate-spin" />
                  </div>
                ) : posts.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">
                    <p>Няма публикации</p>
                  </div>
                ) : (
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
                          <TableCell className="font-medium max-w-[200px] truncate">{post.title}</TableCell>
                          <TableCell>{post.authorName || 'Неизвестен'}</TableCell>
                          <TableCell>
                            <Badge variant="outline">{post.category}</Badge>
                          </TableCell>
                          <TableCell>
                            <Badge variant="secondary" className="text-[10px]">
                              {visibilityLabels[post.visibilityScope] || post.visibilityScope}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <Badge variant={post.isApproved ? 'default' : 'secondary'}>
                              {post.isApproved ? 'Одобрен' : 'Чакащ'}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            {format(new Date(post.createdAt), "d MMM yyyy", { locale: bg })}
                          </TableCell>
                          <TableCell className="text-right space-x-2">
                            {!post.isApproved && currentUser.role === 'admin' && (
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
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
