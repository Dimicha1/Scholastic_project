/**
 * ============================================================================
 * AUTHENTICATION MIDDLEWARE & UTILITIES
 * ============================================================================
 * 
 * This module handles:
 * - Password hashing with bcrypt (cost factor 12 for security)
 * - JWT token generation and verification
 * - Authentication middleware for protected routes
 * - Role-based authorization middleware
 * 
 * SECURITY DECISIONS (For Exam Defense):
 * 
 * 1. BCRYPT: Industry-standard password hashing with salting
 *    - Cost factor 12 provides good security vs performance balance
 *    - Automatically handles salt generation
 * 
 * 2. JWT: Stateless authentication tokens
 *    - Contains user ID and role for quick authorization checks
 *    - Short expiration (24h) with refresh pattern recommended
 *    - Secret should be in environment variable in production
 * 
 * 3. MIDDLEWARE CHAIN: Protects routes at different levels
 *    - requireAuth: Ensures user is logged in
 *    - requireRole: Ensures user has specific role
 *    - requireAdmin: Shorthand for admin-only routes
 * 
 * ============================================================================
 */

import { Request, Response, NextFunction } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { User } from "@shared/schema";

// JWT secret - In production, use process.env.JWT_SECRET
const JWT_SECRET = process.env.JWT_SECRET || "your-super-secret-jwt-key-change-in-production";
const JWT_EXPIRES_IN = "24h";
const BCRYPT_ROUNDS = 12;

// ============================================================================
// TYPE DEFINITIONS
// ============================================================================

export interface JwtPayload {
    userId: string;
    email: string;
    role: "student" | "teacher" | "admin";
    class?: string | null;
}

// Extend Express Request to include user info
declare global {
    namespace Express {
        interface Request {
            user?: JwtPayload;
        }
    }
}

// ============================================================================
// PASSWORD UTILITIES
// ============================================================================

/**
 * Hash a plain text password using bcrypt
 * Uses 12 rounds of salting for security (2^12 iterations)
 * 
 * @param password - Plain text password
 * @returns Hashed password string
 */
export async function hashPassword(password: string): Promise<string> {
    return bcrypt.hash(password, BCRYPT_ROUNDS);
}

/**
 * Compare a plain text password with a stored hash
 * Uses constant-time comparison to prevent timing attacks
 * 
 * @param password - Plain text password to check
 * @param hash - Stored password hash
 * @returns True if password matches
 */
export async function comparePassword(password: string, hash: string): Promise<boolean> {
    return bcrypt.compare(password, hash);
}

// ============================================================================
// JWT UTILITIES
// ============================================================================

/**
 * Generate a JWT token for an authenticated user
 * Token contains user ID, email, and role for authorization
 * 
 * @param user - User object from database
 * @returns Signed JWT token string
 */
export function generateToken(user: User): string {
    const payload: JwtPayload = {
        userId: user.id,
        email: user.email,
        role: user.role as "student" | "teacher" | "admin",
        class: user.class,
    };

    return jwt.sign(payload, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });
}

/**
 * Verify and decode a JWT token
 * Throws error if token is invalid or expired
 * 
 * @param token - JWT token string
 * @returns Decoded payload
 */
export function verifyToken(token: string): JwtPayload {
    return jwt.verify(token, JWT_SECRET) as JwtPayload;
}

// ============================================================================
// AUTHENTICATION MIDDLEWARE
// ============================================================================

/**
 * Middleware: Require Authentication
 * 
 * Validates the JWT token from Authorization header
 * Attaches decoded user info to req.user
 * 
 * Usage: router.get('/protected', requireAuth, handler)
 * 
 * Security: Rejects requests without valid token
 */
export function requireAuth(req: Request, res: Response, next: NextFunction): void {
    try {
        // Get token from Authorization header: "Bearer <token>"
        const authHeader = req.headers.authorization;

        if (!authHeader || !authHeader.startsWith("Bearer ")) {
            res.status(401).json({
                error: "Authentication required",
                message: "Please provide a valid Bearer token in the Authorization header"
            });
            return;
        }

        const token = authHeader.split(" ")[1];

        // Verify and decode token
        const payload = verifyToken(token);

        // Attach user info to request for use in route handlers
        req.user = payload;

        next();
    } catch (error) {
        if (error instanceof jwt.TokenExpiredError) {
            res.status(401).json({
                error: "Token expired",
                message: "Your session has expired. Please login again."
            });
            return;
        }

        res.status(401).json({
            error: "Invalid token",
            message: "The provided token is invalid. Please login again."
        });
    }
}

/**
 * Middleware Factory: Require Specific Roles
 * 
 * Creates middleware that checks if user has one of the allowed roles
 * Must be used AFTER requireAuth middleware
 * 
 * Usage: router.post('/admin-only', requireAuth, requireRole('admin'), handler)
 * 
 * Security: Prevents unauthorized access based on role hierarchy
 * 
 * @param allowedRoles - Array of roles that can access the route
 */
export function requireRole(...allowedRoles: Array<"student" | "teacher" | "admin">) {
    return (req: Request, res: Response, next: NextFunction): void => {
        if (!req.user) {
            res.status(401).json({
                error: "Authentication required",
                message: "You must be logged in to access this resource"
            });
            return;
        }

        if (!allowedRoles.includes(req.user.role)) {
            res.status(403).json({
                error: "Access denied",
                message: `This action requires one of these roles: ${allowedRoles.join(", ")}`
            });
            return;
        }

        next();
    };
}

/**
 * Middleware: Require Admin Role
 * Shorthand for requireRole('admin')
 * 
 * Usage: router.put('/approve', requireAuth, requireAdmin, handler)
 */
export const requireAdmin = requireRole("admin");

/**
 * Middleware: Require Teacher or Admin Role
 * Teachers and admins can access
 * 
 * Usage: router.get('/all-posts', requireAuth, requireTeacherOrAdmin, handler)
 */
export const requireTeacherOrAdmin = requireRole("teacher", "admin");
