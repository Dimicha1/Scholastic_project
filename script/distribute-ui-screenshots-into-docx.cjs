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
  const bold = opts.bold ? "<w:b/>" : "";
  const italic = opts.italic ? "<w:i/>" : "";
  const align = opts.center ? "center" : opts.left ? "left" : "both";
  const firstIndent = opts.noIndent ? "" : '<w:ind w:firstLine="709"/>';
  return `<w:p><w:pPr><w:spacing w:after="${opts.after ?? 120}" w:line="360" w:lineRule="auto"/><w:jc w:val="${align}"/>${firstIndent}</w:pPr><w:r><w:rPr><w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman" w:cs="Times New Roman"/>${bold}${italic}<w:sz w:val="${opts.size ?? 24}"/><w:szCs w:val="${opts.size ?? 24}"/><w:lang w:val="bg-BG"/></w:rPr><w:t xml:space="preserve">${escapeXml(text)}</w:t></w:r></w:p>`;
}

function imageParagraph(relId, docPrId, name, cx, cy) {
  return `<w:p><w:pPr><w:spacing w:before="60" w:after="40"/><w:jc w:val="center"/></w:pPr><w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing"><wp:extent cx="${cx}" cy="${cy}"/><wp:effectExtent l="0" t="0" r="0" b="0"/><wp:docPr id="${docPrId}" name="${escapeXml(name)}"/><wp:cNvGraphicFramePr><a:graphicFrameLocks noChangeAspect="1" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"/></wp:cNvGraphicFramePr><a:graphic xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:nvPicPr><pic:cNvPr id="0" name="${escapeXml(name)}"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="${relId}" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${cx}" cy="${cy}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r></w:p>`;
}

function findHeadingEnd(xml, headingNumber) {
  const regex = new RegExp(`<w:p\\b[\\s\\S]*?${headingNumber.replace(".", "\\.")}[\\s\\S]*?<\\/w:p>`, "g");
  const match = regex.exec(xml);
  if (!match) {
    throw new Error(`Could not find heading ${headingNumber}`);
  }
  return match.index + match[0].length;
}

async function main() {
  const inputPath = process.argv[2];
  if (!inputPath) {
    console.error("Usage: node script/distribute-ui-screenshots-into-docx.cjs <docx-path>");
    process.exit(1);
  }

  const resolved = path.resolve(inputPath);
  const dir = path.dirname(resolved);
  const ext = path.extname(resolved);
  const base = path.basename(resolved, ext);
  const backupPath = path.join(dir, `${base} - BACKUP before distributing screenshots${ext}`);

  fs.copyFileSync(resolved, backupPath);

  const screens = [
    {
      heading: "5.1",
      src: "c:/Users/dimic/Desktop/Screenshotsdsk/Screenshot 2026-04-15 192213.png",
      mediaName: "distributed-ui-screen-1.png",
      caption: "Фигура 7. Основна страница с публикации и филтри",
      description:
        "На изображението е показана началната страница на платформата, в която се визуализират новини и събития, както и страничен панел с филтри по категории. Този екран демонстрира основния информационен поток и организацията на съдържанието за крайния потребител.",
    },
    {
      heading: "5.2",
      src: "c:/Users/dimic/Desktop/Screenshotsdsk/Screenshot 2026-04-15 190622.png",
      mediaName: "distributed-ui-screen-2.png",
      caption: "Фигура 8. Екран за вход в системата",
      description:
        "На изображението е представен екранът за вход и регистрация, чрез който потребителите достъпват платформата чрез имейл и парола. Интерфейсът е структуриран ясно и осигурява бърз достъп до основната функционалност по автентикация.",
    },
    {
      heading: "5.4",
      src: "c:/Users/dimic/Desktop/Screenshotsdsk/Screenshot 2026-04-15 192600.png",
      mediaName: "distributed-ui-screen-3.png",
      caption: "Фигура 9. Потребителски профил и лична активност",
      description:
        "Изобразен е профилният екран на потребител, съдържащ основни лични данни, роля, принадлежност към клас и списък с публикувана активност. Този интерфейс показва персонализирания характер на системата и връзката между профила и създаденото съдържание.",
    },
    {
      heading: "5.5",
      src: "c:/Users/dimic/Desktop/Screenshotsdsk/Screenshot 2026-04-15 192705.png",
      mediaName: "distributed-ui-screen-4.png",
      caption: "Фигура 10. Административен панел",
      description:
        "На изображението е представен административният панел, чрез който се управляват потребителите, публикациите и ролите в системата. Екранът визуализира статистическа информация и инструменти за контрол, което подчертава административния слой на приложението.",
    },
  ];

  const zip = await JSZip.loadAsync(fs.readFileSync(resolved));
  let documentXml = await zip.file("word/document.xml").async("string");
  let relsXml = await zip.file("word/_rels/document.xml.rels").async("string");
  let contentTypesXml = await zip.file("[Content_Types].xml").async("string");

  const relIds = [...relsXml.matchAll(/Id="rId(\d+)"/g)].map((m) => Number(m[1]));
  let nextRelId = relIds.length ? Math.max(...relIds) + 1 : 1;

  const docPrIds = [...documentXml.matchAll(/wp:docPr id="(\d+)"/g)].map((m) => Number(m[1]));
  let nextDocPrId = docPrIds.length ? Math.max(...docPrIds) + 1 : 1;

  const cx = 5486400;
  const cy = 3086100;

  for (const screen of screens) {
    const relId = `rId${nextRelId++}`;
    const docPrId = nextDocPrId++;
    const mediaPath = `word/media/${screen.mediaName}`;
    zip.file(mediaPath, fs.readFileSync(screen.src));

    const relEntry = `<Relationship Id="${relId}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/${screen.mediaName}"/>`;
    relsXml = relsXml.replace("</Relationships>", `${relEntry}</Relationships>`);

    const snippet =
      imageParagraph(relId, docPrId, screen.mediaName, cx, cy) +
      paragraph(screen.caption, { center: true, italic: true, size: 22, noIndent: true, after: 80 }) +
      paragraph(screen.description, { after: 140 });

    const insertAt = findHeadingEnd(documentXml, screen.heading);
    documentXml = documentXml.slice(0, insertAt) + snippet + documentXml.slice(insertAt);
  }

  const startRe = /<w:p\b[\s\S]*?9\.4[\s\S]*?<\/w:p>/g;
  const startMatch = startRe.exec(documentXml);
  if (!startMatch) {
    throw new Error("Could not find section 9.4");
  }
  const afterStart = startMatch.index + startMatch[0].length;
  const tail = documentXml.slice(afterStart);
  const endRe = /<w:sectPr\b[\s\S]*?<\/w:sectPr>/g;
  const endMatch = endRe.exec(tail);
  if (!endMatch) {
    throw new Error("Could not find document section properties after 9.4");
  }
  const endIndex = afterStart + endMatch.index;

  const note =
    paragraph(
      "Скрийншотите на потребителския интерфейс са разпределени в основния текст на дипломния проект към съответните подраздели, в които се анализират екраните за вход, начална страница, потребителски профил и административен панел."
    );

  documentXml = documentXml.slice(0, afterStart) + note + documentXml.slice(endIndex);

  if (!contentTypesXml.includes('Extension="png"')) {
    contentTypesXml = contentTypesXml.replace(
      "</Types>",
      '<Default Extension="png" ContentType="image/png"/></Types>'
    );
  }

  zip.file("word/document.xml", documentXml);
  zip.file("word/_rels/document.xml.rels", relsXml);
  zip.file("[Content_Types].xml", contentTypesXml);

  fs.writeFileSync(resolved, await zip.generateAsync({ type: "nodebuffer" }));

  console.log(`Updated document: ${resolved}`);
  console.log(`Backup created: ${backupPath}`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
