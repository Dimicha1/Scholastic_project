/**
 * ============================================================================
 * SEED STUDENTS - Mock Data Generator
 * ============================================================================
 * 
 * Populates the database with 3 mock students per class.
 * Classes: 8А–12Г (5 grades × 4 sections = 20 classes = 60 students)
 * 
 * Safe to re-run: skips if email already exists.
 * Default password: Student123!
 * 
 * Usage: npx tsx server/seedStudents.ts
 * ============================================================================
 */

import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
import { users } from "@shared/schema";
import { hashPassword } from "./auth";
import { eq } from "drizzle-orm";

// Create our own connection so we can close it when done
const sqlite = new Database("./local.db");
const db = drizzle(sqlite);

// ── Bulgarian name pools ──
const FIRST_NAMES_MALE = [
    "Иван", "Георги", "Димитър", "Николай", "Петър",
    "Александър", "Стефан", "Мартин", "Калоян", "Борис",
    "Христо", "Тодор", "Васил", "Красимир", "Емил",
];

const FIRST_NAMES_FEMALE = [
    "Мария", "Ивана", "Елена", "Десислава", "Габриела",
    "Виктория", "Николета", "Петя", "Силвия", "Радостина",
    "Йоана", "Теодора", "Антония", "Камелия", "Надежда",
];

const LAST_NAMES_MALE = [
    "Иванов", "Петров", "Георгиев", "Димитров", "Тодоров",
    "Николов", "Стоянов", "Христов", "Василев", "Атанасов",
    "Колев", "Маринов", "Попов", "Йорданов", "Костов",
];

const LAST_NAMES_FEMALE = [
    "Иванова", "Петрова", "Георгиева", "Димитрова", "Тодорова",
    "Николова", "Стоянова", "Христова", "Василева", "Атанасова",
    "Колева", "Маринова", "Попова", "Йорданова", "Костова",
];

const CLASS_GRADES = ["8", "9", "10", "11", "12"];
const CLASS_SECTIONS = ["А", "Б", "В", "Г"];
const DEFAULT_PASSWORD = "Student123!";
const STUDENTS_PER_CLASS = 3;

async function seedStudents() {
    console.log("🎓 Seeding students...\n");

    const passwordHash = await hashPassword(DEFAULT_PASSWORD);
    let created = 0;
    let skipped = 0;

    for (const grade of CLASS_GRADES) {
        for (const section of CLASS_SECTIONS) {
            const className = `${grade}${section}`;

            for (let i = 1; i <= STUDENTS_PER_CLASS; i++) {
                // Alternate male/female names
                const isMale = i % 2 !== 0;
                const firstNames = isMale ? FIRST_NAMES_MALE : FIRST_NAMES_FEMALE;
                const lastNames = isMale ? LAST_NAMES_MALE : LAST_NAMES_FEMALE;

                const firstName = firstNames[(i - 1) % firstNames.length];
                const lastName = lastNames[((i - 1) + CLASS_SECTIONS.indexOf(section)) % lastNames.length];
                const name = `${firstName} ${lastName}`;
                const email = `student${i}_${className}@school.bg`;

                // Check if already exists
                const existing = await db.select({ id: users.id })
                    .from(users)
                    .where(eq(users.email, email));

                if (existing.length > 0) {
                    skipped++;
                    continue;
                }

                await db.insert(users).values({
                    name,
                    email,
                    passwordHash,
                    role: "student",
                    class: className,
                });
                created++;
            }
            console.log(`  ✅ ${className}: ${STUDENTS_PER_CLASS} students`);
        }
    }

    console.log(`\n🎉 Done! Created ${created} students, skipped ${skipped} (already existed).`);
    sqlite.close();
    process.exit(0);
}

seedStudents().catch((err) => {
    console.error("❌ Seeding failed:", err);
    sqlite.close();
    process.exit(1);
});
