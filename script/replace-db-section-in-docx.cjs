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
  const firstLine = opts.noIndent ? "" : '<w:ind w:firstLine="709"/>';
  const leftIndent = opts.leftIndent ? `<w:ind w:left="${opts.leftIndent}" w:hanging="${opts.hanging || 0}"/>` : firstLine;
  return `<w:p><w:pPr><w:spacing w:after="${opts.after ?? 120}" w:line="360" w:lineRule="auto"/><w:jc w:val="${align}"/>${leftIndent}</w:pPr><w:r><w:rPr><w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman" w:cs="Times New Roman"/>${bold}${italic}<w:sz w:val="24"/><w:szCs w:val="24"/><w:lang w:val="bg-BG"/></w:rPr><w:t xml:space="preserve">${escapeXml(text)}</w:t></w:r></w:p>`;
}

function bullet(text) {
  return paragraph(`• ${text}`, { leftIndent: 720, hanging: 360, after: 40 });
}

async function main() {
  const inputPath = process.argv[2];
  if (!inputPath) {
    console.error("Usage: node script/replace-db-section-in-docx.cjs <docx-path>");
    process.exit(1);
  }

  const resolved = path.resolve(inputPath);
  const dir = path.dirname(resolved);
  const ext = path.extname(resolved);
  const base = path.basename(resolved, ext);
  const backupPath = path.join(dir, `${base} - BACKUP before 4.2 DB section update${ext}`);

  fs.copyFileSync(resolved, backupPath);

  const zip = await JSZip.loadAsync(fs.readFileSync(resolved));
  const docPath = "word/document.xml";
  let xml = await zip.file(docPath).async("string");

  const startRe = /<w:p\b[\s\S]*?4\.2[\s\S]*?<\/w:p>/g;
  const startMatch = startRe.exec(xml);
  if (!startMatch) {
    throw new Error("Could not find section 4.2 in document.xml");
  }

  const afterStart = startMatch.index + startMatch[0].length;
  const rest = xml.slice(afterStart);
  const endRe = /<w:p\b[\s\S]*?4\.3[\s\S]*?<\/w:p>/g;
  const endMatch = endRe.exec(rest);
  if (!endMatch) {
    throw new Error("Could not find section 4.3 in document.xml");
  }

  const endIndex = afterStart + endMatch.index;

  const snippet = [
    paragraph("Базата данни на платформата „School Digital Bulletin Board Platform“ е проектирана по релационен модел, при който информацията е организирана в логически свързани таблици. Основната цел на този модел е да осигури структурирано съхранение на данните, висока степен на консистентност и възможност за ясно разграничаване на ролите, съдържанието и взаимодействията в системата."),
    paragraph("В рамките на проекта са реализирани четири основни таблици – users, posts, comments и likes. Те покриват ядрото на функционалността на системата, като позволяват управление на потребителите, публикуване на съдържание, добавяне на коментари и регистриране на потребителска активност чрез харесвания."),

    paragraph("Таблица users (Потребители)", { bold: true, left: true, noIndent: true, after: 80 }),
    paragraph("Таблицата users съхранява информация за всички регистрирани потребители в платформата. Тя е основна за функционирането на системата, тъй като чрез нея се реализират автентикацията, идентификацията и разграничаването на правата според ролята на всеки потребител."),
    paragraph("В контекста на училищната платформа тази таблица позволява ясно разграничаване между ученици, учители и администратори, което е в основата на ролево-базирания контрол на достъпа."),
    bullet("id – уникален идентификатор на потребителя (Primary Key)."),
    bullet("name – съхранява името на потребителя."),
    bullet("email – съдържа електронната поща, използвана за вход в системата."),
    bullet("password_hash – съхранява хеширана стойност на паролата с цел сигурност."),
    bullet("role – определя ролята на потребителя в системата: student, teacher или admin."),
    bullet("class – указва класа на потребителя, когато той е ученик."),
    bullet("avatar_url – съдържа адрес или път до профилната снимка на потребителя."),
    bullet("created_at – съхранява датата и часа на създаване на профила."),
    paragraph("Таблицата users има връзка тип One-to-Many с таблицата posts, тъй като един потребител може да създаде множество публикации. Освен това тя има връзка тип One-to-Many с таблиците comments и likes, защото всеки потребител може да публикува множество коментари и да поставя множество харесвания."),

    paragraph("Таблица posts (Публикации)", { bold: true, left: true, noIndent: true, after: 80 }),
    paragraph("Таблицата posts е основната таблица за съдържанието в системата. В нея се съхраняват всички публикации, съобщения, новини и събития, които се визуализират в цифровото училищно табло."),
    paragraph("Нейната структура е разширена така, че да поддържа различни категории съдържание, файлови приложения, времева валидност и ограничения за видимост. Това позволява платформата да обслужва както общоучилищни съобщения, така и публикации, предназначени само за определен клас или конкретна група потребители."),
    bullet("id – уникален идентификатор на публикацията (Primary Key)."),
    bullet("title – съхранява заглавието на публикацията."),
    bullet("content – съдържа основния текст на публикацията."),
    bullet("author_id – идентификатор на автора на публикацията (Foreign Key към users.id)."),
    bullet("category – определя категорията на публикацията."),
    bullet("tags – съдържа ключови думи или етикети за по-лесно търсене и филтриране."),
    bullet("attached_file – съхранява информация за прикачен файл към публикацията."),
    bullet("visibility_scope – определя обхвата на видимост на публикацията."),
    bullet("target_class – указва към кой клас е насочена публикацията, когато е приложимо."),
    bullet("valid_until – съхранява крайна дата на валидност на публикацията."),
    bullet("is_approved – показва дали публикацията е одобрена за публикуване."),
    bullet("event_date – съдържа дата на събитие, ако публикацията е свързана със събитие."),
    bullet("event_time – съдържа час на събитието."),
    bullet("event_location – указва мястото на провеждане на събитието."),
    paragraph("Таблицата posts е свързана с users чрез връзка тип Many-to-One, тъй като много публикации могат да принадлежат на един автор. Тя има и връзка тип One-to-Many с таблиците comments и likes, защото към една публикация могат да бъдат добавени множество коментари и харесвания."),

    paragraph("Таблица comments (Коментари)", { bold: true, left: true, noIndent: true, after: 80 }),
    paragraph("Таблицата comments съхранява коментарите на потребителите към публикациите. Тя осигурява възможност за интеракция и обратна връзка, което превръща платформата не само в средство за публикуване на информация, но и в комуникационна среда."),
    paragraph("Чрез тази таблица се реализира дискусионен елемент към всяка публикация, като се поддържа връзка както с автора на коментара, така и с конкретната публикация, към която той принадлежи."),
    bullet("id – уникален идентификатор на коментара (Primary Key)."),
    bullet("content – съдържа текста на коментара."),
    bullet("user_id – идентификатор на потребителя, който е създал коментара (Foreign Key към users.id)."),
    bullet("post_id – идентификатор на публикацията, към която принадлежи коментарът (Foreign Key към posts.id)."),
    bullet("created_at – съхранява датата и часа на публикуване на коментара."),
    paragraph("Таблицата comments има връзка тип Many-to-One към users, тъй като много коментари могат да бъдат написани от един потребител. Тя има и връзка тип Many-to-One към posts, защото много коментари могат да принадлежат към една публикация."),

    paragraph("Таблица likes (Харесвания)", { bold: true, left: true, noIndent: true, after: 80 }),
    paragraph("Таблицата likes съхранява информация за харесванията, които потребителите поставят върху публикации. Тя изпълнява ролята на междинна таблица, чрез която се реализира механизъм за взаимодействие и оценка на съдържанието."),
    paragraph("Наличието на тази таблица позволява да се проследява кои публикации предизвикват най-голяма активност и да се поддържа нормализирана структура на данните, без дублиране на стойности."),
    bullet("id – уникален идентификатор на харесването (Primary Key)."),
    bullet("user_id – идентификатор на потребителя, който е поставил харесване (Foreign Key към users.id)."),
    bullet("post_id – идентификатор на публикацията, която е харесана (Foreign Key към posts.id)."),
    paragraph("Таблицата likes има връзка тип Many-to-One към users, тъй като един потребител може да хареса множество публикации. Същевременно тя има връзка тип Many-to-One към posts, защото една публикация може да бъде харесана от множество различни потребители."),

    paragraph("Между таблиците в базата данни съществуват ясно дефинирани релации, които осигуряват логическа последователност и целостта на информацията. Таблицата users е централна за системата, тъй като е свързана с posts, comments и likes, а таблицата posts играе ролята на основен информационен обект, към който се прикрепят коментари и харесвания.")
  ].join("");

  xml = xml.slice(0, afterStart) + snippet + xml.slice(endIndex);
  zip.file(docPath, xml);
  fs.writeFileSync(resolved, await zip.generateAsync({ type: "nodebuffer" }));

  console.log(`Updated document: ${resolved}`);
  console.log(`Backup created: ${backupPath}`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
