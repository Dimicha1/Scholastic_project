/**
 * ============================================================================
 * ZUSTAND STORE - Application State Management
 * ============================================================================
 * 
 * This store now uses the REAL API (not mock data):
 * - Posts fetched from /api/posts with server-side visibility filtering
 * - Actions call backend API endpoints
 * - Local state kept in sync with server responses
 * 
 * VISIBILITY FILTERING (Exam Defense):
 * The key insight is that visibility filtering happens on the SERVER.
 * When we call GET /api/posts, the backend already filters based on:
 * - User role (student, teacher, admin)
 * - Post approval status
 * - Visibility scope (global, teachers_only, class_only)
 * - Post expiration
 * 
 * This means the frontend doesn't need complex filtering logic!
 * ============================================================================
 */

import { create } from 'zustand';
import { apiGet, apiPost, apiPut, apiDelete, apiRequest } from './queryClient';

// ============================================================================
// TYPES - Matching backend schema
// ============================================================================

export type Role = 'student' | 'teacher' | 'admin';
export type VisibilityScope = 'global' | 'teachers_only' | 'class_only';
export type Category = 'announcement' | 'event' | 'news' | 'urgent' | 'upcoming' | 'general';

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  class?: string;
  avatarUrl?: string | null;
}

export interface Post {
  id: string;
  title: string;
  content: string;
  authorId: string;
  authorName?: string; // May come from joined query
  authorAvatarUrl?: string | null; // Author's profile picture
  authorRole?: string;             // Role of the post author (student/teacher/admin)
  category: Category;
  tags: string[];
  fileUrl?: string;
  visibilityScope: VisibilityScope;
  targetClass?: string;
  validUntil?: string;
  isApproved: boolean;
  eventDate?: string;
  eventTime?: string;
  eventPlace?: string;
  createdAt: string;
  updatedAt: string;
  likeCount?: number;
  isLikedByUser?: boolean;
  commentCount?: number;
}

export interface Comment {
  id: string;
  postId: string;
  userId: string;
  userName?: string;
  content: string;
  createdAt: string;
}

// ============================================================================
// ADVANCED FILTER TYPE
// ============================================================================

export interface AdvancedFilters {
  sort?: 'newest' | 'oldest';
  category?: string;
  author?: string;
  keyword?: string;
  dateFrom?: string;
  dateTo?: string;
}

// ============================================================================
// STORE STATE & ACTIONS
// ============================================================================

interface AppState {
  // State
  currentUser: User | null;
  posts: Post[];
  isLoadingPosts: boolean;
  searchQuery: string;
  filters: AdvancedFilters;

  // Auth actions
  setCurrentUser: (user: User | null) => void;
  setSearchQuery: (query: string) => void;
  setFilters: (filters: AdvancedFilters) => void;
  clearFilters: () => void;

  // Post actions
  fetchPosts: (filters?: { category?: string; search?: string; targetClass?: string }) => Promise<void>;
  createPost: (data: CreatePostData) => Promise<Post>;
  updatePost: (id: string, data: Partial<CreatePostData>) => Promise<void>;
  deletePost: (id: string) => Promise<void>;
  approvePost: (id: string, approved: boolean) => Promise<void>;
  toggleLike: (postId: string) => Promise<void>;
  uploadAvatar: (file: File) => Promise<void>;
  updateProfile: (data: { name?: string }) => Promise<void>;

  // Comment actions
  addComment: (postId: string, content: string) => Promise<Comment>;

  // Clear store
  reset: () => void;
}

interface CreatePostData {
  title: string;
  content: string;
  category: Category;
  visibilityScope: VisibilityScope;
  targetClass?: string;
  tags?: string[];
  validUntil?: string;
  eventDate?: string;
  eventTime?: string;
  eventPlace?: string;
  file?: File;
}

// ============================================================================
// STORE IMPLEMENTATION
// ============================================================================

export const useStore = create<AppState>((set, get) => ({
  currentUser: null,
  posts: [],
  isLoadingPosts: false,
  searchQuery: '',
  filters: {},

  /**
   * Set current user (called by useAuth hook)
   */
  setCurrentUser: (user) => set({ currentUser: user }),
  setSearchQuery: (query) => set({ searchQuery: query }),
  setFilters: (filters) => set({ filters }),
  clearFilters: () => set({ filters: {} }),

  /**
   * Fetch posts from API
   * 
   * IMPORTANT FOR EXAM DEFENSE:
   * - The backend handles ALL visibility filtering
   * - We just pass optional category/search filters
   * - Server returns only posts the user is allowed to see
   */
  fetchPosts: async (filters) => {
    set({ isLoadingPosts: true });

    try {
      const advancedFilters = get().filters;

      // Build query string
      const params = new URLSearchParams();
      if (filters?.category) params.set('category', filters.category);
      if (filters?.search) params.set('search', filters.search);
      if (filters?.targetClass) params.set('targetClass', filters.targetClass);

      // Advanced filter params
      if (advancedFilters.sort) params.set('sort', advancedFilters.sort);
      if (advancedFilters.category) params.set('category', advancedFilters.category);
      if (advancedFilters.author) params.set('author', advancedFilters.author);
      if (advancedFilters.keyword) params.set('keyword', advancedFilters.keyword);
      if (advancedFilters.dateFrom) params.set('dateFrom', advancedFilters.dateFrom);
      if (advancedFilters.dateTo) params.set('dateTo', advancedFilters.dateTo);

      const url = `/api/posts${params.toString() ? `?${params}` : ''}`;
      const response = await apiGet<{ posts: Post[] }>(url);

      set({ posts: response.posts, isLoadingPosts: false });
    } catch (error) {
      console.error('Failed to fetch posts:', error);
      set({ isLoadingPosts: false });
      throw error;
    }
  },

  /**
   * Create a new post
   * 
   * POST /api/posts
   * - Admins: posts are auto-approved
   * - Teachers/Students: posts go to pending
   */
  createPost: async (data) => {
    let response: { post: Post };

    if (data.file) {
      // Use FormData for file uploads
      const formData = new FormData();
      formData.append('title', data.title);
      formData.append('content', data.content);
      formData.append('category', data.category);
      formData.append('visibilityScope', data.visibilityScope);
      if (data.targetClass) formData.append('targetClass', data.targetClass);
      if (data.tags) formData.append('tags', JSON.stringify(data.tags));
      if (data.validUntil) formData.append('validUntil', data.validUntil);
      if (data.eventDate) formData.append('eventDate', data.eventDate);
      if (data.eventTime) formData.append('eventTime', data.eventTime);
      if (data.eventPlace) formData.append('eventPlace', data.eventPlace);
      formData.append('file', data.file);

      const res = await apiRequest('POST', '/api/posts', formData);
      response = await res.json();
    } else {
      // No file — use JSON
      const { file: _, ...jsonData } = data;
      response = await apiPost<{ post: Post }>('/api/posts', jsonData);
    }

    // Add new post to local state (at the beginning)
    set((state) => ({
      posts: [response.post, ...state.posts]
    }));

    return response.post;
  },

  /**
   * Update an existing post
   * Only author or admin can update
   */
  updatePost: async (id, data) => {
    const response = await apiPut<{ post: Post }>(`/api/posts/${id}`, data);

    set((state) => ({
      posts: state.posts.map(p => p.id === id ? response.post : p)
    }));
  },

  /**
   * Delete a post
   * Only author or admin can delete
   */
  deletePost: async (id) => {
    await apiDelete(`/api/posts/${id}`);

    set((state) => ({
      posts: state.posts.filter(p => p.id !== id)
    }));
  },

  /**
   * Approve or reject a post (Admin only)
   * 
   * PUT /api/posts/:id/approve
   */
  approvePost: async (id, approved) => {
    const response = await apiPut<{ post: Post }>(`/api/posts/${id}/approve`, { approved });

    set((state) => ({
      posts: state.posts.map(p => p.id === id ? response.post : p)
    }));
  },

  /**
   * Toggle like on a post
   * 
   * POST /api/posts/:id/like (toggles like/unlike)
   */
  toggleLike: async (postId) => {
    const response = await apiPost<{ liked: boolean; likeCount: number }>(`/api/posts/${postId}/like`);

    set((state) => ({
      posts: state.posts.map(p =>
        p.id === postId
          ? { ...p, isLikedByUser: response.liked, likeCount: response.likeCount }
          : p
      )
    }));
  },

  /**
   * Upload user avatar
   * 
   * POST /api/users/avatar
   */
  uploadAvatar: async (file) => {
    const formData = new FormData();
    formData.append('avatar', file);

    const res = await apiRequest('POST', '/api/users/avatar', formData);
    const data = await res.json();

    set({ currentUser: data.user });
  },

  /**
   * Update user profile (name)
   * 
   * PUT /api/users/profile
   */
  updateProfile: async (data) => {
    const response = await apiPut<{ user: User }>('/api/users/profile', data);
    set({ currentUser: response.user });
  },

  /**
   * Add a comment to a post
   * 
   * POST /api/posts/:id/comments
   */
  addComment: async (postId, content) => {
    const response = await apiPost<{ comment: Comment }>(`/api/posts/${postId}/comments`, { content });
    return response.comment;
  },

  /**
   * Reset store (on logout)
   */
  reset: () => set({
    currentUser: null,
    posts: [],
    isLoadingPosts: false,
    searchQuery: '',
    filters: {},
  }),
}));
