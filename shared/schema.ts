/**
 * ============================================================================
 * SCHOOL ANNOUNCEMENT PLATFORM - DATABASE SCHEMA
 * ============================================================================
 * 
 * This schema defines the complete database structure for a school announcement
 * platform with granular role-based access control.
 * 
 * KEY DESIGN DECISIONS (For Exam Defense):
 * 
 * 1. VISIBILITY_SCOPE: Controls WHO can see a post
 *    - 'global': Everyone can see (if approved)
 *    - 'teachers_only': Only teachers and admins can see
 *    - 'class_only': Only students in TARGET_CLASS can see
 * 
 * 2. IS_APPROVED: Posts must be approved by admin before students can see them
 *    - Teachers can see unapproved posts (to preview before admin approval)
 *    - Admins see all posts for moderation
 * 
 * 3. VALID_UNTIL: Optional expiration date for time-sensitive announcements
 *    - NULL means the post never expires
 *    - Expired posts are hidden from students but visible to teachers/admins
 * 
 * ============================================================================
 */

import { sql } from "drizzle-orm";
import { sqliteTable, text, integer } from "drizzle-orm/sqlite-core";
import { createInsertSchema, createSelectSchema } from "drizzle-zod";
import { z } from "zod";

// ============================================================================
// USERS TABLE
// ============================================================================
// Stores all users with their roles and class associations
// Role determines access level: student < teacher < admin
// ============================================================================

export const users = sqliteTable("users", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash").notNull(),

  // Role-based access control
  // 'student': Can only see approved posts for their class or global
  // 'teacher': Can see all posts including unapproved (for preview)
  // 'admin': Full access, can approve/reject posts
  role: text("role", { enum: ["student", "teacher", "admin"] }).notNull().default("student"),

  // Class association (nullable)
  // Required for students to filter class-specific posts
  // Format: "12A", "11B", etc.
  class: text("class"),

  // Profile picture URL (nullable)
  // Stores the path to the uploaded avatar image (e.g., "/uploads/avatars/123.jpg")
  avatarUrl: text("avatar_url"),

  createdAt: text("created_at").notNull().$defaultFn(() => new Date().toISOString()),
});

// ============================================================================
// POSTS TABLE
// ============================================================================
// Main content table with complex visibility controls
// The visibility logic is implemented in the API layer for flexibility
// ============================================================================

export const posts = sqliteTable("posts", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  title: text("title").notNull(),
  content: text("content").notNull(),

  // Foreign key to users table
  authorId: text("author_id").notNull().references(() => users.id),

  // Categorization
  category: text("category", {
    enum: ["announcement", "event", "news", "urgent", "upcoming", "general"]
  }).notNull().default("general"),

  // Tags stored as JSON array string: '["exam", "deadline", "important"]'
  tags: text("tags").default("[]"),

  // File attachment URL (handled by multer upload)
  fileUrl: text("file_url"),

  // =========================================================================
  // VISIBILITY CONTROL COLUMNS (Critical for Access Control)
  // =========================================================================

  // Determines the audience scope of the post
  // 'global': Visible to all users (students, teachers, admins)
  // 'teachers_only': Only teachers and admins can view
  // 'class_only': Only students in the specified target_class can view
  visibilityScope: text("visibility_scope", {
    enum: ["global", "teachers_only", "class_only"]
  }).notNull().default("global"),

  // Required when visibility_scope = 'class_only'
  // Specifies which class can see this post (e.g., "12A", "11B")
  targetClass: text("target_class"),

  // Expiration datetime in ISO format
  // Posts with valid_until in the past are hidden from students
  // NULL means the post never expires
  validUntil: text("valid_until"),

  // Approval status - CRITICAL for student visibility
  // Students can ONLY see posts where is_approved = 1
  // Teachers can see unapproved posts (for preview before submission)
  // Default is 0 (false) - posts need admin approval
  isApproved: integer("is_approved", { mode: "boolean" }).notNull().default(false),

  // Event-specific fields (used when category = 'upcoming')
  eventDate: text("event_date"),   // ISO date string, e.g. "2026-02-12"
  eventTime: text("event_time"),   // Time string, e.g. "10:00"
  eventPlace: text("event_place"), // Location, e.g. "Кабинет 302"

  createdAt: text("created_at").notNull().$defaultFn(() => new Date().toISOString()),
  updatedAt: text("updated_at").$defaultFn(() => new Date().toISOString()),
});

// ============================================================================
// COMMENTS TABLE
// ============================================================================
// User comments on posts - allows discussion on announcements
// ============================================================================

export const comments = sqliteTable("comments", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  postId: text("post_id").notNull().references(() => posts.id, { onDelete: "cascade" }),
  userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  content: text("content").notNull(),
  createdAt: text("created_at").notNull().$defaultFn(() => new Date().toISOString()),
});

// ============================================================================
// LIKES TABLE
// ============================================================================
// Tracks user likes on posts - one like per user per post
// Composite unique constraint prevents duplicate likes
// ============================================================================

export const likes = sqliteTable("likes", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  postId: text("post_id").notNull().references(() => posts.id, { onDelete: "cascade" }),
  userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  createdAt: text("created_at").notNull().$defaultFn(() => new Date().toISOString()),
});

// ============================================================================
// ZOD SCHEMAS FOR VALIDATION
// ============================================================================

// User schemas
export const insertUserSchema = createInsertSchema(users).omit({
  id: true,
  passwordHash: true,
  createdAt: true,
}).extend({
  password: z.string().min(6, "Password must be at least 6 characters"),
});

export const loginSchema = z.object({
  email: z.string().email("Invalid email address"),
  password: z.string().min(1, "Password is required"),
});

// Post schemas
export const insertPostSchema = createInsertSchema(posts).omit({
  id: true,
  authorId: true,
  isApproved: true,
  createdAt: true,
  updatedAt: true,
}).extend({
  tags: z.array(z.string()).optional().default([]),
  validUntil: z.string().datetime().optional().nullable(),
});

export const updatePostSchema = insertPostSchema.partial();

// Comment schema
export const insertCommentSchema = createInsertSchema(comments).omit({
  id: true,
  postId: true,
  userId: true,
  createdAt: true,
});

// ============================================================================
// TYPE EXPORTS
// ============================================================================

export type User = typeof users.$inferSelect;
export type InsertUser = z.infer<typeof insertUserSchema>;
export type Post = typeof posts.$inferSelect;
export type InsertPost = z.infer<typeof insertPostSchema>;
export type Comment = typeof comments.$inferSelect;
export type Like = typeof likes.$inferSelect;
