/**
 * ============================================================================
 * CLASSES PAGE - Grid of school classes
 * ============================================================================
 * 
 * Displays a grid of class buttons (8A-12A, 8B-12B, etc.).
 * Clicking a class navigates to /classes/:className to show
 * posts targeted at that class.
 * ============================================================================
 */

import { useEffect, useState } from "react";
import { Link } from "wouter";
import { Navbar } from "@/components/nav";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { GraduationCap, Users } from "lucide-react";
import { apiGet } from "@/lib/queryClient";

const CLASS_GRADES = ["8", "9", "10", "11", "12"];
const CLASS_SECTIONS = ["А", "Б", "В", "Г"];

export default function ClassesPage() {
    const [counts, setCounts] = useState<Record<string, number>>({});

    useEffect(() => {
        apiGet<{ counts: Record<string, number> }>("/api/posts/counts-by-class")
            .then((data) => setCounts(data.counts))
            .catch((err) => console.error("Failed to load class counts:", err));
    }, []);

    return (
        <div className="min-h-screen bg-muted/30">
            <Navbar />

            <main className="w-full max-w-5xl mx-auto py-8 px-4">
                {/* Header */}
                <div className="flex items-center gap-3 mb-8">
                    <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center">
                        <GraduationCap className="h-5 w-5 text-primary" />
                    </div>
                    <div>
                        <h1 className="text-3xl font-bold font-serif text-primary">Класове</h1>
                        <p className="text-sm text-muted-foreground">Изберете клас, за да видите публикациите за него</p>
                    </div>
                </div>

                {/* Class Grid */}
                <div className="space-y-6">
                    {CLASS_GRADES.map((grade) => (
                        <Card key={grade} className="border-none shadow-sm bg-card/50 backdrop-blur-sm">
                            <CardHeader className="pb-3">
                                <CardTitle className="text-lg flex items-center gap-2">
                                    <Users className="h-4 w-4 text-primary" />
                                    {grade} клас
                                </CardTitle>
                            </CardHeader>
                            <CardContent>
                                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                                    {CLASS_SECTIONS.map((section) => {
                                        const className = `${grade}${section}`;
                                        return (
                                            <Link key={className} href={`/classes/${className}`}>
                                                <div className="group relative overflow-hidden rounded-xl border bg-background py-6 px-4 text-center cursor-pointer transition-all duration-200 hover:shadow-md hover:border-primary/50 hover:bg-primary/5">
                                                    <div className="text-2xl font-bold text-primary group-hover:scale-110 transition-transform">
                                                        {className}
                                                    </div>
                                                    {counts[className] > 0 && (
                                                        <div className="text-xs text-muted-foreground mt-1">
                                                            {counts[className]} {counts[className] === 1 ? "публикация" : "публикации"}
                                                        </div>
                                                    )}

                                                </div>
                                            </Link>
                                        );
                                    })}
                                </div>
                            </CardContent>
                        </Card>
                    ))}
                </div>
            </main>
        </div>
    );
}
