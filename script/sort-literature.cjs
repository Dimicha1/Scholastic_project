const fs = require("fs");
const JSZip = require("jszip");

const inputPath = process.argv[2];

if (!inputPath) {
  console.error("Usage: node script/sort-literature.cjs <docx-path>");
  process.exit(1);
}

const currentEntries = [
  "1. React Documentation – официална документация на React.",
  "2. TypeScript Handbook – официална документация на TypeScript.",
  "3. Node.js Documentation – официална документация на Node.js.",
  "4. Express.js Guide – документация за Express.js.",
  "5. Drizzle ORM Documentation – документация за работа с Drizzle ORM.",
  "6. SQLite Documentation – официална документация на SQLite.",
  "7. Tailwind CSS Documentation – документация за Tailwind CSS.",
  "8. TanStack Query Documentation – документация за асинхронни заявки и кеширане.",
  "9. Zustand Documentation – документация за глобално състояние.",
  "10. JSON Web Token Introduction and Libraries Documentation – материали за JWT.",
  "11. bcrypt / bcryptjs Documentation – материали за хеширане на пароли.",
  "12. Multer Documentation – документация за качване на файлове.",
  "13. date-fns Documentation – документация за работа с дати.",
  "14. Git Documentation – официална документация на Git.",
  "15. npm Documentation – официална документация на npm."
];

const sortedEntries = [
  "1. bcrypt / bcryptjs Documentation – материали за хеширане на пароли.",
  "2. date-fns Documentation – документация за работа с дати.",
  "3. Drizzle ORM Documentation – документация за работа с Drizzle ORM.",
  "4. Express.js Guide – документация за Express.js.",
  "5. Git Documentation – официална документация на Git.",
  "6. JSON Web Token Introduction and Libraries Documentation – материали за JWT.",
  "7. Multer Documentation – документация за качване на файлове.",
  "8. Node.js Documentation – официална документация на Node.js.",
  "9. npm Documentation – официална документация на npm.",
  "10. React Documentation – официална документация на React.",
  "11. SQLite Documentation – официална документация на SQLite.",
  "12. Tailwind CSS Documentation – документация за Tailwind CSS.",
  "13. TanStack Query Documentation – документация за асинхронни заявки и кеширане.",
  "14. TypeScript Handbook – официална документация на TypeScript.",
  "15. Zustand Documentation – документация за глобално състояние."
];

async function main() {
  const input = fs.readFileSync(inputPath);
  const zip = await JSZip.loadAsync(input);
  const documentXmlPath = "word/document.xml";
  let xml = await zip.file(documentXmlPath).async("string");

  currentEntries.forEach((entry, index) => {
    xml = xml.split(entry).join(`__LIT_${index}__`);
  });

  sortedEntries.forEach((entry, index) => {
    xml = xml.split(`__LIT_${index}__`).join(entry);
  });

  zip.file(documentXmlPath, xml);
  const output = await zip.generateAsync({ type: "nodebuffer" });
  fs.writeFileSync(inputPath, output);
  console.log(`Sorted literature in ${inputPath}`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
