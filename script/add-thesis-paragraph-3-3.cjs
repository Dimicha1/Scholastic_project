const fs = require("fs");
const path = require("path");
const JSZip = require("jszip");

const NEW_PARAGRAPH =
  "Съществено предимство на избраната комбинация между SQLite и Drizzle ORM е, че структурата на данните се поддържа централизирано чрез общата схема и инструментите на drizzle-kit. Това улеснява синхронизирането на таблиците, управлението на промените по модела и бъдещото разширяване на системата с нови полета, ограничения и релации. По този начин се намалява рискът от разминаване между приложния код и реалната база данни, а архитектурата остава по-устойчива и лесна за поддръжка.";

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

function buildParagraphFromTemplate(templateXml, text) {
  const pPrMatch = templateXml.match(/<w:pPr\b[\s\S]*?<\/w:pPr>/);
  const rPrMatch = templateXml.match(/<w:rPr\b[\s\S]*?<\/w:rPr>/);

  if (!pPrMatch || !rPrMatch) {
    throw new Error("Could not extract paragraph formatting from template.");
  }

  return [
    "<w:p>",
    pPrMatch[0],
    "<w:r>",
    rPrMatch[0],
    `<w:t xml:space="preserve">${escapeXml(text)}</w:t>`,
    "</w:r>",
    "</w:p>",
  ].join("");
}

async function main() {
  const inputPath = process.argv[2];
  if (!inputPath) {
    throw new Error("Usage: node script/add-thesis-paragraph-3-3.cjs <docx-path>");
  }

  const resolvedPath = path.resolve(inputPath);
  const extension = path.extname(resolvedPath);
  const baseName = path.basename(resolvedPath, extension);
  const directory = path.dirname(resolvedPath);
  const backupPath = path.join(directory, `${baseName} - BACKUP before 3.3 paragraph update${extension}`);

  fs.copyFileSync(resolvedPath, backupPath);

  const zip = await JSZip.loadAsync(fs.readFileSync(resolvedPath));
  const documentPath = "word/document.xml";
  const xml = await zip.file(documentPath).async("string");

  const paragraphs = [...xml.matchAll(/<w:p\b[\s\S]*?<\/w:p>/g)];
  const texts = paragraphs.map((match) => extractParagraphText(match[0]));

  const headingIndex = texts.findIndex((text, index) => index > 100 && text.includes("3.3") && text.includes("База данни и ORM"));
  const nextHeadingIndex = texts.findIndex((text, index) => index > headingIndex && text.includes("3.4."));

  if (headingIndex === -1 || nextHeadingIndex === -1) {
    throw new Error("Could not locate section 3.3 or section 3.4 in the document.");
  }

  const alreadyInserted = texts
    .slice(headingIndex + 1, nextHeadingIndex)
    .some((text) => text.includes("drizzle-kit") && text.includes("структурата на данните"));

  if (alreadyInserted) {
    console.log("The paragraph already exists. No changes made.");
    return;
  }

  const templateParagraph = paragraphs[nextHeadingIndex - 1][0];
  const insertionXml = buildParagraphFromTemplate(templateParagraph, NEW_PARAGRAPH);
  const insertBeforeOffset = paragraphs[nextHeadingIndex].index;
  const updatedXml = xml.slice(0, insertBeforeOffset) + insertionXml + xml.slice(insertBeforeOffset);

  zip.file(documentPath, updatedXml);
  fs.writeFileSync(resolvedPath, await zip.generateAsync({ type: "nodebuffer" }));

  console.log(`Updated document: ${resolvedPath}`);
  console.log(`Backup created: ${backupPath}`);
}

main().catch((error) => {
  console.error(error.message || error);
  process.exit(1);
});
