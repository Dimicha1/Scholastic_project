const fs = require("fs");
const path = require("path");
const JSZip = require("jszip");

const SNIPPETS = [
  {
    heading: "3.1.",
    nextHeading: "3.2.",
    intro:
      "Кратък пример за TypeScript модел показва как силната типизация описва структурата на публикациите още на ниво клиентска логика.",
    code: [
      'type VisibilityScope = "global" | "teachers_only" | "class_only";',
      "",
      "export interface Post {",
      "  id: string;",
      "  title: string;",
      "  content: string;",
      "  author_id: string;",
      "  visibility_scope: VisibilityScope;",
      "  target_class: string | null;",
      "  is_approved: boolean;",
      "}",
    ],
  },
  {
    heading: "3.3.",
    nextHeading: "3.4.",
    intro:
      "Следният фрагмент илюстрира как чрез Drizzle ORM таблицата users се описва декларативно и типово безопасно върху SQLite.",
    code: [
      'import { sqliteTable, text } from "drizzle-orm/sqlite-core";',
      "",
      'export const users = sqliteTable("users", {',
      '  id: text("id").primaryKey(),',
      '  email: text("email").notNull().unique(),',
      '  password_hash: text("password_hash").notNull(),',
      '  role: text("role", {',
      '    enum: ["student", "teacher", "admin"],',
      '  }).notNull().default("student"),',
      "});",
    ],
  },
  {
    heading: "5.2.",
    nextHeading: "5.3.",
    intro:
      "При регистрация паролата не се записва в чист вид, а първо се хешира със bcrypt, което повишава сигурността на потребителските акаунти.",
    code: [
      'import bcrypt from "bcryptjs";',
      'import type { Request, Response } from "express";',
      "",
      "export async function registerUser(req: Request, res: Response) {",
      "  const { email, password } = req.body;",
      '  const passwordHash = await bcrypt.hash(password, 12);',
      "",
      "  const user = await storage.createUser({",
      "    email,",
      "    passwordHash,",
      '    role: "student",',
      "  });",
      "",
      "  res.status(201).json({ id: user.id, email: user.email });",
      "}",
    ],
  },
  {
    heading: "5.3.",
    nextHeading: "5.4.",
    intro:
      "В клиентската част условното визуализиране позволява административни действия да се показват само на потребители с подходяща роля.",
    code: [
      'import { useAuthStore } from "@/stores/useAuthStore";',
      "",
      "type Props = { onApprove: () => void };",
      "",
      "export function ApprovePostButton({ onApprove }: Props) {",
      "  const user = useAuthStore((state) => state.user);",
      "",
      '  if (user?.role !== "admin") return null;',
      "",
      '  return <button onClick={onApprove}>Approve Post</button>;',
      "}",
    ],
  },
];

function escapeXml(text) {
  return String(text)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}

function extractParagraphText(paragraphXml) {
  return [...paragraphXml.matchAll(/<w:t\b[^>]*>([\s\S]*?)<\/w:t>/g)]
    .map((match) => match[1])
    .join("");
}

function cloneParagraphProperties(templateXml, fallback) {
  const match = templateXml.match(/<w:pPr\b[\s\S]*?<\/w:pPr>/);
  return match ? match[0] : fallback;
}

function cloneRunProperties(templateXml, fallback) {
  const match = templateXml.match(/<w:rPr\b[\s\S]*?<\/w:rPr>/);
  return match ? match[0] : fallback;
}

function buildTextParagraph(text, pPr, rPr) {
  return `<w:p>${pPr}<w:r>${rPr}<w:t xml:space="preserve">${escapeXml(text)}</w:t></w:r></w:p>`;
}

function buildCodeParagraph(line) {
  const safeLine = line.length > 0 ? line : " ";
  return [
    "<w:p>",
    '<w:pPr><w:spacing w:after="0" w:line="240" w:lineRule="auto"/><w:jc w:val="left"/><w:ind w:left="567"/></w:pPr>',
    "<w:r>",
    '<w:rPr><w:rFonts w:ascii="Consolas" w:hAnsi="Consolas" w:cs="Consolas"/><w:sz w:val="18"/><w:szCs w:val="18"/><w:lang w:val="en-US"/></w:rPr>',
    `<w:t xml:space="preserve">${escapeXml(safeLine)}</w:t>`,
    "</w:r>",
    "</w:p>",
  ].join("");
}

function buildSpacerParagraph() {
  return '<w:p><w:pPr><w:spacing w:after="80" w:line="240" w:lineRule="auto"/></w:pPr></w:p>';
}

async function main() {
  const inputPath = process.argv[2];
  if (!inputPath) {
    throw new Error("Usage: node script/insert-code-snippets-into-thesis.cjs <docx-path>");
  }

  const resolvedPath = path.resolve(inputPath);
  const ext = path.extname(resolvedPath);
  const base = path.basename(resolvedPath, ext);
  const dir = path.dirname(resolvedPath);
  const backupPath = path.join(dir, `${base} - BACKUP before code snippet insertion${ext}`);

  fs.copyFileSync(resolvedPath, backupPath);

  const zip = await JSZip.loadAsync(fs.readFileSync(resolvedPath));
  const documentPath = "word/document.xml";
  let xml = await zip.file(documentPath).async("string");

  const paragraphs = [...xml.matchAll(/<w:p\b[\s\S]*?<\/w:p>/g)];
  const texts = paragraphs.map((match) => extractParagraphText(match[0]));

  const insertions = [];

  for (const snippet of SNIPPETS) {
    const headingIndex = texts.findIndex((text, index) => index > 100 && text.includes(snippet.heading));
    const nextHeadingIndex = texts.findIndex((text, index) => index > headingIndex && text.includes(snippet.nextHeading));

    if (headingIndex === -1 || nextHeadingIndex === -1) {
      throw new Error(`Could not locate section ${snippet.heading} or ${snippet.nextHeading}`);
    }

    const sectionTexts = texts.slice(headingIndex + 1, nextHeadingIndex);
    if (sectionTexts.some((text) => text.includes(snippet.intro.slice(0, 40)))) {
      continue;
    }

    const templateParagraphXml = paragraphs[Math.max(headingIndex + 1, nextHeadingIndex - 1)][0];
    const textPPr = cloneParagraphProperties(
      templateParagraphXml,
      '<w:pPr><w:spacing w:after="120" w:line="360" w:lineRule="auto"/><w:jc w:val="both"/><w:ind w:firstLine="709"/></w:pPr>'
    );
    const textRPr = cloneRunProperties(
      templateParagraphXml,
      '<w:rPr><w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman" w:cs="Times New Roman"/><w:sz w:val="24"/><w:szCs w:val="24"/><w:lang w:val="bg-BG"/></w:rPr>'
    );

    const introXml = buildTextParagraph(snippet.intro, textPPr, textRPr);
    const codeXml = snippet.code.map(buildCodeParagraph).join("");
    const blockXml = introXml + codeXml + buildSpacerParagraph();

    insertions.push({
      offset: paragraphs[nextHeadingIndex].index,
      xml: blockXml,
    });
  }

  insertions
    .sort((a, b) => b.offset - a.offset)
    .forEach((insertion) => {
      xml = xml.slice(0, insertion.offset) + insertion.xml + xml.slice(insertion.offset);
    });

  zip.file(documentPath, xml);
  fs.writeFileSync(resolvedPath, await zip.generateAsync({ type: "nodebuffer" }));

  console.log(`Updated document: ${resolvedPath}`);
  console.log(`Backup created: ${backupPath}`);
  console.log(`Inserted sections: ${insertions.length}`);
}

main().catch((error) => {
  console.error(error.message || error);
  process.exit(1);
});
