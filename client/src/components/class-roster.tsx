/**
 * ============================================================================
 * CLASS ROSTER COMPONENT
 * ============================================================================
 *
 * Displays a list of students enrolled in a given class.
 * Visible ONLY to teachers and admins (enforced on both server and client).
 *
 * Features:
 * - Student count badge
 * - Scrollable list with avatar, name, email
 * - Loading spinner
 * - Empty state message
 *
 * Usage:
 *   <ClassRoster classId="8А" />
 * ============================================================================
 */

import { useEffect, useState } from "react";
import { UserAvatar } from "@/components/UserAvatar";
import { apiGet } from "@/lib/queryClient";
import { Loader2, Users, UserX } from "lucide-react";

interface Student {
    id: string;
    name: string;
    email: string;
    avatarUrl: string | null;
}

interface ClassRosterProps {
    classId: string;
}

export function ClassRoster({ classId }: ClassRosterProps) {
    const [students, setStudents] = useState<Student[]>([]);
    const [count, setCount] = useState(0);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        if (!classId) return;

        setIsLoading(true);
        setError(null);

        apiGet<{ students: Student[]; count: number }>(
            `/api/classes/${encodeURIComponent(classId)}/students`
        )
            .then((data) => {
                setStudents(data.students);
                setCount(data.count);
            })
            .catch((err) => {
                console.error("Failed to load students:", err);
                setError("Неуспешно зареждане на ученици");
            })
            .finally(() => setIsLoading(false));
    }, [classId]);

    return (
        <div className="rounded-xl border bg-card shadow-sm">
            {/* Header with count badge */}
            <div className="flex items-center gap-2 px-4 py-3 border-b">
                <Users className="h-4 w-4 text-primary" />
                <h3 className="text-sm font-semibold text-foreground">Ученици</h3>
                {!isLoading && !error && (
                    <span className="ml-auto inline-flex items-center rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-medium text-primary">
                        {count}
                    </span>
                )}
            </div>

            {/* Content */}
            <div className="max-h-[420px] overflow-y-auto">
                {isLoading ? (
                    <div className="flex flex-col items-center justify-center py-10">
                        <Loader2 className="h-6 w-6 animate-spin text-primary" />
                        <p className="text-xs text-muted-foreground mt-2">Зареждане…</p>
                    </div>
                ) : error ? (
                    <div className="flex flex-col items-center justify-center py-10 text-center px-4">
                        <UserX className="h-8 w-8 text-destructive/40 mb-2" />
                        <p className="text-sm text-destructive">{error}</p>
                    </div>
                ) : students.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-10 text-center px-4">
                        <UserX className="h-8 w-8 text-muted-foreground/30 mb-2" />
                        <p className="text-sm text-muted-foreground">
                            Няма намерени ученици в този клас
                        </p>
                    </div>
                ) : (
                    <ul className="divide-y">
                        {students.map((student) => (
                            <li
                                key={student.id}
                                className="flex items-center gap-3 px-4 py-3 hover:bg-muted/50 transition-colors"
                            >
                                <UserAvatar
                                    name={student.name}
                                    image={student.avatarUrl}
                                    size="sm"
                                />
                                <div className="min-w-0 flex-1">
                                    <p className="text-sm font-medium text-foreground truncate">
                                        {student.name}
                                    </p>
                                    <p className="text-xs text-muted-foreground truncate">
                                        {student.email}
                                    </p>
                                </div>
                            </li>
                        ))}
                    </ul>
                )}
            </div>
        </div>
    );
}
