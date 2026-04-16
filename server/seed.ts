
import { db } from "./storage";
import { users, posts, comments, likes } from "@shared/schema";
import { hashPassword } from "./auth";

async function seed() {
    console.log("Seeding database...");

    // clear existing data (optional, but good for testing)
    // await db.delete(likes);
    // await db.delete(comments);
    // await db.delete(posts);
    // await db.delete(users);

    // 1. Create Students
    const students = [
        {
            name: "Ivan Petrov",
            email: "ivan.petrov@school.bg",
            password: "password123",
            role: "student" as const,
            class: "10A",
        },
        {
            name: "Maria Georgieva",
            email: "maria.georgieva@school.bg",
            password: "password123",
            role: "student" as const,
            class: "11B",
        },
        {
            name: "Stefan Dimitrov",
            email: "stefan.dimitrov@school.bg",
            password: "password123",
            role: "student" as const,
            class: "12V",
        },
    ];

    const createdUsers = [];

    for (const student of students) {
        const passwordHash = await hashPassword(student.password);
        const [user] = await db.insert(users).values({
            ...student,
            passwordHash,
        }).returning();
        createdUsers.push(user);
        console.log(`Created user: ${user.name} (${user.email})`);
    }

    // 2. Create Posts for each student
    const samplePosts = [
        {
            title: "Football Tournament",
            content: "Hey everyone, we are organizing a football tournament next Saturday. Who wants to join?",
            category: "event" as const,
            visibilityScope: "global" as const,
        },
        {
            title: "Math Homework Help",
            content: "I'm struggling with the quadratic equations. Can anyone help me after school?",
            category: "general" as const,
            visibilityScope: "class_only" as const,
            // targetClass will be set based on user's class
        },
        {
            title: "Lost Jacket",
            content: "I lost my blue jacket in the gym. If anyone finds it, please let me know!",
            category: "announcement" as const,
            visibilityScope: "global" as const,
        },
    ];

    for (const user of createdUsers) {
        for (const postData of samplePosts) {
            // Randomly skip some posts to make it look natural
            if (Math.random() > 0.7) continue;

            const isClassOnly = postData.visibilityScope === "class_only";

            await db.insert(posts).values({
                title: postData.title,
                content: postData.content,
                category: postData.category,
                visibilityScope: postData.visibilityScope,
                targetClass: isClassOnly ? user.class : undefined,
                authorId: user.id,
                isApproved: true, // Auto-approve for testing seed
                createdAt: new Date().toISOString(),
            });
            console.log(`Created post by ${user.name}: ${postData.title}`);
        }
    }

    console.log("Seeding complete!");
    process.exit(0);
}

seed().catch((err) => {
    console.error("Seeding failed:", err);
    process.exit(1);
});
