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
  const align = opts.center ? "center" : opts.left ? "left" : "both";
  const firstIndent = opts.noIndent ? "" : '<w:ind w:firstLine="709"/>';
  return `<w:p><w:pPr><w:spacing w:after="${opts.after ?? 120}" w:line="360" w:lineRule="auto"/><w:jc w:val="${align}"/>${firstIndent}</w:pPr><w:r><w:rPr><w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman" w:cs="Times New Roman"/><w:sz w:val="${opts.size ?? 24}"/><w:szCs w:val="${opts.size ?? 24}"/><w:lang w:val="bg-BG"/></w:rPr><w:t xml:space="preserve">${escapeXml(text)}</w:t></w:r></w:p>`;
}

async function main() {
  const inputPath = process.argv[2];
  if (!inputPath) {
    console.error("Usage: node script/add-paragraph-to-3-3-db-orm.cjs <docx-path>");
    process.exit(1);
  }

  const resolved = path.resolve(inputPath);
  const dir = path.dirname(resolved);
  const ext = path.extname(resolved);
  const base = path.basename(resolved, ext);
  const backupPath = path.join(dir, `${base} - BACKUP before 3.3 paragraph update${ext}`);

  fs.copyFileSync(resolved, backupPath);

  const zip = await JSZip.loadAsync(fs.readFileSync(resolved));
  const docPath = "word/document.xml";
  let xml = await zip.file(docPath).async("string");

  const heading = "3.3. База данни и ORM";
  const regex = new RegExp(`(<w:p\\b[\\s\\S]*?${heading.replaceAll(".", "\\.")}[\\s\\S]*?<\\/w:p>)`, "i");
  if (!regex.test(xml)) {
    throw new Error("Could not find section 3.3 heading");
  }

  const text =
    "Използването на ORM слой има съществено значение и за качеството на разработката, тъй като създава по-ясна връзка между програмния код и структурата на базата данни. Чрез Drizzle ORM таблиците, полетата и типовете данни се описват по декларативен начин в TypeScript, което намалява вероятността от несъответствия между логиката на приложението и реалната схема на данните. Това улеснява както разработката и бъдещата поддръжка, така и проследяването на релациите между основните обекти в системата, като потребители, публикации, коментари и харесвания.";

  xml = xml.replace(regex, `$1${paragraph(text)}`);

  zip.file(docPath, xml);
  fs.writeFileSync(resolved, await zip.generateAsync({ type: "nodebuffer" }));

  console.log(`Updated document: ${resolved}`);
  console.log(`Backup created: ${backupPath}`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
