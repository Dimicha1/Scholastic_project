/**
 * ============================================================================
 * SCHOOL ANNOUNCEMENT PLATFORM - API ROUTES
 * ============================================================================
 * 
 * Complete API implementation with:
 * - Authentication (register, login)
 * - Posts CRUD with role-based visibility filtering
 * - Comments and Likes interactions
 * - File upload support with multer
 * 
 * ACCESS CONTROL LOGIC (Critical for Exam Defense):
 * 
 * The GET /posts endpoint uses a sophisticated WHERE clause that:
 * 
 * 1. For STUDENTS (most restrictive):
 *    - Must be approved (is_approved = 1)
 *    - Must not be expired (valid_until IS NULL OR valid_until > now)
 *    - Visibility must be:
 *      * 'global' - everyone can see, OR
 *      * 'class_only' AND target_class = student's class
 *    - NEVER sees 'teachers_only' posts
 * 
 * 2. For TEACHERS (moderate access):
 *    - Can see approved AND unapproved posts (for preview)
 *    - Can see expired posts
 *    - Can see 'global', 'teachers_only', and their own posts
 *    - Cannot see other classes' 'class_only' posts
 * 
 * 3. For ADMINS (full access):
 *    - Can see ALL posts regardless of visibility, approval, or expiration
 *    - Needed for moderation and approval workflow
 * 
 * ============================================================================
 */

import type { Express, Request, Response } from "express";
import { createServer, type Server } from "http";
import multer from "multer";
import path from "path";
import fs from "fs";
import { eq, and, or, sql, desc, like, isNull, gt } from "drizzle-orm";
import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";

import {
  users, posts, comments, likes,
  insertUserSchema, loginSchema, insertPostSchema, updatePostSchema, insertCommentSchema,
  type User, type Post
} from "@shared/schema";

import {
  hashPassword, comparePassword, generateToken, verifyToken,
  requireAuth, requireRole, requireAdmin, requireTeacherOrAdmin,
  type JwtPayload
} from "./auth";

// ============================================================================
// TYPE DEFINITIONS FOR TYPED ROUTE PARAMETERS
// ============================================================================

interface IdParams {
  id: string;
}

// Helper to extract ID from params (handles Express typing)
function getIdParam(req: Request<IdParams>): string {
  return req.params.id;
}

// ============================================================================
// DATABASE CONNECTION
// ============================================================================

const sqlite = new Database("./local.db");
sqlite.pragma("foreign_keys = ON");
const db = drizzle(sqlite);

// ============================================================================
// FILE UPLOAD CONFIGURATION (MULTER)
// ============================================================================

// Ensure uploads directory exists
const uploadDir = path.join(process.cwd(), "uploads");
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

// Ensure uploads/avatars directory exists
const avatarUploadDir = path.join(uploadDir, "avatars");
if (!fs.existsSync(avatarUploadDir)) {
  fs.mkdirSync(avatarUploadDir, { recursive: true });
}

// Configure multer for file storage
const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, uploadDir);
  },
  filename: (_req, file, cb) => {
    // Generate unique filename: timestamp-randomstring-originalname
    const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
    const ext = path.extname(file.originalname);
    cb(null, `${uniqueSuffix}${ext}`);
  },
});

const upload = multer({
  storage,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB limit
  },
  fileFilter: (_req, file, cb) => {
    // Allow images, PDFs, and documents
    const allowedTypes = [
      "image/jpeg", "image/png", "image/gif", "image/webp",
      "application/pdf",
      "application/msword",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
    ];
    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error("Invalid file type"));
    }
  },
});

// Configure multer for avatar uploads (images only, 2MB limit)
const avatarStorage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, avatarUploadDir);
  },
  filename: (_req, file, cb) => {
    const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
    const ext = path.extname(file.originalname);
    cb(null, `${uniqueSuffix}${ext}`);
  },
});

const avatarUpload = multer({
  storage: avatarStorage,
  limits: {
    fileSize: 2 * 1024 * 1024, // 2MB limit
  },
  fileFilter: (_req, file, cb) => {
    const allowedTypes = ["image/jpeg", "image/png", "image/gif", "image/webp"];
    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error("Only image files are allowed for avatars"));
    }
  },
});

// ============================================================================
// ROUTE REGISTRATION
// ============================================================================

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {

  // Serve uploaded files statically
  app.use("/uploads", (await import("express")).default.static(uploadDir));

  // ==========================================================================
  // AUTHENTICATION ROUTES
  // ==========================================================================

  /**
   * POST /api/auth/register
   * 
   * Create a new user account
   * 
   * Body: { name, email, password, role?, class? }
   * Returns: { user, token }
   * 
   * Security: Password is hashed before storage
   * Note: In production, admin registration should be restricted
   */
  app.post("/api/auth/register", async (req: Request, res: Response) => {
    try {
      // Validate input
      const validation = insertUserSchema.safeParse(req.body);
      if (!validation.success) {
        return res.status(400).json({
          error: "Validation failed",
          details: validation.error.errors,
        });
      }

      const { name, email, password, role, class: userClass } = validation.data;

      // Check if email already exists
      const existingUser = await db.select().from(users).where(eq(users.email, email));
      if (existingUser.length > 0) {
        return res.status(409).json({
          error: "Email already registered",
          message: "An account with this email already exists",
        });
      }

      // Hash password with bcrypt
      const passwordHash = await hashPassword(password);

      // Create user
      const [newUser] = await db.insert(users).values({
        name,
        email,
        passwordHash,
        role: role || "student",
        class: userClass,
      }).returning();

      // Generate JWT token
      const token = generateToken(newUser);

      // Return user (without password hash) and token
      const { passwordHash: _, ...userWithoutPassword } = newUser;
      return res.status(201).json({
        message: "Registration successful",
        user: userWithoutPassword,
        token,
      });
    } catch (error) {
      console.error("Registration error:", error);
      return res.status(500).json({ error: "Internal server error" });
    }
  });

  /**
   * POST /api/auth/login
   * 
   * Authenticate user and return JWT token
   * 
   * Body: { email, password }
   * Returns: { user, token }
   * 
   * Security: Uses constant-time comparison for password check
   */
  app.post("/api/auth/login", async (req: Request, res: Response) => {
    try {
      // Validate input
      const validation = loginSchema.safeParse(req.body);
      if (!validation.success) {
        return res.status(400).json({
          error: "Validation failed",
          details: validation.error.errors,
        });
      }

      const { email, password } = validation.data;

      // Find user by email
      const [user] = await db.select().from(users).where(eq(users.email, email));
      if (!user) {
        return res.status(401).json({
          error: "Invalid credentials",
          message: "Email or password is incorrect",
        });
      }

      // Verify password
      const isValidPassword = await comparePassword(password, user.passwordHash);
      if (!isValidPassword) {
        return res.status(401).json({
          error: "Invalid credentials",
          message: "Email or password is incorrect",
        });
      }

      // Generate JWT token
      const token = generateToken(user);

      // Return user (without password hash) and token
      const { passwordHash: _, ...userWithoutPassword } = user;
      return res.json({
        message: "Login successful",
        user: userWithoutPassword,
        token,
      });
    } catch (error) {
      console.error("Login error:", error);
      return res.status(500).json({ error: "Internal server error" });
    }
  });

  /**
   * GET /api/auth/me
   * 
   * Get current authenticated user info
   * 
   * Headers: Authorization: Bearer <token>
   * Returns: { user }
   */
  app.get("/api/auth/me", requireAuth, async (req: Request, res: Response) => {
    try {
      const [user] = await db.select().from(users).where(eq(users.id, req.user!.userId));
      if (!user) {
        return res.status(404).json({ error: "User not found" });
      }

      const { passwordHash: _, ...userWithoutPassword } = user;
      return res.json({ user: userWithoutPassword });
    } catch (error) {
      console.error("Get user error:", error);
      return res.status(500).json({ error: "Internal server error" });
    }
  });

  /**
   * POST /api/users/avatar
   * 
   * Upload a profile picture for the logged-in user
   * 
   * Body (multipart/form-data): { avatar: File }
   * Returns: { user } (updated user without password hash)
   */
  app.post("/api/users/avatar", requireAuth, avatarUpload.single("avatar"), async (req: Request, res: Response) => {
    try {
      if (!req.file) {
        return res.status(400).json({ error: "No file uploaded" });
      }

      const avatarUrl = `/uploads/avatars/${req.file.filename}`;

      // Update user's avatar_url in database
      const [updatedUser] = await db.update(users)
        .set({ avatarUrl })
        .where(eq(users.id, req.user!.userId))
        .returning();

      if (!updatedUser) {
        return res.status(404).json({ error: "User not found" });
      }

      const { passwordHash: _, ...userWithoutPassword } = updatedUser;
      return res.json({
        message: "Avatar updated successfully",
        user: userWithoutPassword,
      });
    } catch (error) {
      console.error("Avatar upload error:", error);
      return res.status(500).json({ error: "Internal server error" });
    }
  });

  /**
   * PUT /api/users/profile
   * 
   * Update the logged-in user's profile info (name)
   * 
   * Body (JSON): { name?: string }
   * Returns: { user } (updated user without password hash)
   */
  app.put("/api/users/profile", requireAuth, async (req: Request, res: Response) => {
    try {
      const { name } = req.body;

      // Validate name if provided
      if (name !== undefined) {
        if (typeof name !== "string" || name.trim().length < 2 || name.trim().length > 50) {
          return res.status(400).json({ error: "Name must be between 2 and 50 characters" });
        }
      }

      // Build update object with only provided fields
      const updateData: Record<string, string> = {};
      if (name !== undefined) updateData.name = name.trim();

      if (Object.keys(updateData).length === 0) {
        return res.status(400).json({ error: "No fields to update" });
      }

      const [updatedUser] = await db.update(users)
        .set(updateData)
        .where(eq(users.id, req.user!.userId))
        .returning();

      if (!updatedUser) {
        return res.status(404).json({ error: "User not found" });
      }

      const { passwordHash: _, ...userWithoutPassword } = updatedUser;
      return res.json({
        message: "Profile updated successfully",
        user: userWithoutPassword,
      });
    } catch (error) {
      console.error("Profile update error:", error);
      return res.status(500).json({ error: "Internal server error" });
    }
  });

  /**
   * GET /api/posts/my-posts
   * 
   * Get all posts created by the currently logged-in user
   * 
   * Headers: Authorization: Bearer <token>
   * Returns: { posts: [...] }
   */
  app.get("/api/posts/my-posts", requireAuth, async (req: Request, res: Response) => {
    try {
      const user = req.user!;

      // Get all posts by the current user
      const result = await db.select({
        post: posts,
        author: {
          id: users.id,
          name: users.name,
          role: users.role,
          avatarUrl: users.avatarUrl,
        }
      })
        .from(posts)
        .leftJoin(users, eq(posts.authorId, users.id))
        .where(eq(posts.authorId, user.userId))
        .orderBy(desc(posts.createdAt));

      // Get like counts and comment counts for each post
      const postsWithCounts = await Promise.all(
        result.map(async ({ post, author }) => {
          const likeCount = await db.select({ count: sql<number>`count(*)` })
            .from(likes)
            .where(eq(likes.postId, post.id));

          const commentCount = await db.select({ count: sql<number>`count(*)` })
            .from(comments)
            .where(eq(comments.postId, post.id));

          // Check if current user liked this post
          const userLike = await db.select()
            .from(likes)
            .where(and(
              eq(likes.postId, post.id),
              eq(likes.userId, user.userId)
            ));

          return {
            ...post,
            tags: JSON.parse(post.tags || "[]"),
            author,
            likeCount: likeCount[0]?.count || 0,
            commentCount: commentCount[0]?.count || 0,
            isLikedByUser: userLike.length > 0,
          };
        })
      );

      return res.json({ posts: postsWithCounts });
    } catch (error) {
      console.error("Get user posts error:", error);
      return res.status(500).json({ error: "Internal server error" });
    }
  });

  // ==========================================================================
  // POSTS ROUTES
  // ==========================================================================

  /**
   * GET /api/posts
   * 
   * =========================================================================
   * THE CRITICAL VISIBILITY QUERY - THIS IS THE HEART OF ACCESS CONTROL
   * =========================================================================
   * 
   * This endpoint implements sophisticated filtering based on user role:
   * 
   * STUDENT ACCESS RULES:
   * A student from class "12A" sees posts where:
   * - is_approved = 1 (must be approved)
   * - valid_until IS NULL OR valid_until > current_time (not expired)
   * - visibility_scope = 'global' OR 
   *   (visibility_scope = 'class_only' AND target_class = '12A')
   * 
   * TEACHER ACCESS RULES:
   * - Can see approved and unapproved posts
   * - Can see expired posts
   * - Can see global, teachers_only, and their own class posts
   * 
   * ADMIN ACCESS RULES:
   * - Can see EVERYTHING (needed for moderation)
   * 
   * Query Params: 
   * - category: Filter by category
   * - search: Search in title/content
   * - tag: Filter by tag
   * - sort: 'newest' | 'oldest'
   */
  app.get("/api/posts", requireAuth, async (req: Request, res: Response) => {
    try {
      const { category, search, tag, sort = "newest", author, keyword, dateFrom, dateTo } = req.query;
      const user = req.user!;

      // Build the WHERE conditions based on user role
      const conditions: any[] = [];

      // =====================================================================
      // ROLE-BASED VISIBILITY LOGIC (Exam Defense Key Point)
      // =====================================================================

      if (user.role === "student") {
        // STUDENTS: Most restrictive access
        // Must be approved
        conditions.push(eq(posts.isApproved, true));

        // Must not be expired
        // (valid_until IS NULL OR valid_until > current_time)
        conditions.push(
          or(
            isNull(posts.validUntil),
            gt(posts.validUntil, new Date().toISOString())
          )
        );

        // Visibility filter for students:
        // - Can see 'global' posts
        // - Can see 'class_only' posts for their class
        // - CANNOT see 'teachers_only' posts
        if (user.class) {
          conditions.push(
            or(
              eq(posts.visibilityScope, "global"),
              and(
                eq(posts.visibilityScope, "class_only"),
                eq(posts.targetClass, user.class)
              )
            )
          );
        } else {
          // Student without class can only see global posts
          conditions.push(eq(posts.visibilityScope, "global"));
        }

      } else if (user.role === "teacher") {
        // TEACHERS: Can see most posts
        // Can see: global, teachers_only, and posts from their class
        // Can see unapproved posts (for preview)
        // Can see expired posts

        conditions.push(
          or(
            eq(posts.visibilityScope, "global"),
            eq(posts.visibilityScope, "teachers_only"),
            // If teacher has a class, they can see that class's posts
            user.class ? and(
              eq(posts.visibilityScope, "class_only"),
              eq(posts.targetClass, user.class)
            ) : sql`0 = 1` // Never true - teachers without class don't see class-specific posts
          )
        );

      }
      // ADMINS: No visibility restrictions (conditions remain empty for visibility)

      // =====================================================================
      // ADDITIONAL FILTERS (Applied to all roles)
      // =====================================================================

      // Category filter
      if (category && typeof category === "string") {
        conditions.push(eq(posts.category, category as any));
      }

      // Search filter (title or content)
      if (search && typeof search === "string") {
        conditions.push(
          or(
            like(posts.title, `%${search}%`),
            like(posts.content, `%${search}%`)
          )
        );
      }

      // Tag filter (search in JSON array)
      if (tag && typeof tag === "string") {
        conditions.push(like(posts.tags, `%"${tag}"%`));
      }

      // Target class filter (for /classes/:className route)
      if (req.query.targetClass && typeof req.query.targetClass === "string") {
        conditions.push(eq(posts.targetClass, req.query.targetClass));
      }

      // =====================================================================
      // ADVANCED FILTERS (author, keyword/tags text, date range)
      // =====================================================================

      // Author name filter (LIKE search on users.name)
      if (author && typeof author === "string") {
        conditions.push(like(users.name, `%${author}%`));
      }

      // Keyword filter (LIKE search inside the JSON tags text)
      if (keyword && typeof keyword === "string") {
        conditions.push(like(posts.tags, `%${keyword}%`));
      }

      // Date range filters on created_at (ISO strings, comparable as text)
      if (dateFrom && typeof dateFrom === "string") {
        conditions.push(sql`${posts.createdAt} >= ${dateFrom}`);
      }
      if (dateTo && typeof dateTo === "string") {
        // Add end-of-day so "to" date is inclusive
        conditions.push(sql`${posts.createdAt} <= ${dateTo + "T23:59:59.999Z"}`);
      }

      // Build and execute query
      let query = db.select({
        post: posts,
        author: {
          id: users.id,
          name: users.name,
          role: users.role,
          avatarUrl: users.avatarUrl,
        }
      })
        .from(posts)
        .leftJoin(users, eq(posts.authorId, users.id));

      // Apply conditions
      if (conditions.length > 0) {
        query = query.where(and(...conditions)) as any;
      }

      // Apply sorting
      if (sort === "oldest") {
        query = query.orderBy(posts.createdAt) as any;
      } else {
        query = query.orderBy(desc(posts.createdAt)) as any;
      }

      const result = await query;

      // Get like counts and comment counts for each post
      const postsWithCounts = await Promise.all(
        result.map(async ({ post, author }) => {
          const likeCount = await db.select({ count: sql<number>`count(*)` })
            .from(likes)
            .where(eq(likes.postId, post.id));

          const commentCount = await db.select({ count: sql<number>`count(*)` })
            .from(comments)
            .where(eq(comments.postId, post.id));

          // Check if current user liked this post
          const userLike = await db.select()
            .from(likes)
            .where(and(
              eq(likes.postId, post.id),
              eq(likes.userId, user.userId)
            ));

          return {
            ...post,
            tags: JSON.parse(post.tags || "[]"),
            author,
            authorName: author?.name || "Потребител",
            authorRole: author?.role,
            authorAvatarUrl: author?.avatarUrl,
            likeCount: likeCount[0]?.count || 0,
            commentCount: commentCount[0]?.count || 0,
            isLikedByUser: userLike.length > 0,
          };
        })
      );

      return res.json({ posts: postsWithCounts });
    } catch (error) {
      console.error("Get posts error:", error);
      return res.status(500).json({ error: "Internal server error" });
    }
  });

  /**
   * GET /api/posts/counts-by-class
   * 
   * Returns the number of approved posts per target class.
   * Used by the Classes page to show publication counters.
   * 
   * Returns: { counts: { "8А": 3, "10Б": 1, … } }
   */
  app.get("/api/posts/counts-by-class", requireAuth, async (_req: Request, res: Response) => {
    try {
      const rows = await db
        .select({
          targetClass: posts.targetClass,
          count: sql<number>`count(*)`,
        })
        .from(posts)
        .where(
          and(
            eq(posts.isApproved, true),
            sql`${posts.targetClass} IS NOT NULL`
          )
        )
        .groupBy(posts.targetClass);

      const counts: Record<string, number> = {};
      for (const row of rows) {
        if (row.targetClass) {
          counts[row.targetClass] = row.count;
        }
      }

      return res.json({ counts });
    } catch (error) {
      console.error("Get post counts error:", error);
      return res.status(500).json({ error: "Internal server error" });
    }
  });

  /**
   * POST /api/posts
   * 
   * Create a new post with optional file upload
   * 
   * Body (multipart/form-data): { title, content, category, tags, visibility_scope, target_class, valid_until, file? }
   * 
   * Access Control:
   * - All authenticated users can create posts
   * - Posts are NOT approved by default (is_approved = false)
   * - EXCEPTION: Admin posts are auto-approved
   */
  app.post("/api/posts", requireAuth, upload.single("file"), async (req: Request, res: Response) => {
    try {
      // Parse tags if it's a string
      if (typeof req.body.tags === "string") {
        try {
          req.body.tags = JSON.parse(req.body.tags);
        } catch {
          req.body.tags = req.body.tags.split(",").map((t: string) => t.trim());
        }
      }

      // Validate input
      const validation = insertPostSchema.safeParse(req.body);
      if (!validation.success) {
        return res.status(400).json({
          error: "Validation failed",
          details: validation.error.errors,
        });
      }

      const user = req.user!;
      const { title, content, category, tags, visibilityScope, targetClass, validUntil, eventDate, eventTime, eventPlace } = validation.data;

      // Validate class_only requires target_class
      if (visibilityScope === "class_only" && !targetClass) {
        return res.status(400).json({
          error: "Validation failed",
          message: "target_class is required when visibility_scope is 'class_only'",
        });
      }

      // File URL from upload
      const fileUrl = req.file ? `/uploads/${req.file.filename}` : null;

      // Create post - Admin and Teacher posts are auto-approved
      // Only student posts require admin moderation
      const isApproved = user.role === "admin" || user.role === "teacher";

      const [newPost] = await db.insert(posts).values({
        title,
        content,
        authorId: user.userId,
        category: category || "general",
        tags: JSON.stringify(tags || []),
        fileUrl,
        visibilityScope: visibilityScope || "global",
        targetClass,
        validUntil,
        eventDate,
        eventTime,
        eventPlace,
        isApproved,
      }).returning();

      return res.status(201).json({
        message: isApproved ? "Post created and published" : "Post created - awaiting approval",
        post: {
          ...newPost,
          tags: JSON.parse(newPost.tags || "[]"),
        },
      });
    } catch (error) {
      console.error("Create post error:", error);
      return res.status(500).json({ error: "Internal server error" });
    }
  });

  /**
   * GET /api/posts/:id
   * 
   * Get a single post by ID
   * Visibility rules still apply based on user role
   */
  app.get("/api/posts/:id", requireAuth, async (req: Request, res: Response) => {
    try {
      const id = req.params.id as string;
      const user = req.user!;

      // Get post with author
      const result = await db.select({
        post: posts,
        author: {
          id: users.id,
          name: users.name,
          role: users.role,
          avatarUrl: users.avatarUrl,
        }
      })
        .from(posts)
        .leftJoin(users, eq(posts.authorId, users.id))
        .where(eq(posts.id, id));

      if (result.length === 0) {
        return res.status(404).json({ error: "Post not found" });
      }

      const { post, author } = result[0];

      // Check visibility based on role
      if (user.role === "student") {
        // Students: must be approved, not expired, and visible to them
        if (!post.isApproved) {
          return res.status(403).json({ error: "Post not available" });
        }

        if (post.validUntil && new Date(post.validUntil) < new Date()) {
          return res.status(403).json({ error: "Post has expired" });
        }

        if (post.visibilityScope === "teachers_only") {
          return res.status(403).json({ error: "Access denied" });
        }

        if (post.visibilityScope === "class_only" && post.targetClass !== user.class) {
          return res.status(403).json({ error: "Access denied" });
        }
      } else if (user.role === "teacher") {
        // Teachers: can see most but not other classes' class_only posts
        if (post.visibilityScope === "class_only" && post.targetClass !== user.class) {
          return res.status(403).json({ error: "Access denied" });
        }
      }
      // Admins: can see everything

      // Get counts
      const likeCount = await db.select({ count: sql<number>`count(*)` })
        .from(likes)
        .where(eq(likes.postId, post.id));

      const commentCount = await db.select({ count: sql<number>`count(*)` })
        .from(comments)
        .where(eq(comments.postId, post.id));

      const userLike = await db.select()
        .from(likes)
        .where(and(
          eq(likes.postId, post.id),
          eq(likes.userId, user.userId)
        ));

      return res.json({
        post: {
          ...post,
          tags: JSON.parse(post.tags || "[]"),
          author,
          authorName: author?.name || "Потребител",
          authorRole: author?.role,
          authorAvatarUrl: author?.avatarUrl,
          likeCount: likeCount[0]?.count || 0,
          commentCount: commentCount[0]?.count || 0,
          isLikedByUser: userLike.length > 0,
        },
      });
    } catch (error) {
      console.error("Get post error:", error);
      return res.status(500).json({ error: "Internal server error" });
    }
  });

  /**
   * PUT /api/posts/:id
   * 
   * Update a post
   * 
   * Access Control:
   * - Authors can update their own posts
   * - Admins can update any post
   */
  app.put("/api/posts/:id", requireAuth, upload.single("file"), async (req: Request, res: Response) => {
    try {
      const id = req.params.id as string;
      const user = req.user!;

      // Find post
      const [existingPost] = await db.select().from(posts).where(eq(posts.id, id));
      if (!existingPost) {
        return res.status(404).json({ error: "Post not found" });
      }

      // Check authorization: only author or admin can update
      if (existingPost.authorId !== user.userId && user.role !== "admin") {
        return res.status(403).json({ error: "Not authorized to update this post" });
      }

      // Parse tags if needed
      if (typeof req.body.tags === "string") {
        try {
          req.body.tags = JSON.parse(req.body.tags);
        } catch {
          req.body.tags = req.body.tags.split(",").map((t: string) => t.trim());
        }
      }

      // Validate input
      const validation = updatePostSchema.safeParse(req.body);
      if (!validation.success) {
        return res.status(400).json({
          error: "Validation failed",
          details: validation.error.errors,
        });
      }

      const updateData: any = { ...validation.data };

      // Handle file upload
      if (req.file) {
        updateData.fileUrl = `/uploads/${req.file.filename}`;
      }

      // Stringify tags
      if (updateData.tags) {
        updateData.tags = JSON.stringify(updateData.tags);
      }

      updateData.updatedAt = new Date().toISOString();

      // Update post
      const [updatedPost] = await db.update(posts)
        .set(updateData)
        .where(eq(posts.id, id))
        .returning();

      return res.json({
        message: "Post updated successfully",
        post: {
          ...updatedPost,
          tags: JSON.parse(updatedPost.tags || "[]"),
        },
      });
    } catch (error) {
      console.error("Update post error:", error);
      return res.status(500).json({ error: "Internal server error" });
    }
  });

  /**
   * DELETE /api/posts/:id
   * 
   * Delete a post
   * 
   * Access Control (RBAC):
   * - Admins can delete ANY post
   * - Authors can delete their OWN posts
   * - Teachers can delete any STUDENT's posts
   */
  app.delete("/api/posts/:id", requireAuth, async (req: Request, res: Response) => {
    try {
      const id = req.params.id as string;
      const user = req.user!;

      // Find post and JOIN with users to get the author's role
      const result = await db.select({
        post: posts,
        author: { id: users.id, role: users.role }
      })
        .from(posts)
        .leftJoin(users, eq(posts.authorId, users.id))
        .where(eq(posts.id, id));

      if (result.length === 0) {
        return res.status(404).json({ error: "Post not found" });
      }

      const { post, author } = result[0];
      const authorRole = author?.role;

      // RBAC authorization check
      const canDelete =
        user.role === "admin" ||                                    // Admin → any post
        post.authorId === user.userId ||                            // Owner → own post
        (user.role === "teacher" && authorRole === "student");      // Teacher → student's post

      if (!canDelete) {
        return res.status(403).json({ error: "You do not have permission to delete this post" });
      }

      // Delete post (comments and likes will cascade delete via schema FK)
      await db.delete(posts).where(eq(posts.id, id));

      return res.json({ message: "Post deleted successfully" });
    } catch (error) {
      console.error("Delete post error:", error);
      return res.status(500).json({ error: "Internal server error" });
    }
  });

  /**
   * PUT /api/posts/:id/approve
   * 
   * Approve or reject a post
   * 
   * Body: { approved: boolean }
   * 
   * Access Control: ADMIN ONLY
   * 
   * This is the key moderation endpoint that controls what students can see
   */
  app.put("/api/posts/:id/approve", requireAuth, requireAdmin, async (req: Request, res: Response) => {
    try {
      const id = req.params.id as string;
      const { approved } = req.body;

      if (typeof approved !== "boolean") {
        return res.status(400).json({
          error: "Invalid request",
          message: "'approved' field must be a boolean",
        });
      }

      // Find post
      const [existingPost] = await db.select().from(posts).where(eq(posts.id, id));
      if (!existingPost) {
        return res.status(404).json({ error: "Post not found" });
      }

      // Update approval status
      const [updatedPost] = await db.update(posts)
        .set({
          isApproved: approved,
          updatedAt: new Date().toISOString(),
        })
        .where(eq(posts.id, id))
        .returning();

      return res.json({
        message: approved ? "Post approved and published" : "Post rejected",
        post: {
          ...updatedPost,
          tags: JSON.parse(updatedPost.tags || "[]"),
        },
      });
    } catch (error) {
      console.error("Approve post error:", error);
      return res.status(500).json({ error: "Internal server error" });
    }
  });

  // ==========================================================================
  // COMMENTS ROUTES
  // ==========================================================================

  /**
   * GET /api/posts/:id/comments
   * 
   * Get all comments for a post
   */
  app.get("/api/posts/:id/comments", requireAuth, async (req: Request, res: Response) => {
    try {
      const id = req.params.id as string;

      // Verify post exists
      const [post] = await db.select().from(posts).where(eq(posts.id, id));
      if (!post) {
        return res.status(404).json({ error: "Post not found" });
      }

      // Get comments with user info
      const result = await db.select({
        comment: comments,
        user: {
          id: users.id,
          name: users.name,
          role: users.role,
          avatarUrl: users.avatarUrl,
        }
      })
        .from(comments)
        .leftJoin(users, eq(comments.userId, users.id))
        .where(eq(comments.postId, id))
        .orderBy(desc(comments.createdAt));

      return res.json({
        comments: result.map(({ comment, user }) => ({
          ...comment,
          user,
        })),
      });
    } catch (error) {
      console.error("Get comments error:", error);
      return res.status(500).json({ error: "Internal server error" });
    }
  });

  /**
   * POST /api/posts/:id/comments
   * 
   * Add a comment to a post
   */
  app.post("/api/posts/:id/comments", requireAuth, async (req: Request, res: Response) => {
    try {
      const id = req.params.id as string;
      const user = req.user!;

      // Validate input
      const validation = insertCommentSchema.safeParse(req.body);
      if (!validation.success) {
        return res.status(400).json({
          error: "Validation failed",
          details: validation.error.errors,
        });
      }

      // Verify post exists
      const [post] = await db.select().from(posts).where(eq(posts.id, id));
      if (!post) {
        return res.status(404).json({ error: "Post not found" });
      }

      // Create comment
      const [newComment] = await db.insert(comments).values({
        postId: id,
        userId: user.userId,
        content: validation.data.content,
      }).returning();

      return res.status(201).json({
        message: "Comment added",
        comment: newComment,
      });
    } catch (error) {
      console.error("Add comment error:", error);
      return res.status(500).json({ error: "Internal server error" });
    }
  });

  /**
   * DELETE /api/comments/:id
   * 
   * Delete a comment - only author or admin can delete
   */
  app.delete("/api/comments/:id", requireAuth, async (req: Request, res: Response) => {
    try {
      const id = req.params.id as string;
      const user = req.user!;

      // Find the comment
      const [comment] = await db.select().from(comments).where(eq(comments.id, id));
      if (!comment) {
        return res.status(404).json({ error: "Comment not found" });
      }

      // Check authorization: only author or admin can delete
      if (comment.userId !== user.userId && user.role !== "admin") {
        return res.status(403).json({ error: "Not authorized to delete this comment" });
      }

      await db.delete(comments).where(eq(comments.id, id));

      return res.json({ message: "Comment deleted" });
    } catch (error) {
      console.error("Delete comment error:", error);
      return res.status(500).json({ error: "Internal server error" });
    }
  });

  // ==========================================================================
  // LIKES ROUTES
  // ==========================================================================

  /**
   * POST /api/posts/:id/like
   * 
   * Toggle like on a post (like/unlike)
   * 
   * If user already liked the post, remove the like
   * If user hasn't liked the post, add a like
   */
  app.post("/api/posts/:id/like", requireAuth, async (req: Request, res: Response) => {
    try {
      const id = req.params.id as string;
      const user = req.user!;

      // Verify post exists
      const [post] = await db.select().from(posts).where(eq(posts.id, id));
      if (!post) {
        return res.status(404).json({ error: "Post not found" });
      }

      // Check if user already liked
      const existingLike = await db.select()
        .from(likes)
        .where(and(
          eq(likes.postId, id),
          eq(likes.userId, user.userId)
        ));

      if (existingLike.length > 0) {
        // Unlike - remove the like
        await db.delete(likes).where(eq(likes.id, existingLike[0].id));

        const likeCount = await db.select({ count: sql<number>`count(*)` })
          .from(likes)
          .where(eq(likes.postId, id));

        return res.json({
          message: "Post unliked",
          liked: false,
          likeCount: likeCount[0]?.count || 0,
        });
      } else {
        // Like - add a new like
        await db.insert(likes).values({
          postId: id,
          userId: user.userId,
        });

        const likeCount = await db.select({ count: sql<number>`count(*)` })
          .from(likes)
          .where(eq(likes.postId, id));

        return res.json({
          message: "Post liked",
          liked: true,
          likeCount: likeCount[0]?.count || 0,
        });
      }
    } catch (error) {
      console.error("Toggle like error:", error);
      return res.status(500).json({ error: "Internal server error" });
    }
  });

  // ==========================================================================
  // ADMIN ROUTES
  // ==========================================================================

  /**
   * GET /api/admin/pending-posts
   * 
   * Get all posts pending approval (Admin only)
   */
  app.get("/api/admin/pending-posts", requireAuth, requireAdmin, async (req: Request, res: Response) => {
    try {
      const result = await db.select({
        post: posts,
        author: {
          id: users.id,
          name: users.name,
          role: users.role,
          avatarUrl: users.avatarUrl,
        }
      })
        .from(posts)
        .leftJoin(users, eq(posts.authorId, users.id))
        .where(eq(posts.isApproved, false))
        .orderBy(desc(posts.createdAt));

      return res.json({
        posts: result.map(({ post, author }) => ({
          ...post,
          tags: JSON.parse(post.tags || "[]"),
          author,
        })),
      });
    } catch (error) {
      console.error("Get pending posts error:", error);
      return res.status(500).json({ error: "Internal server error" });
    }
  });

  /**
   * GET /api/admin/users
   * 
   * Get all users (Admin only)
   */
  app.get("/api/admin/users", requireAuth, requireAdmin, async (req: Request, res: Response) => {
    try {
      const allUsers = await db.select({
        id: users.id,
        name: users.name,
        email: users.email,
        role: users.role,
        class: users.class,
        avatarUrl: users.avatarUrl,
        createdAt: users.createdAt,
      }).from(users);

      return res.json({ users: allUsers });
    } catch (error) {
      console.error("Get users error:", error);
      return res.status(500).json({ error: "Internal server error" });
    }
  });

  /**
   * PUT /api/admin/users/:id/role
   * 
   * Change a user's role (Admin only)
   * Body: { newRole: "admin" | "teacher" | "student" }
   */
  app.put("/api/admin/users/:id/role", requireAuth, requireAdmin, async (req: Request, res: Response) => {
    try {
      const targetUserId = String(req.params.id);
      const { newRole } = req.body;
      const adminUser = req.user!;

      // Validate role
      const validRoles = ["admin", "teacher", "student"];
      if (!newRole || !validRoles.includes(newRole)) {
        return res.status(400).json({ error: "Invalid role. Must be one of: admin, teacher, student" });
      }

      // Prevent admin from changing their own role
      if (String(adminUser.userId) === String(targetUserId)) {
        return res.status(403).json({ error: "You cannot change your own role" });
      }

      // Check target user exists
      const [targetUser] = await db.select().from(users).where(eq(users.id, targetUserId as string));
      if (!targetUser) {
        return res.status(404).json({ error: "User not found" });
      }

      // Update role
      await db.update(users).set({ role: newRole }).where(eq(users.id, targetUserId as string));

      return res.json({
        message: `User role updated to ${newRole}`,
        user: { ...targetUser, role: newRole },
      });
    } catch (error) {
      console.error("Update user role error:", error);
      return res.status(500).json({ error: "Internal server error" });
    }
  });

  /**
   * DELETE /api/admin/users/:id
   * 
   * Permanently delete a user and all their associated data (Admin only)
   * 
   * Safety checks:
   * - Cannot delete your own admin account
   * - Manually deletes user's posts first (no cascade on authorId FK)
   * - Comments and likes are auto-cleaned via ON DELETE CASCADE
   */
  app.delete("/api/admin/users/:id", requireAuth, requireAdmin, async (req: Request, res: Response) => {
    try {
      const targetUserId = String(req.params.id);
      const adminUser = req.user!;

      // Safety Check 1: Prevent self-deletion
      if (String(adminUser.userId) === String(targetUserId)) {
        return res.status(400).json({
          error: "You cannot delete your own admin account.",
        });
      }

      // Verify user exists
      const [targetUser] = await db.select().from(users).where(eq(users.id, targetUserId));
      if (!targetUser) {
        return res.status(404).json({ error: "User not found" });
      }

      // Safety Check 2: Data integrity — delete in correct order
      // Posts authorId FK has no ON DELETE CASCADE, so we delete posts manually.
      // Comments and likes on those posts will be auto-cleaned by their CASCADE constraints.
      await db.delete(posts).where(eq(posts.authorId, targetUserId));
      await db.delete(comments).where(eq(comments.userId, targetUserId));
      await db.delete(likes).where(eq(likes.userId, targetUserId));
      await db.delete(users).where(eq(users.id, targetUserId));

      return res.json({
        message: "User and all associated data deleted successfully",
      });
    } catch (error) {
      console.error("Delete user error:", error);
      return res.status(500).json({ error: "Internal server error" });
    }
  });

  // ==========================================================================
  // CLASS STUDENTS ROUTE
  // ==========================================================================

  /**
   * GET /api/classes/:classId/students
   *
   * Returns the list of students enrolled in a specific class.
   *
   * Access Control:
   * - Teachers and Admins ONLY (students receive 403 Forbidden)
   *
   * Params: classId — the class name, e.g. "8А", "12Г"
   * Returns: { students: [{ id, name, email, avatarUrl }], count: number }
   */
  app.get(
    "/api/classes/:classId/students",
    requireAuth,
    requireTeacherOrAdmin,
    async (req: Request, res: Response) => {
      try {
        const classId = decodeURIComponent(req.params.classId as string);

        const studentRows = await db
          .select({
            id: users.id,
            name: users.name,
            email: users.email,
            avatarUrl: users.avatarUrl,
          })
          .from(users)
          .where(
            and(
              eq(users.class, classId),
              eq(users.role, "student")
            )
          )
          .orderBy(users.name);

        return res.json({
          students: studentRows,
          count: studentRows.length,
        });
      } catch (error) {
        console.error("Get class students error:", error);
        return res.status(500).json({ error: "Internal server error" });
      }
    }
  );

  return httpServer;
}
