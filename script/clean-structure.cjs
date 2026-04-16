const fs = require("fs");
const JSZip = require("jszip");

const inputPath = process.argv[2];

if (!inputPath) {
  console.error("Usage: node script/clean-structure.cjs <docx-path>");
  process.exit(1);
}

const replacements = [
  ["дигитално bulletin board пространство", "дигитална платформа тип информационно табло"],
  ["училищна платформа за дигитална платформа тип информационно табло", "училищна платформа, функционираща като дигитално информационно табло"],
  ["2.4. Потребителски роли и use cases", "2.4. Потребителски роли и основни случаи на употреба"],
  ["Основните сценарии за работа могат да бъдат формулирани като use cases.", "Основните сценарии за работа могат да бъдат формулирани като основни случаи на употреба."],
  ["За учителя use cases включват", "За учителя основните случаи на употреба включват"],
  ["UML Use Case диаграма", "UML диаграма на случаите на употреба"],
  ["Use Case диаграма", "диаграма на случаите на употреба"],
  ["responsive дизайн", "адаптивен дизайн (responsive design)"],
  ["разделен на табове", "разделен на раздели (табове)"],
  ["8. Използвана литература и ресурси", "8. Използвана литература"],
  ["9.5. Препоръчани приложения към настоящия проект", "9.5. Насоки за допълване на приложенията"]
];

async function main() {
  const input = fs.readFileSync(inputPath);
  const zip = await JSZip.loadAsync(input);
  const documentXmlPath = "word/document.xml";
  let xml = await zip.file(documentXmlPath).async("string");

  for (const [findText, replaceText] of replacements) {
    xml = xml.split(findText).join(replaceText);
  }

  zip.file(documentXmlPath, xml);
  const output = await zip.generateAsync({ type: "nodebuffer" });
  fs.writeFileSync(inputPath, output);
  console.log(`Cleaned structure in ${inputPath}`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
