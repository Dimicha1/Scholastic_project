const fs = require("fs");
const path = require("path");
const JSZip = require("jszip");

function escapeXml(text) {
  return String(text)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}

function paragraph(text, opts = {}) {
  const italic = opts.italic ? "<w:i/>" : "";
  const bold = opts.bold ? "<w:b/>" : "";
  const align = opts.center ? "center" : opts.left ? "left" : "both";
  const firstIndent = opts.noIndent ? "" : '<w:ind w:firstLine="709"/>';
  return `<w:p><w:pPr><w:spacing w:after="${opts.after ?? 120}" w:line="360" w:lineRule="auto"/><w:jc w:val="${align}"/>${firstIndent}</w:pPr><w:r><w:rPr><w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman" w:cs="Times New Roman"/>${bold}${italic}<w:sz w:val="${opts.size ?? 24}"/><w:szCs w:val="${opts.size ?? 24}"/><w:lang w:val="bg-BG"/></w:rPr><w:t xml:space="preserve">${escapeXml(text)}</w:t></w:r></w:p>`;
}

function insertAfterHeading(xml, headingNumber, snippet) {
  const regex = new RegExp(`(<w:p\\b[\\s\\S]*?${headingNumber.replace(".", "\\.")}[\\s\\S]*?<\\/w:p>)`, "i");
  const match = xml.match(regex);
  if (!match) {
    throw new Error(`Could not find heading ${headingNumber}`);
  }
  return xml.replace(regex, `$1${snippet}`);
}

async function main() {
  const inputPath = process.argv[2];
  if (!inputPath) {
    console.error("Usage: node script/add-clarifying-text-to-diploma.cjs <docx-path>");
    process.exit(1);
  }

  const resolved = path.resolve(inputPath);
  const dir = path.dirname(resolved);
  const ext = path.extname(resolved);
  const base = path.basename(resolved, ext);
  const backupPath = path.join(dir, `${base} - BACKUP before added clarification text${ext}`);

  fs.copyFileSync(resolved, backupPath);

  const zip = await JSZip.loadAsync(fs.readFileSync(resolved));
  const docPath = "word/document.xml";
  let xml = await zip.file(docPath).async("string");

  const additions = [
    {
      heading: "4.1",
      text:
        "Избраната архитектурна организация има и важно практическо предимство от гледна точка на поддръжката. Чрез ясно разграничаване между потребителски интерфейс, бизнес логика и слой за достъп до данни се намалява рискът от пряко смесване на отговорности в кода. Това улеснява бъдещи промени по отделни модули, например разширяване на административния панел, добавяне на нови филтри или подмяна на начина за съхранение на данни, без да се налага цялостно преработване на системата.",
    },
    {
      heading: "6.2",
      text:
        "Освен стандартната проверка на коректното изпълнение на отделни операции, при разработката е важно да се проследява и поведението на системата при невалидни входни данни и гранични случаи. Такива са например опит за достъп без валиден токен, създаване на публикация без задължителни полета, промяна на роля от неоторизиран потребител или зареждане на съдържание с ограничена видимост. Подобни проверки са съществени, защото показват не само дали приложението работи, но и дали реагира предвидимо и сигурно при неправилна употреба.",
    },
    {
      heading: "7.",
      text:
        "От практическа гледна точка проектът демонстрира, че чрез съвременни уеб технологии може да бъде изградена реално приложима училищна система с ясно дефинирани роли, контрол на съдържанието и възможности за надграждане. Това превръща разработката не само в учебна задача, но и в пример за софтуерно решение, което може да бъде адаптирано към нуждите на конкретна образователна институция.",
    },
  ];

  for (const item of additions) {
    xml = insertAfterHeading(xml, item.heading, paragraph(item.text));
  }

  zip.file(docPath, xml);
  fs.writeFileSync(resolved, await zip.generateAsync({ type: "nodebuffer" }));

  console.log(`Updated document: ${resolved}`);
  console.log(`Backup created: ${backupPath}`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
