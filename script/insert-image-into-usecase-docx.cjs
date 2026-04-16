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

function imageParagraph(relId, docPrId, name, cx, cy) {
  return `<w:p><w:pPr><w:spacing w:before="120" w:after="40"/><w:jc w:val="center"/></w:pPr><w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing"><wp:extent cx="${cx}" cy="${cy}"/><wp:effectExtent l="0" t="0" r="0" b="0"/><wp:docPr id="${docPrId}" name="${escapeXml(name)}"/><wp:cNvGraphicFramePr><a:graphicFrameLocks noChangeAspect="1" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"/></wp:cNvGraphicFramePr><a:graphic xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:nvPicPr><pic:cNvPr id="0" name="${escapeXml(name)}"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="${relId}" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${cx}" cy="${cy}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r></w:p>`;
}

function captionParagraph(text) {
  return `<w:p><w:pPr><w:spacing w:after="120" w:line="360" w:lineRule="auto"/><w:jc w:val="center"/></w:pPr><w:r><w:rPr><w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman" w:cs="Times New Roman"/><w:i/><w:sz w:val="22"/><w:szCs w:val="22"/><w:lang w:val="bg-BG"/></w:rPr><w:t xml:space="preserve">${escapeXml(text)}</w:t></w:r></w:p>`;
}

function extractParagraphText(paragraphXml) {
  return [...paragraphXml.matchAll(/<w:t\b[^>]*>([\s\S]*?)<\/w:t>/g)]
    .map((match) => match[1])
    .join("");
}

async function main() {
  const docxPath = process.argv[2];
  const imagePath = process.argv[3];

  if (!docxPath || !imagePath) {
    throw new Error("Usage: node script/insert-image-into-usecase-docx.cjs <docx-path> <image-path>");
  }

  const resolvedDocx = path.resolve(docxPath);
  const resolvedImage = path.resolve(imagePath);
  const ext = path.extname(resolvedDocx);
  const dir = path.dirname(resolvedDocx);
  const base = path.basename(resolvedDocx, ext);
  const backupPath = path.join(dir, `${base} - BACKUP before UC-01 image insertion${ext}`);

  fs.copyFileSync(resolvedDocx, backupPath);

  const zip = await JSZip.loadAsync(fs.readFileSync(resolvedDocx));
  let documentXml = await zip.file("word/document.xml").async("string");
  let relsXml = await zip.file("word/_rels/document.xml.rels").async("string");
  let contentTypesXml = await zip.file("[Content_Types].xml").async("string");

  const paragraphs = [...documentXml.matchAll(/<w:p\b[\s\S]*?<\/w:p>/g)].map((m) => ({
    xml: m[0],
    index: m.index,
  }));
  const texts = paragraphs.map((p) => extractParagraphText(p.xml));

  const startIndex = texts.findIndex((text) => text.includes("UC-01"));
  const endIndex = texts.findIndex((text, index) => index > startIndex && text.includes("UC-02"));

  if (startIndex === -1 || endIndex === -1) {
    throw new Error("Could not locate UC-01 or UC-02 in the use-case document.");
  }

  const existingImageMarker = texts
    .slice(startIndex, endIndex)
    .some((text) => text.includes("Екран на формата за регистрация"));

  if (existingImageMarker) {
    console.log("UC-01 image already appears to be inserted. No changes made.");
    return;
  }

  const relIds = [...relsXml.matchAll(/Id="rId(\d+)"/g)].map((m) => Number(m[1]));
  let nextRelId = relIds.length ? Math.max(...relIds) + 1 : 1;

  const docPrIds = [...documentXml.matchAll(/wp:docPr id="(\d+)"/g)].map((m) => Number(m[1]));
  let nextDocPrId = docPrIds.length ? Math.max(...docPrIds) + 1 : 1;

  const imageFileName = `uc-01-registration${path.extname(resolvedImage).toLowerCase() || ".png"}`;
  const mediaPath = `word/media/${imageFileName}`;
  zip.file(mediaPath, fs.readFileSync(resolvedImage));

  const relId = `rId${nextRelId++}`;
  const docPrId = nextDocPrId++;
  const cx = 5486400;
  const cy = 3086100;

  const relEntry = `<Relationship Id="${relId}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/${imageFileName}"/>`;
  relsXml = relsXml.replace("</Relationships>", `${relEntry}</Relationships>`);

  const imageExtension = path.extname(imageFileName).slice(1);
  if (imageExtension && !contentTypesXml.includes(`Extension="${imageExtension}"`)) {
    const contentType =
      imageExtension === "png"
        ? "image/png"
        : imageExtension === "jpg" || imageExtension === "jpeg"
          ? "image/jpeg"
          : null;

    if (contentType) {
      contentTypesXml = contentTypesXml.replace(
        "</Types>",
        `<Default Extension="${imageExtension}" ContentType="${contentType}"/></Types>`
      );
    }
  }

  const snippet =
    imageParagraph(relId, docPrId, imageFileName, cx, cy) +
    captionParagraph("Фигура. Екран на формата за регистрация на потребител.");

  const insertOffset = paragraphs[endIndex].index;
  documentXml = documentXml.slice(0, insertOffset) + snippet + documentXml.slice(insertOffset);

  zip.file("word/document.xml", documentXml);
  zip.file("word/_rels/document.xml.rels", relsXml);
  zip.file("[Content_Types].xml", contentTypesXml);
  fs.writeFileSync(resolvedDocx, await zip.generateAsync({ type: "nodebuffer" }));

  console.log(`Updated document: ${resolvedDocx}`);
  console.log(`Backup created: ${backupPath}`);
}

main().catch((error) => {
  console.error(error.message || error);
  process.exit(1);
});
