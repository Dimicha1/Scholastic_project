/**
 * ============================================================================
 * API CLIENT WITH JWT TOKEN MANAGEMENT
 * ============================================================================
 * 
 * This module provides:
 * - Token storage utilities (localStorage)
 * - Authenticated API request function
 * - TanStack Query configuration
 * 
 * AUTHENTICATION FLOW (Exam Defense):
 * 1. User logs in → receives JWT token from /api/auth/login
 * 2. Token stored in localStorage via setToken()
 * 3. All subsequent API calls include "Authorization: Bearer <token>" header
 * 4. On 401 Unauthorized → token is cleared, user redirected to login
 * ============================================================================
 */

import { QueryClient, QueryFunction } from "@tanstack/react-query";

// ============================================================================
// TOKEN MANAGEMENT
// ============================================================================

const TOKEN_KEY = "auth_token";

/**
 * Get JWT token from localStorage
 * Returns null if not logged in
 */
export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

/**
 * Store JWT token after successful login
 * Token is persisted across browser sessions
 */
export function setToken(token: string): void {
  localStorage.setItem(TOKEN_KEY, token);
}

/**
 * Clear token on logout or auth failure
 * Also clears any cached user data
 */
export function clearToken(): void {
  localStorage.removeItem(TOKEN_KEY);
}

/**
 * Check if user has a stored token
 * Note: Token may be expired - server will verify
 */
export function isAuthenticated(): boolean {
  return !!getToken();
}

// ============================================================================
// API REQUEST FUNCTION
// ============================================================================

async function throwIfResNotOk(res: Response) {
  if (!res.ok) {
    let errorMessage = res.statusText;
    try {
      const text = await res.text();
      try {
        const errorData = JSON.parse(text);
        errorMessage = errorData.error || errorData.message || res.statusText;
      } catch {
        // Response not JSON, use raw text
        if (text) errorMessage = text;
      }
    } catch {
      // Could not read response body at all
    }
    throw new Error(`${res.status}: ${errorMessage}`);
  }
}

/**
 * Make authenticated API request
 * 
 * IMPORTANT FOR EXAM DEFENSE:
 * - Automatically includes JWT token if present
 * - Handles both JSON and FormData (for file uploads)
 * - Throws on non-2xx responses with error message
 * 
 * @param method - HTTP method (GET, POST, PUT, DELETE)
 * @param url - API endpoint URL
 * @param data - Request body (object for JSON, FormData for files)
 * @returns Response object
 */
export async function apiRequest(
  method: string,
  url: string,
  data?: unknown | FormData,
): Promise<Response> {
  const token = getToken();

  // Build headers
  const headers: Record<string, string> = {};

  // Add auth token if available
  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  // Add content-type for JSON (not for FormData - browser sets it with boundary)
  if (data && !(data instanceof FormData)) {
    headers["Content-Type"] = "application/json";
  }

  const res = await fetch(url, {
    method,
    headers,
    body: data
      ? (data instanceof FormData ? data : JSON.stringify(data))
      : undefined,
    credentials: "include",
  });

  // Handle 401 Unauthorized - clear token
  if (res.status === 401) {
    clearToken();
  }

  await throwIfResNotOk(res);
  return res;
}

/**
 * Shorthand for GET requests
 */
export async function apiGet<T>(url: string): Promise<T> {
  const res = await apiRequest("GET", url);
  return res.json();
}

/**
 * Shorthand for POST requests
 */
export async function apiPost<T>(url: string, data?: unknown): Promise<T> {
  const res = await apiRequest("POST", url, data);
  return res.json();
}

/**
 * Shorthand for PUT requests
 */
export async function apiPut<T>(url: string, data?: unknown): Promise<T> {
  const res = await apiRequest("PUT", url, data);
  return res.json();
}

/**
 * Shorthand for DELETE requests
 */
export async function apiDelete<T>(url: string): Promise<T> {
  const res = await apiRequest("DELETE", url);
  return res.json();
}

// ============================================================================
// TANSTACK QUERY CONFIGURATION
// ============================================================================

type UnauthorizedBehavior = "returnNull" | "throw";

export const getQueryFn: <T>(options: {
  on401: UnauthorizedBehavior;
}) => QueryFunction<T> =
  ({ on401: unauthorizedBehavior }) =>
    async ({ queryKey }) => {
      const token = getToken();
      const headers: Record<string, string> = {};

      if (token) {
        headers["Authorization"] = `Bearer ${token}`;
      }

      const res = await fetch(queryKey.join("/") as string, {
        headers,
        credentials: "include",
      });

      if (unauthorizedBehavior === "returnNull" && res.status === 401) {
        return null;
      }

      if (res.status === 401) {
        clearToken();
      }

      if (!res.ok) {
        const text = (await res.text()) || res.statusText;
        throw new Error(`${res.status}: ${text}`);
      }

      return await res.json();
    };

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      queryFn: getQueryFn({ on401: "throw" }),
      refetchInterval: false,
      refetchOnWindowFocus: false,
      staleTime: 30000, // 30 seconds - allow some caching but stay relatively fresh
      retry: false,
    },
    mutations: {
      retry: false,
    },
  },
});
