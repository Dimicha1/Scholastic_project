import fs from "fs";
import path from "path";
import {
  AlignmentType, BorderStyle, Document, HeadingLevel, ImageRun, Packer,
  Paragraph, Table, TableCell, TableOfContents, TableRow, TextRun, WidthType,
} from "docx";

const root = process.cwd();
const outPath = path.join(root, "docs", "theory-school-bulletin-board.docx");
const FONT = "Times New Roman";
const SIZE = 24;
const SMALL = 22;
const LINE = 360;
const FIRST = 709;
const A4W = 11906;
const A4H = 16838;

const blankPng = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9Y9QH1UAAAAASUVORK5CYII=", "base64");
const t = (s, o = {}) => new TextRun({ text: s, font: FONT, size: o.size || SIZE, bold: !!o.bold, italics: !!o.italics, break: o.break || 0 });
const p = (s, o = {}) => new Paragraph({
  alignment: o.center ? AlignmentType.CENTER : AlignmentType.JUSTIFIED,
  heading: o.heading,
  pageBreakBefore: !!o.pageBreakBefore,
  spacing: { line: LINE, after: o.after ?? 120, before: o.before || 0 },
  indent: o.noIndent ? undefined : { firstLine: FIRST },
  children: o.children || [t(s, o)],
});
const h1 = (s, pb = false) => p(s, { center: true, bold: true, size: 32, heading: HeadingLevel.HEADING_1, pageBreakBefore: pb, noIndent: true, after: 180 });
const h2 = (s) => p(s, { bold: true, size: 28, heading: HeadingLevel.HEADING_2, noIndent: true, after: 120 });
const h3 = (s) => p(s, { bold: true, heading: HeadingLevel.HEADING_3, noIndent: true, after: 80 });
const bullet = (s) => new Paragraph({ spacing: { line: LINE, after: 80 }, indent: { left: 500, hanging: 220 }, children: [t("• ", { bold: true }), t(s)] });
const cap = (s) => p(s, { center: true, italics: true, size: SMALL, noIndent: true, before: 40, after: 160 });

const img = (rel, w, h, c) => {
  const file = path.join(root, rel);
  const ext = path.extname(file).toLowerCase();
  const type = ext === ".svg" ? "svg" : ext === ".png" ? "png" : "jpg";
  const data = fs.readFileSync(file);
  const image = type === "svg"
    ? new ImageRun({ type: "svg", data, transformation: { width: w, height: h }, fallback: { type: "png", data: blankPng } })
    : new ImageRun({ type, data, transformation: { width: w, height: h } });
  return [new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 40, after: 40 }, children: [image] }), cap(c)];
};

const table = (headers, rows) => new Table({
  width: { size: 100, type: WidthType.PERCENTAGE },
  rows: [
    new TableRow({ children: headers.map((x) => new TableCell({ children: [p(x, { bold: true, noIndent: true, after: 40, size: SMALL })] })) }),
    ...rows.map((r) => new TableRow({ children: r.map((x) => new TableCell({ children: [p(x, { noIndent: true, after: 40, size: SMALL })] })) })),
  ],
});

const codeBox = (title, code) => {
  const lines = code.trim().split("\n");
  const runs = [];
  lines.forEach((line, i) => {
    runs.push(new TextRun({ text: line || " ", font: "Courier New", size: 19 }));
    if (i < lines.length - 1) runs.push(new TextRun({ text: "", break: 1, font: "Courier New", size: 19 }));
  });
  return [h3(title), new Paragraph({
    spacing: { line: 260, after: 160 }, indent: { left: 220, right: 220 },
    border: { top: { style: BorderStyle.SINGLE, size: 6, color: "D1D5DB" }, bottom: { style: BorderStyle.SINGLE, size: 6, color: "D1D5DB" }, left: { style: BorderStyle.SINGLE, size: 6, color: "D1D5DB" }, right: { style: BorderStyle.SINGLE, size: 6, color: "D1D5DB" } },
    shading: { fill: "F8FAFC" }, children: runs,
  })];
};

const intro = [
  "В условията на ускорена дигитализация на образователната среда необходимостта от бърз, структуриран и сигурен обмен на информация между ученици, учители и административен персонал става все по-осезаема. В традиционната училищна практика важни съобщения често се разпространяват чрез неформални канали като чат групи, социални мрежи или устни съобщения, което създава предпоставки за пропуски, забавяне и липса на проследимост.",
  "Проектът „Scholastic“ представлява уеб платформа за публикуване, управление и разпространение на училищни съобщения и събития. Основната му идея е да предостави единна цифрова среда, в която публикациите могат да бъдат създавани, модерирани, филтрирани и показвани в зависимост от конкретните права на потребителя.",
  "Главната цел на проекта е създаването на функционална, надеждна и разширяема уеб платформа за управление на училищно съдържание. За постигането на тази цел са изпълнени задачи като проектиране на архитектура, създаване на база данни, имплементиране на сигурна регистрация и вход, разработване на административен панел и реализиране на ролево ограничаване на достъпа.",
  "Целевата аудитория на системата е разделена в три основни групи: ученици, учители и администратори. Учениците използват платформата за преглед на одобрени публикации, коментиране и следене на информация за техния клас; учителите публикуват и организират съдържание; администраторите модерират, управляват роли и следят цялостното състояние на системата.",
];

const tech = [
  "Клиентската част е разработена с React и TypeScript. React е избран заради компонентния си модел, а TypeScript добавя статична типизация и по-висока надеждност при разработка.",
  "За изграждане и стартиране на клиентското приложение е използван Vite, който предоставя бърз старт на средата за разработка и ефективен процес на компилация.",
  "Потребителският интерфейс използва HTML, CSS, Tailwind CSS и shadcn/ui. Тази комбинация позволява бързо изграждане на адаптивен, последователен и модерен интерфейс.",
  "Маршрутизацията е реализирана с Wouter, а управлението на състоянието и заявките се осъществява чрез Zustand и TanStack React Query.",
  "Формите и валидацията използват React Hook Form и Zod, което осигурява добра проверка на входните данни още на клиентско ниво.",
  "Сървърната част е реализирана с Node.js и Express.js. Те осигуряват ясен модел за дефиниране на REST API маршрути, middleware логика и обработка на HTTP заявки.",
  "За сигурност се използват bcryptjs за хеширане на пароли и jsonwebtoken за издаване и проверка на JWT токени.",
  "Работата с данните се осъществява чрез Drizzle ORM и SQLite. Това решение е подходящо за дипломна разработка поради лекотата на конфигурация, добрата типизация и стабилността при локална работа.",
  "За качване на файлове и аватари е използван Multer, който позволява контрол върху размер, формат и място за съхранение на прикачените файлове.",
  "Като инструменти за разработка се използват npm, TypeScript, tsx и Git, които улесняват управлението на зависимости, компилацията и проследимостта на промените.",
];

const arch = [
  "Архитектурата на системата следва клиент-сървърния модел. Клиентската част отговаря за визуализацията и взаимодействието с потребителя, а сървърът обработва данните, налага правилата за достъп и комуникира с базата данни.",
  "Фронтендът е организиран в страници, компоненти, hooks и помощни библиотеки. Бекендът е структуриран около маршрути, middleware и схеми на данните.",
  "Логиката за видимост на публикациите е реализирана на сървъра, което е важно архитектурно решение за гарантиране на сигурността и последователността на достъпа.",
  "Основните таблици в базата данни са users, posts, comments и likes. Чрез тях се моделират потребителите, съдържанието, обратната връзка и взаимодействията в системата.",
];

const useCaseParagraphs = [
  "За по-ясно моделиране на системата са използвани use case сценарии и UML диаграми. Те подпомагат описването на основните участници, техните роли и действията, които могат да извършват в платформата.",
  "Основните актьори са ученик, учител и администратор. Ученикът разглежда одобрени публикации и участва в комуникацията; учителят създава и насочва съдържание; администраторът модерира и управлява системата.",
  "Use case моделът е полезен както за документацията, така и за защитата на проекта, защото визуализира логиката на системата и разграничението на ролите.",
];

const reqRows = [
  ["Регистрация и вход", "Потребителите трябва да могат да създават акаунт и да влизат сигурно в системата."],
  ["Управление на публикации", "Системата трябва да позволява създаване, редакция, изтриване и одобрение на публикации."],
  ["Ролеви достъп", "Платформата трябва да различава роли и да ограничава съдържанието според тях."],
  ["Класови секции", "Съдържанието трябва да може да се насочва към конкретен клас."],
  ["Коментари и харесвания", "Публикациите трябва да поддържат интерактивност чрез коментари и реакции."],
];

const dbRows = [
  ["users", "id, name, email, password_hash, role, class, avatar_url", "Потребителски профили и роли"],
  ["posts", "title, content, category, visibility_scope, target_class, is_approved", "Публикации и логика за видимост"],
  ["comments", "post_id, user_id, content, created_at", "Коментари към публикации"],
  ["likes", "post_id, user_id, created_at", "Потребителски реакции"],
];

const useRows = [
  ["UC-01", "Регистрация", "Ученик/Учител/Администратор", "Създаване на нов акаунт"],
  ["UC-02", "Вход", "Всички роли", "Получаване на достъп според ролята"],
  ["UC-03", "Създаване на публикация", "Учител/Администратор/Ученик", "Добавяне на ново съдържание"],
  ["UC-04", "Одобряване на публикация", "Администратор", "Модерация на съдържание"],
  ["UC-05", "Преглед на класови публикации", "Всички роли", "Достъп до публикации за избран клас"],
];

const authCode = `export async function hashPassword(password: string): Promise<string> {\n    return bcrypt.hash(password, 12);\n}\n\nexport function generateToken(user: User): string {\n    return jwt.sign({ userId: user.id, role: user.role, class: user.class }, JWT_SECRET, { expiresIn: "24h" });\n}`;
const schemaCode = `export const users = sqliteTable("users", {\n  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),\n  name: text("name").notNull(),\n  email: text("email").notNull().unique(),\n  passwordHash: text("password_hash").notNull(),\n  role: text("role", { enum: ["student", "teacher", "admin"] }).notNull().default("student"),\n  class: text("class"),\n  avatarUrl: text("avatar_url"),\n  createdAt: text("created_at").notNull().$defaultFn(() => new Date().toISOString()),\n});\n\nexport const posts = sqliteTable("posts", {\n  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),\n  title: text("title").notNull(),\n  content: text("content").notNull(),\n  authorId: text("author_id").notNull().references(() => users.id),\n  visibilityScope: text("visibility_scope", { enum: ["global", "teachers_only", "class_only"] }).notNull().default("global"),\n  targetClass: text("target_class"),\n  validUntil: text("valid_until"),\n  isApproved: integer("is_approved", { mode: "boolean" }).notNull().default(false),\n});`;
const postsRouteCode = `app.post("/api/posts", requireAuth, upload.single("file"), async (req: Request, res: Response) => {\n  const user = req.user!;\n  const validation = insertPostSchema.safeParse(req.body);\n\n  if (!validation.success) {\n    return res.status(400).json({ error: "Invalid post data" });\n  }\n\n  const { title, content, category, visibilityScope, targetClass, validUntil } = validation.data;\n  const isApproved = user.role === "admin" || user.role === "teacher";\n\n  const post = await storage.createPost({\n    title,\n    content,\n    category,\n    authorId: user.userId,\n    visibilityScope: visibilityScope || "global",\n    targetClass,\n    validUntil,\n    isApproved,\n  });\n\n  res.status(201).json({\n    post,\n    message: isApproved ? "Post created and published" : "Post created - awaiting approval",\n  });\n});`;
const roleMiddlewareCode = `export function requireRole(...allowedRoles: Array<"student" | "teacher" | "admin">) {\n  return (req: Request, res: Response, next: NextFunction): void => {\n    if (!req.user) {\n      res.status(401).json({ error: "Authentication required" });\n      return;\n    }\n\n    if (!allowedRoles.includes(req.user.role)) {\n      res.status(403).json({\n        error: "Insufficient permissions",\n        message: \`This action requires one of these roles: \${allowedRoles.join(", ")}\`,\n      });\n      return;\n    }\n\n    next();\n  };\n}`;
const visibilityCode = `if (user.role === "student") {\n  conditions.push(eq(posts.isApproved, true));\n  conditions.push(or(isNull(posts.validUntil), gt(posts.validUntil, new Date().toISOString())));\n  conditions.push(or(eq(posts.visibilityScope, "global"), and(eq(posts.visibilityScope, "class_only"), eq(posts.targetClass, user.class))));\n}`;
const clientCode = `export async function apiRequest(method: string, url: string, data?: unknown | FormData) {\n  const token = getToken();\n  const headers: Record<string, string> = {};\n  if (token) headers["Authorization"] = \`Bearer \${token}\`;\n  if (data && !(data instanceof FormData)) headers["Content-Type"] = "application/json";\n  return fetch(url, { method, headers, body: data instanceof FormData ? data : JSON.stringify(data) });\n}`;
const stateCode = `export const useStore = create<AppState>((set, get) => ({\n  currentUser: null,\n  posts: [],\n  isLoadingPosts: false,\n  searchQuery: '',\n  filters: {},\n\n  setCurrentUser: (user) => set({ currentUser: user }),\n\n  fetchPosts: async (filters) => {\n    set({ isLoadingPosts: true });\n    try {\n      const params = new URLSearchParams();\n      if (filters?.category) params.set('category', filters.category);\n      if (filters?.search) params.set('search', filters.search);\n      if (filters?.targetClass) params.set('targetClass', filters.targetClass);\n      const response = await apiGet<{ posts: Post[] }>(\`/api/posts\${params.toString() ? \`?\${params}\` : ''}\`);\n      set({ posts: response.posts, isLoadingPosts: false });\n    } catch (error) {\n      set({ isLoadingPosts: false });\n      throw error;\n    }\n  },\n}));`;

const literature = [
  "bcryptjs Documentation. https://www.npmjs.com/package/bcryptjs",
  "Drizzle ORM Documentation. https://orm.drizzle.team/",
  "Express.js Documentation. https://expressjs.com/",
  "jsonwebtoken Documentation. https://www.npmjs.com/package/jsonwebtoken",
  "Multer Documentation. https://github.com/expressjs/multer",
  "Node.js Documentation. https://nodejs.org/en/docs",
  "React Documentation. https://react.dev/",
  "SQLite Documentation. https://www.sqlite.org/docs.html",
  "Tailwind CSS Documentation. https://tailwindcss.com/docs",
  "TanStack Query Documentation. https://tanstack.com/query/latest",
  "TypeScript Documentation. https://www.typescriptlang.org/docs/",
  "Zod Documentation. https://zod.dev/",
  "Zustand Documentation. https://zustand.docs.pmnd.rs/",
];

const children = [
  p("ДИПЛОМЕН ПРОЕКТ", { center: true, bold: true, size: 36, noIndent: true, before: 1200, after: 180 }),
  p("Теоретична част", { center: true, bold: true, size: 30, noIndent: true, after: 280 }),
  p('На тема: „Scholastic“ – уеб платформа за училищни съобщения и събития', { center: true, bold: true, size: 28, noIndent: true, after: 500 }),
  p("Ученик: ............................................................, 12а клас", { noIndent: true, after: 80 }),
  p("Професия: код 481 „Компютърни науки“", { noIndent: true, after: 80 }),
  p("Специалност: код 4810301 „Приложно програмиране“", { noIndent: true, after: 80 }),
  p("Ръководител-консултант: ............................................................", { noIndent: true, after: 900 }),
  p("гр. Стара Загора", { center: true, noIndent: true, before: 700, after: 60 }),
  p("2026 година", { center: true, noIndent: true, after: 0 }),

  h1("Съдържание", true),
  new TableOfContents("Съдържание", { hyperlink: true, headingStyleRange: "1-3" }),

  h1("1. Увод", true),
  h2("1.1 Актуалност на проблема"),
  ...intro.slice(0, 2).map((x) => p(x)),
  h2("1.2 Цел и задачи на проекта"),
  p(intro[2]),
  bullet("Проектиране на архитектура и база данни."),
  bullet("Имплементиране на защитена регистрация и вход."),
  bullet("Разработване на интерфейс, филтриране и административен панел."),
  h2("1.3 Обхват и целева аудитория"),
  p(intro[3]),

  h1("2. Анализ и спецификация на изискванията", true),
  h2("2.1 Анализ на предметната област"),
  p("Предметната област на проекта е училищната комуникация и вътрешният обмен на информация. Наблюдава се необходимост от централен канал, който да осигури проследимост, ясна структура и ролево ограничаване на достъпа."),
  p("Системата е насочена към организацията на училищни съобщения, събития, важни срокове и публикации по класове. Чрез нея комуникацията се пренася от неформални канали в контролирана цифрова среда."),
  h2("2.2 Потребителски роли"),
  p("В системата са дефинирани роли ученик, учител и администратор. Всяка роля има различни права върху видимостта, публикуването, модерацията и управлението на данните."),
  h2("2.3 Функционални изисквания"),
  table(["Изискване", "Описание"], reqRows),
  h2("2.4 Нефункционални изисквания"),
  bullet("Сигурност чрез JWT автентикация, хеширане на пароли и ролеви проверки."),
  bullet("Надеждност чрез валидация на входните данни и контролирана обработка на грешки."),
  bullet("Производителност чрез оптимизирани заявки и разделение между клиентска и сървърна логика."),
  bullet("Използваемост чрез адаптивен интерфейс и ясно структурирани екрани."),

  h1("3. Архитектура на системата и проектиране на базата данни", true),
  ...arch.map((x) => p(x)),
  table(["Таблица", "Ключови полета", "Предназначение"], dbRows),
  ...img("docs/diagrams/component-diagram.svg", 520, 340, "Фигура 1. UML компонентна диаграма на архитектурата"),
  ...img("docs/diagrams/er-diagram.svg", 520, 340, "Фигура 2. ER диаграма на базата данни"),

  h1("4. Реализация на софтуерното решение", true),
  h2("4.1 Използвани технологии и инструменти"),
  ...tech.map((x) => p(x)),
  h2("4.2 Основни модули на системата"),
  p("Системата включва модул за начална страница, модул за регистрация и вход, класови секции, потребителски профил, публикации, коментари, харесвания и административен панел."),
  p("В основния текст кодът не се представя детайлно, а само се описва. Конкретните ключови фрагменти са изнесени в приложенията според изискванията на дипломния проект."),
  h2("4.3 Use cases и UML моделиране"),
  ...useCaseParagraphs.map((x) => p(x)),
  table(["Код", "Случай на употреба", "Актьор", "Резултат"], useRows),
  ...img("docs/diagrams/use-case-diagram.svg", 520, 340, "Фигура 3. UML диаграма на случаите на употреба"),
  ...img("docs/diagrams/sequence-publish-approval.svg", 520, 300, "Фигура 4. UML диаграма на последователността"),
  ...img("docs/diagrams/activity-diagram-post-visibility.svg", 520, 320, "Фигура 5. UML диаграма на дейностите"),
  h2("4.4 Визуализация на интерфейса"),
  ...img("client/public/opengraph.jpg", 520, 292, "Фигура 6. Начална страница на системата"),

  h1("5. Заключение", true),
  p("В резултат от разработката е създадена пълнофункционална уеб платформа за управление на училищни съобщения и събития, която обединява регистрация, вход, публикуване, модерация, коментари, харесвания и административно управление."),
  p("Поставените цели са изпълнени, тъй като системата предлага реална архитектура, база данни, ролево управление и възможност за бъдещо развитие. Сред перспективите за надграждане се открояват мобилно приложение, известия в реално време, аналитични справки и допълнителни интелигентни функции."),

  h1("6. Използвана литература", true),
  ...literature.map((x, i) => p(`${i + 1}. ${x}`, { noIndent: true, size: SMALL, after: 80 })),

  h1("7. Приложения", true),
  h2("7.1 UML и ER диаграми"),
  ...img("docs/diagrams/class-diagram.svg", 520, 330, "Приложение А. UML класова диаграма"),
  ...img("docs/diagrams/component-diagram.svg", 520, 340, "Приложение Б. UML компонентна диаграма"),
  ...img("docs/diagrams/er-diagram.svg", 520, 340, "Приложение В. ER диаграма"),
  h2("7.2 Откъси от ключов код"),
  p("В този раздел са включени разширени фрагменти от сорс кода, които илюстрират най-важните части от имплементацията – автентикация с JWT, схема на базата данни, маршрути за публикации, логика за проверка на роли, клиентски API заявки и управление на състоянието."),
  p("Подбраните откъси показват не само синтаксиса, а и архитектурната логика на системата: как се създава и валидира токен, как се моделират таблиците и връзките, как се реализират защитените маршрути и как клиентската част синхронизира данните със сървъра."),
  ...codeBox("Приложение Г. Автентикация и JWT", authCode),
  ...codeBox("Приложение Д. Схема на базата данни", schemaCode),
  ...codeBox("Приложение Е. Маршрут за създаване на публикация", postsRouteCode),
  ...codeBox("Приложение Ж. Проверка на роли", roleMiddlewareCode),
  ...codeBox("Приложение З. Видимост според роля", visibilityCode),
  ...codeBox("Приложение И. Клиентски API слой", clientCode),
  ...codeBox("Приложение Й. Zustand управление на състоянието", stateCode),
  h2("7.3 Визуални материали"),
  ...img("client/public/opengraph.jpg", 520, 292, "Приложение Ж. Визуализация на началния интерфейс"),
  ...img("client/src/assets/hero-school.png", 360, 360, "Приложение З. Илюстрация от екрана за вход"),
  ...img("client/public/favicon.png", 96, 96, "Приложение И. Икона на приложението"),
];

const doc = new Document({
  creator: "Codex",
  title: "Теоретична част - Scholastic",
  styles: { default: { document: { run: { font: FONT, size: SIZE }, paragraph: { spacing: { line: LINE, after: 120 } } } } },
  sections: [{ properties: { page: { size: { width: A4W, height: A4H }, margin: { top: 1417, right: 1133, bottom: 1417, left: 1417 } } }, children }],
});

fs.writeFileSync(outPath, await Packer.toBuffer(doc));
console.log(outPath);
