const fs = require("fs");
const path = require("path");
const JSZip = require("jszip");

const SORTED_ITEMS = [
  "1. bcrypt / bcryptjs Documentation - документация и материали за хеширане на пароли.",
  "2. date-fns Documentation - документация за работа с дати.",
  "3. Drizzle ORM Documentation - документация за работа с Drizzle ORM.",
  "4. Express.js Guide - официална документация за Express.js.",
  "5. Git Documentation - официална документация на Git.",
  "6. JSON Web Token Introduction and Libraries Documentation - документация и материали за JWT.",
  "7. Multer Documentation - документация за качване на файлове.",
  "8. Node.js Documentation - официална документация на Node.js.",
  "9. npm Documentation - официална документация на npm.",
  "10. React Documentation - официална документация на React.",
  "11. SQLite Documentation - официална документация на SQLite.",
  "12. Tailwind CSS Documentation - официална документация за Tailwind CSS.",
  "13. TanStack Query Documentation - документация за асинхронни заявки и кеширане.",
  "14. TypeScript Handbook - официална документация на TypeScript.",
  "15. Zustand Documentation - документация за глобално състояние.",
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

function buildParagraph(text, pPr, rPr) {
  return `<w:p>${pPr}<w:r>${rPr}<w:t xml:space="preserve">${escapeXml(text)}</w:t></w:r></w:p>`;
}

async function main() {
  const inputPath = process.argv[2];
  if (!inputPath) {
    throw new Error("Usage: node script/renumber-literature-list.cjs <docx-path>");
  }

  const resolvedPath = path.resolve(inputPath);
  const ext = path.extname(resolvedPath);
  const dir = path.dirname(resolvedPath);
  const base = path.basename(resolvedPath, ext);
  const backupPath = path.join(dir, `${base} - BACKUP before literature renumbering${ext}`);

  fs.copyFileSync(resolvedPath, backupPath);

  const zip = await JSZip.loadAsync(fs.readFileSync(resolvedPath));
  const documentPath = "word/document.xml";
  let xml = await zip.file(documentPath).async("string");

  const paragraphs = [...xml.matchAll(/<w:p\b[\s\S]*?<\/w:p>/g)].map((m) => ({ xml: m[0], index: m.index }));
  const texts = paragraphs.map((p) => extractParagraphText(p.xml));

  const headingIndex = texts.findIndex((t) => t.includes("8.") && t.includes("литература"));
  const firstItemIndex = texts.findIndex((t, i) => i > headingIndex && t.includes("bcrypt / bcryptjs Documentation"));
  const nextSectionIndex = texts.findIndex((t, i) => i > firstItemIndex && t.includes("9."));

  if (headingIndex === -1 || firstItemIndex === -1 || nextSectionIndex === -1) {
    throw new Error("Could not locate the literature section boundaries.");
  }

  const templateXml = paragraphs[firstItemIndex].xml;
  const pPrMatch = templateXml.match(/<w:pPr\b[\s\S]*?<\/w:pPr>/);
  const rPrMatch = templateXml.match(/<w:rPr\b[\s\S]*?<\/w:rPr>/);

  if (!pPrMatch || !rPrMatch) {
    throw new Error("Could not extract formatting from the literature list.");
  }

  const replacement = SORTED_ITEMS.map((item) => buildParagraph(item, pPrMatch[0], rPrMatch[0])).join("");
  const startOffset = paragraphs[firstItemIndex].index;
  const endOffset = paragraphs[nextSectionIndex].index;

  xml = xml.slice(0, startOffset) + replacement + xml.slice(endOffset);

  zip.file(documentPath, xml);
  fs.writeFileSync(resolvedPath, await zip.generateAsync({ type: "nodebuffer" }));

  console.log(`Updated document: ${resolvedPath}`);
  console.log(`Backup created: ${backupPath}`);
}

main().catch((error) => {
  console.error(error.message || error);
  process.exit(1);
});
