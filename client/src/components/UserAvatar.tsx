/**
 * ============================================================================
 * USER AVATAR COMPONENT
 * ============================================================================
 *
 * Reusable avatar component that:
 * - Shows the uploaded profile image if available
 * - Falls back to initials on a gradient background
 *
 * Usage:
 *   <UserAvatar name="Ivan Petrov" image="/uploads/avatars/123.jpg" size="md" />
 *   <UserAvatar name="Ivan Petrov" size="sm" />  // initials fallback
 * ============================================================================
 */

interface UserAvatarProps {
    name: string;
    image?: string | null;
    size?: "xs" | "sm" | "md" | "lg" | "xl" | "2xl";
    className?: string;
}

const sizeClasses: Record<string, { container: string; text: string }> = {
    xs: { container: "h-6 w-6", text: "text-[10px]" },
    sm: { container: "h-8 w-8", text: "text-xs" },
    md: { container: "h-10 w-10", text: "text-sm" },
    lg: { container: "h-16 w-16", text: "text-xl" },
    xl: { container: "h-24 w-24", text: "text-3xl" },
    "2xl": { container: "h-32 w-32", text: "text-5xl" },
};

/**
 * Extract initials from a full name.
 * "Ivan Petrov" → "IP"
 * "Ivan" → "I"
 */
function getInitials(name: string): string {
    if (!name) return "?";
    const parts = name.trim().split(/\s+/);
    if (parts.length >= 2) {
        return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
    }
    return parts[0][0].toUpperCase();
}

export function UserAvatar({ name, image, size = "md", className = "" }: UserAvatarProps) {
    const s = sizeClasses[size] || sizeClasses.md;

    if (image) {
        return (
            <img
                src={image}
                alt={name}
                className={`${s.container} rounded-full object-cover shrink-0 ${className}`}
            />
        );
    }

    return (
        <div
            className={`${s.container} rounded-full bg-gradient-to-br from-primary to-primary/70 text-primary-foreground flex items-center justify-center font-semibold shrink-0 ${s.text} ${className}`}
        >
            {getInitials(name)}
        </div>
    );
}
