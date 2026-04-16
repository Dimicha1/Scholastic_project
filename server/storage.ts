/**
 * ============================================================================
 * STORAGE LAYER (LEGACY - Kept for Compatibility)
 * ============================================================================
 * 
 * Note: The main database operations are now handled directly in routes.ts
 * using Drizzle ORM. This file is kept for any additional storage needs.
 * 
 * ============================================================================
 */

import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
import { users, type User, type InsertUser } from "@shared/schema";
import { eq } from "drizzle-orm";
import { hashPassword } from "./auth";

// Initialize SQLite database
const sqlite = new Database("./local.db");
export const db = drizzle(sqlite);

export interface IStorage {
  getUser(id: string): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
}

export class SqliteStorage implements IStorage {
  async getUser(id: string): Promise<User | undefined> {
    const result = await db.select().from(users).where(eq(users.id, id));
    return result[0];
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    const result = await db
      .select()
      .from(users)
      .where(eq(users.email, email));
    return result[0];
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const passwordHash = await hashPassword(insertUser.password);
    const result = await db.insert(users).values({
      name: insertUser.name,
      email: insertUser.email,
      passwordHash,
      role: insertUser.role || "student",
      class: insertUser.class,
    }).returning();
    return result[0];
  }
}

export const storage = new SqliteStorage();
