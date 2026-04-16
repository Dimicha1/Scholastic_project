const fs = require("fs");
const path = require("path");
const JSZip = require("jszip");

function paragraphContainsHeading(xml, headingNumber) {
  const safe = headingNumber.replace(".", "\\.");
  return new RegExp(
    `<w:p[\\s\\S]*?<w:t[^>]*>${safe}(?:\\.|)\\s`,
    "i"
  ).test(xml);
}

function findSectionStart(docXml, headingNumber) {
  const safe = headingNumber.replace(".", "\\.");
  const regex = new RegExp(
    `<w:p[\\s\\S]*?<w:t[^>]*>${safe}(?:\\.|)\\s[\\s\\S]*?<\\/w:p>`,
    "ig"
  );
  const match = regex.exec(docXml);
  return match ? { index: match.index, length: match[0].length, xml: match[0] } : null;
}

function findSectionByRange(docXml, headingNumber, nextHeadingNumber) {
  const start = findSectionStart(docXml, headingNumber);
  if (!start) {
    throw new Error(`Could not find section ${headingNumber}`);
  }

  const afterStart = start.index + start.length;
  const remaining = docXml.slice(afterStart);
  const next = findSectionStart(remaining, nextHeadingNumber);
  if (!next) {
    throw new Error(`Could not find next section ${nextHeadingNumber}`);
  }

  return {
    start: start.index,
    end: afterStart + next.index,
    xml: docXml.slice(start.index, afterStart + next.index),
  };
}

async function main() {
  const targetPath = process.argv[2];
  if (!targetPath) {
    throw new Error("Usage: node script/swap-sections-in-docx.cjs <path-to-docx>");
  }

  const resolved = path.resolve(targetPath);
  const dir = path.dirname(resolved);
  const ext = path.extname(resolved);
  const base = path.basename(resolved, ext);
  const backupPath = path.join(dir, `${base} - BACKUP before swap 3 and 4${ext}`);

  fs.copyFileSync(resolved, backupPath);

  const buffer = fs.readFileSync(resolved);
  const zip = await JSZip.loadAsync(buffer);
  const docPath = "word/document.xml";
  const docXml = await zip.file(docPath).async("string");

  const section3 = findSectionByRange(docXml, "3", "4");
  const section4 = findSectionByRange(docXml, "4", "5");

  if (section4.start < section3.end) {
    throw new Error("Sections overlap unexpectedly");
  }

  const before = docXml.slice(0, section3.start);
  const between = docXml.slice(section3.end, section4.start);
  const after = docXml.slice(section4.end);

  const updated =
    before +
    section4.xml +
    between +
    section3.xml +
    after;

  zip.file(docPath, updated);
  const out = await zip.generateAsync({ type: "nodebuffer" });
  fs.writeFileSync(resolved, out);

  console.log(`Updated document: ${resolved}`);
  console.log(`Backup created: ${backupPath}`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
