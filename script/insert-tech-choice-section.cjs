const fs = require("fs");
const path = require("path");
const JSZip = require("jszip");

const HEADING_TEXT = "3.5. Аргументация за избора на технологии";

const PARAGRAPHS = [
  "Изборът на използваните технологии е съобразен както с функционалните изисквания на проекта, така и с необходимостта от ясна архитектура, добра поддръжка и лесно бъдещо разширяване. Целта е изграждане на уеб базирана платформа, която да бъде едновременно модерна, надеждна и подходяща за реализация в рамките на учебен и практически проект.",
  "React е избран за разработката на клиентската част поради компонентния си модел, който позволява интерфейсът да бъде разделен на преизползваеми и лесни за поддръжка елементи. TypeScript допълва този подход чрез силна типизация, която намалява вероятността от грешки при работа с потребители, публикации, роли и API отговори. Zustand е използван за управление на глобалното състояние, защото предлага лек и ясен механизъм за синхронизиране на потребителските данни и действията в приложението.",
  "В сървърната част Node.js и Express са избрани поради своята гъвкавост и удобство при изграждане на REST API. Тази комбинация позволява бързо реализиране на маршрутите, логиката за автентикация, проверките за роли и комуникацията с базата данни. Използването на JavaScript/TypeScript технологии както в клиента, така и в сървъра допринася и за по-единен модел на разработка в целия проект.",
  "SQLite е подходящ избор за дипломна разработка, тъй като не изисква отделен сървър, конфигурира се лесно и осигурява напълно достатъчна функционалност за малка до средна по обем система. Drizzle ORM е избран, защото позволява схемата на базата данни да бъде описана типово безопасно чрез TypeScript, което улеснява поддръжката, миграциите и съгласуваността между приложния код и модела на данните.",
  "Сред помощните инструменти важна роля има Vite, който осигурява бързо стартиране на development средата и ефективно изграждане на клиентската част. npm подпомага управлението на зависимостите и скриптовете за разработка, а Git служи за контрол на версиите и проследяване на промените. В обобщение, избраният технологичен стек е подбран така, че да съчетава добра производителност, яснота в структурата и практичност при реализацията на училищна информационна платформа.",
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

function buildParagraph(text, pPr, rPr) {
  return `<w:p>${pPr}<w:r>${rPr}<w:t xml:space="preserve">${escapeXml(text)}</w:t></w:r></w:p>`;
}

async function main() {
  const inputPath = process.argv[2];
  if (!inputPath) {
    throw new Error("Usage: node script/insert-tech-choice-section.cjs <docx-path>");
  }

  const resolvedPath = path.resolve(inputPath);
  const ext = path.extname(resolvedPath);
  const base = path.basename(resolvedPath, ext);
  const dir = path.dirname(resolvedPath);
  const backupPath = path.join(dir, `${base} - BACKUP before 3.5 technology choice section${ext}`);

  fs.copyFileSync(resolvedPath, backupPath);

  const zip = await JSZip.loadAsync(fs.readFileSync(resolvedPath));
  const documentPath = "word/document.xml";
  let xml = await zip.file(documentPath).async("string");

  const paragraphs = [...xml.matchAll(/<w:p\b[\s\S]*?<\/w:p>/g)].map((m) => ({
    xml: m[0],
    index: m.index,
  }));
  const texts = paragraphs.map((p) => extractParagraphText(p.xml));

  const chapter4Index = texts.findIndex((text, index) => index > 100 && text.includes("4. Проектиране и архитектура на системата"));
  if (chapter4Index === -1) {
    throw new Error("Could not locate chapter 4 heading.");
  }

  const existingIndex = texts.findIndex((text, index) => index < chapter4Index && text.includes(HEADING_TEXT));
  if (existingIndex !== -1) {
    console.log("Section 3.5 already exists. No changes made.");
    return;
  }

  const headingTemplate = paragraphs[chapter4Index - 5]?.xml || paragraphs[chapter4Index - 1].xml;
  const bodyTemplate = paragraphs[chapter4Index - 1].xml;

  const headingPPr = cloneParagraphProperties(
    headingTemplate,
    '<w:pPr><w:spacing w:before="240" w:after="120"/><w:outlineLvl w:val="2"/></w:pPr>'
  );
  const headingRPr = cloneRunProperties(
    headingTemplate,
    '<w:rPr><w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman" w:cs="Times New Roman"/><w:b/><w:sz w:val="28"/><w:szCs w:val="28"/><w:lang w:val="bg-BG"/></w:rPr>'
  );

  const bodyPPr = cloneParagraphProperties(
    bodyTemplate,
    '<w:pPr><w:spacing w:after="120" w:line="360" w:lineRule="auto"/><w:jc w:val="both"/><w:ind w:firstLine="709"/></w:pPr>'
  );
  const bodyRPr = cloneRunProperties(
    bodyTemplate,
    '<w:rPr><w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman" w:cs="Times New Roman"/><w:sz w:val="24"/><w:szCs w:val="24"/><w:lang w:val="bg-BG"/></w:rPr>'
  );

  const snippet = [
    buildParagraph(HEADING_TEXT, headingPPr, headingRPr),
    ...PARAGRAPHS.map((paragraph) => buildParagraph(paragraph, bodyPPr, bodyRPr)),
  ].join("");

  const insertOffset = paragraphs[chapter4Index].index;
  xml = xml.slice(0, insertOffset) + snippet + xml.slice(insertOffset);

  zip.file(documentPath, xml);
  fs.writeFileSync(resolvedPath, await zip.generateAsync({ type: "nodebuffer" }));

  console.log(`Updated document: ${resolvedPath}`);
  console.log(`Backup created: ${backupPath}`);
}

main().catch((error) => {
  console.error(error.message || error);
  process.exit(1);
});
