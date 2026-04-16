import fs from "node:fs";
import path from "node:path";

const outDir = path.resolve("docs/diagrams");
const W = 900;
const H = 758;

const colors = {
  bg: "#ffffff",
  erStroke: "#6f7c6a",
  erHeader: "#58c45e",
  erBox: "#ffffff",
  umlStroke: "#a690ee",
  umlHeader: "#efe9ff",
  umlBox: "#ffffff",
  text: "#2d2d2d",
  muted: "#6b6b6b",
  line: "#8a8a8a",
};

function svgDoc(content, extraStyle = "") {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
  <defs>
    <style>
      .bg { fill: ${colors.bg}; }
      .er-box { fill: ${colors.erBox}; stroke: ${colors.erStroke}; stroke-width: 1.4; }
      .er-head { fill: ${colors.erHeader}; stroke: ${colors.erStroke}; stroke-width: 1.4; }
      .uml-box { fill: ${colors.umlBox}; stroke: ${colors.umlStroke}; stroke-width: 1.4; }
      .uml-head { fill: ${colors.umlHeader}; stroke: ${colors.umlStroke}; stroke-width: 1.4; }
      .line { stroke: ${colors.line}; stroke-width: 1.4; fill: none; }
      .thin { stroke: ${colors.line}; stroke-width: 1.1; fill: none; }
      .uml-line { stroke: ${colors.umlStroke}; stroke-width: 1.4; fill: none; }
      .text { fill: ${colors.text}; font-family: Arial, sans-serif; font-size: 15px; }
      .small { fill: ${colors.muted}; font-family: Arial, sans-serif; font-size: 13px; }
      .title { fill: ${colors.text}; font-family: Arial, sans-serif; font-size: 19px; font-weight: 700; }
      .caption { fill: ${colors.text}; font-family: Georgia, serif; font-size: 18px; font-style: italic; font-weight: 700; }
      .head-text { fill: ${colors.text}; font-family: Arial, sans-serif; font-size: 17px; font-weight: 700; }
      .actor-text { fill: ${colors.text}; font-family: Arial, sans-serif; font-size: 14px; font-weight: 700; }
      ${extraStyle}
    </style>
  </defs>
  <rect class="bg" width="${W}" height="${H}"/>
  ${content}
</svg>`;
}

function esc(text) {
  return String(text)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}

function table({ x, y, w, title, rows, theme = "er", colWidths = [0.34, 0.46, 0.2], rowH = 34 }) {
  const strokeClass = theme === "er" ? "er-box" : "uml-box";
  const headClass = theme === "er" ? "er-head" : "uml-head";
  const lineClass = theme === "er" ? "line" : "uml-line";
  const h = 38 + rows.length * rowH;
  const c1 = Math.round(w * colWidths[0]);
  const c2 = Math.round(w * (colWidths[0] + colWidths[1]));
  let out = `<g transform="translate(${x},${y})">`;
  out += `<rect class="${strokeClass}" x="0" y="0" width="${w}" height="${h}" rx="3"/>`;
  out += `<rect class="${headClass}" x="0" y="0" width="${w}" height="38" rx="3"/>`;
  out += `<rect class="${theme === "er" ? "er-box" : "uml-box"}" x="0" y="38" width="${w}" height="${h - 38}"/>`;
  out += `<text class="head-text" x="${w / 2}" y="24" text-anchor="middle">${esc(title)}</text>`;
  out += `<line class="${lineClass}" x1="0" y1="38" x2="${w}" y2="38"/>`;
  out += `<line class="${lineClass}" x1="${c1}" y1="38" x2="${c1}" y2="${h}"/>`;
  out += `<line class="${lineClass}" x1="${c2}" y1="38" x2="${c2}" y2="${h}"/>`;
  rows.forEach((row, i) => {
    const y0 = 38 + i * rowH;
    const ty = y0 + 22;
    if (i > 0) out += `<line class="${lineClass}" x1="0" y1="${y0}" x2="${w}" y2="${y0}"/>`;
    out += `<text class="text" x="12" y="${ty}">${esc(row[0] || "")}</text>`;
    out += `<text class="text" x="${c1 + 12}" y="${ty}">${esc(row[1] || "")}</text>`;
    out += `<text class="text" x="${c2 + 12}" y="${ty}">${esc(row[2] || "")}</text>`;
  });
  out += `</g>`;
  return out;
}

function label(text, x, y, cls = "small", anchor = "middle") {
  return `<text class="${cls}" x="${x}" y="${y}" text-anchor="${anchor}">${esc(text)}</text>`;
}

function line(x1, y1, x2, y2, cls = "line") {
  return `<line class="${cls}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/>`;
}

function pathLine(d, cls = "line") {
  return `<path class="${cls}" d="${d}"/>`;
}

function actor(x, y, text) {
  return `
  <g transform="translate(${x},${y})">
    <circle class="uml-box" cx="26" cy="18" r="14"/>
    <line class="line" x1="26" y1="32" x2="26" y2="78"/>
    <line class="line" x1="4" y1="48" x2="48" y2="48"/>
    <line class="line" x1="26" y1="78" x2="8" y2="106"/>
    <line class="line" x1="26" y1="78" x2="44" y2="106"/>
    <text class="actor-text" x="26" y="128" text-anchor="middle">${esc(text)}</text>
  </g>`;
}

function usecase(x, y, w, h, text) {
  return `
  <g>
    <ellipse class="uml-box" cx="${x}" cy="${y}" rx="${w}" ry="${h}"/>
    <text class="text" x="${x}" y="${y + 5}" text-anchor="middle">${esc(text)}</text>
  </g>`;
}

function classBox(x, y, w, title, attrs, methods = []) {
  const attrH = Math.max(54, attrs.length * 24 + 18);
  const methodH = Math.max(52, methods.length * 24 + 18);
  const totalH = 36 + attrH + methodH;
  let out = `<g transform="translate(${x},${y})">`;
  out += `<rect class="uml-box" width="${w}" height="${totalH}"/>`;
  out += `<rect class="uml-head" width="${w}" height="36"/>`;
  out += `<text class="head-text" x="${w / 2}" y="23" text-anchor="middle">${esc(title)}</text>`;
  out += `<line class="uml-line" x1="0" y1="36" x2="${w}" y2="36"/>`;
  out += `<line class="uml-line" x1="0" y1="${36 + attrH}" x2="${w}" y2="${36 + attrH}"/>`;
  attrs.forEach((a, i) => {
    out += `<text class="text" x="12" y="${58 + i * 24}">${esc(a)}</text>`;
  });
  methods.forEach((m, i) => {
    out += `<text class="text" x="12" y="${36 + attrH + 22 + i * 24}">${esc(m)}</text>`;
  });
  out += `</g>`;
  return out;
}

function componentBox(x, y, w, h, title, lines) {
  let out = `<g transform="translate(${x},${y})">`;
  out += `<rect class="uml-box" width="${w}" height="${h}" rx="4"/>`;
  out += `<rect class="uml-head" width="${w}" height="36" rx="4"/>`;
  out += `<text class="head-text" x="${w / 2}" y="23" text-anchor="middle">${esc(title)}</text>`;
  lines.forEach((t, i) => {
    out += `<text class="text" x="14" y="${60 + i * 24}">${esc(t)}</text>`;
  });
  out += `</g>`;
  return out;
}

function lifeline(x, y1, y2, title) {
  return `
  <g>
    <rect class="uml-head" x="${x - 58}" y="${y1}" width="116" height="34" rx="3"/>
    <text class="text" x="${x}" y="${y1 + 22}" text-anchor="middle">${esc(title)}</text>
    <line class="thin" x1="${x}" y1="${y1 + 34}" x2="${x}" y2="${y2}" stroke-dasharray="6 5"/>
  </g>`;
}

function message(x1, x2, y, text) {
  const arrow = x2 > x1 ? `${x2 - 8},${y - 4} ${x2},${y} ${x2 - 8},${y + 4}` : `${x2 + 8},${y - 4} ${x2},${y} ${x2 + 8},${y + 4}`;
  return `
    <line class="line" x1="${x1}" y1="${y}" x2="${x2}" y2="${y}"/>
    <polygon points="${arrow}" fill="${colors.line}"/>
    <text class="small" x="${(x1 + x2) / 2}" y="${y - 8}" text-anchor="middle">${esc(text)}</text>`;
}

function boxNote(x, y, w, h, title, items) {
  let out = `<g transform="translate(${x},${y})">`;
  out += `<rect class="uml-box" width="${w}" height="${h}" rx="4"/>`;
  out += `<rect class="uml-head" width="${w}" height="34" rx="4"/>`;
  out += `<text class="head-text" x="${w / 2}" y="22" text-anchor="middle">${esc(title)}</text>`;
  items.forEach((t, i) => {
    out += `<text class="text" x="14" y="${56 + i * 24}">${esc(t)}</text>`;
  });
  out += `</g>`;
  return out;
}

function write(name, content) {
  fs.writeFileSync(path.join(outDir, name), svgDoc(content), "utf8");
}

function erDiagram() {
  const posts = [
    ["ID", "string", "PK"],
    ["title", "string", ""],
    ["content", "text", ""],
    ["author_id", "string", "FK"],
    ["category", "string", ""],
    ["tags", "json text", ""],
    ["file_url", "string", ""],
    ["visibility_scope", "string", ""],
    ["target_class", "string", ""],
    ["valid_until", "datetime", ""],
    ["is_approved", "boolean", ""],
    ["event_date", "date", ""],
    ["event_time", "string", ""],
    ["event_place", "string", ""],
    ["created_at", "datetime", ""],
    ["updated_at", "datetime", ""],
  ];
  const users = [
    ["ID", "string", "PK"],
    ["name", "string", ""],
    ["email", "string", ""],
    ["password_hash", "string", ""],
    ["role", "string", ""],
    ["class", "string", ""],
    ["avatar_url", "string", ""],
    ["created_at", "datetime", ""],
  ];
  const comments = [
    ["ID", "string", "PK"],
    ["content", "text", ""],
    ["user_id", "string", "FK"],
    ["post_id", "string", "FK"],
    ["created_at", "datetime", ""],
  ];
  const likes = [
    ["ID", "string", "PK"],
    ["user_id", "string", "FK"],
    ["post_id", "string", "FK"],
    ["created_at", "datetime", ""],
  ];
  let c = "";
  c += label("ER Database Diagram", 450, 38, "title");
  c += table({ x: 78, y: 74, w: 290, title: "Posts", rows: posts, theme: "er", colWidths: [0.34, 0.44, 0.22], rowH: 30 });
  c += table({ x: 548, y: 88, w: 230, title: "Users", rows: users, theme: "er", colWidths: [0.31, 0.47, 0.22], rowH: 30 });
  c += table({ x: 76, y: 572, w: 250, title: "Comments", rows: comments, theme: "er", colWidths: [0.32, 0.46, 0.22], rowH: 30 });
  c += table({ x: 544, y: 584, w: 234, title: "Likes", rows: likes, theme: "er", colWidths: [0.32, 0.46, 0.22], rowH: 30 });

  c += pathLine("M368 194 C448 194 468 186 548 186");
  c += label("authored_by", 456, 174);
  c += line(542, 178, 542, 194);
  c += line(548, 178, 548, 194);
  c += line(368, 188, 380, 194);
  c += line(368, 200, 380, 194);

  c += pathLine("M206 572 C206 498 234 430 312 360 C332 342 348 334 368 334");
  c += label("has_comments", 224, 446, "small", "start");
  c += line(200, 564, 200, 580);
  c += line(206, 564, 206, 580);
  c += line(368, 328, 380, 334);
  c += line(368, 340, 380, 334);

  c += pathLine("M662 584 C662 500 626 430 540 360 C500 328 446 322 368 322");
  c += label("has_likes", 602, 452);
  c += line(656, 576, 656, 592);
  c += line(662, 576, 662, 592);
  c += line(368, 316, 380, 322);
  c += line(368, 328, 380, 322);

  c += pathLine("M206 572 C206 474 410 236 548 236");
  c += label("written_by_user", 338, 378);
  c += line(198, 564, 198, 580);
  c += line(204, 564, 204, 580);
  c += line(542, 228, 542, 244);
  c += line(548, 228, 548, 244);

  c += pathLine("M662 584 C662 474 664 292 664 280");
  c += label("liked_by_user", 694, 432, "small", "start");
  c += line(662, 576, 662, 592);
  c += line(668, 576, 668, 592);
  c += line(658, 272, 658, 288);
  c += line(664, 272, 664, 288);

  return c;
}

function classDiagram() {
  let c = "";
  c += label("UML Class Diagram", 450, 34, "title");
  c += classBox(312, 74, 252, "User", [
    "+ id: string",
    "+ name: string",
    "+ email: string",
    "+ passwordHash: string",
    "+ role: Role",
    "+ class: string",
    "+ avatarUrl: string",
  ], ["+ login()", "+ updateProfile()"]);
  c += classBox(574, 278, 252, "Post", [
    "+ id: string",
    "+ title: string",
    "+ content: string",
    "+ category: string",
    "+ tags: string[]",
    "+ visibilityScope: Visibility",
    "+ targetClass: string",
    "+ isApproved: boolean",
    "+ validUntil: datetime",
  ], ["+ create()", "+ edit()", "+ canBeVisibleFor(user)"]);
  c += classBox(66, 514, 230, "Comment", [
    "+ id: string",
    "+ postId: string",
    "+ userId: string",
    "+ content: string",
  ], []);
  c += classBox(352, 554, 202, "Like", [
    "+ id: string",
    "+ postId: string",
    "+ userId: string",
    "+ createdAt: date",
  ], []);
  c += classBox(74, 282, 172, "Role", [
    "STUDENT",
    "TEACHER",
    "ADMIN",
  ], []);
  c += classBox(638, 590, 182, "Visibility", [
    "GLOBAL",
    "CLASS_ONLY",
    "TEACHER_ONLY",
  ], []);
  c += classBox(328, 354, 174, "AuthService", [
    "+ hashPassword()",
    "+ comparePassword()",
    "+ generateToken()",
  ], []);

  c += pathLine("M438 282 L438 246");
  c += label("assigned", 404, 262, "small", "end");
  c += line(431, 238, 443, 238);
  c += line(437, 240, 437, 252);

  c += pathLine("M564 224 C620 224 662 238 700 278");
  c += label("authors", 642, 236);
  c += line(556, 212, 568, 218);
  c += line(556, 224, 568, 218);

  c += pathLine("M438 338 C438 378 430 402 416 430");
  c += label("uses", 462, 392, "small", "start");
  c += line(410, 424, 422, 430);
  c += line(410, 436, 422, 430);

  c += pathLine("M430 430 C426 474 420 516 438 554");
  c += label("creates", 468, 504, "small", "start");
  c += line(432, 532, 444, 532);
  c += line(438, 540, 438, 552);

  c += pathLine("M574 446 C474 446 350 480 296 544");
  c += label("has", 434, 474);
  c += line(290, 538, 302, 544);
  c += line(290, 550, 302, 544);

  c += pathLine("M628 524 C586 534 560 542 540 554");
  c += label("receives", 582, 544);
  c += line(514, 534, 526, 540);
  c += line(514, 546, 526, 540);

  c += pathLine("M702 590 C702 550 702 530 702 524");
  c += label("scoped", 726, 536, "small", "start");
  c += line(688, 470, 700, 470);
  c += line(694, 476, 694, 488);

  c += pathLine("M296 594 C248 594 220 584 188 548");
  c += label("writes", 238, 560);

  return c;
}

function useCaseDiagram() {
  let c = "";
  c += label("UML Use Case Diagram", 450, 34, "title");
  c += `<rect class="uml-box" x="176" y="66" width="550" height="608"/>`;
  c += actor(62, 170, "Student");
  c += actor(64, 436, "Teacher");
  c += actor(770, 292, "Admin");

  c += usecase(330, 146, 96, 28, "Register");
  c += usecase(556, 146, 96, 28, "Login");
  c += usecase(330, 248, 118, 28, "View Posts");
  c += usecase(556, 248, 118, 28, "Search & Filter");
  c += usecase(330, 350, 124, 28, "Create Post");
  c += usecase(556, 350, 126, 28, "Comment & Like");
  c += usecase(330, 466, 112, 28, "View Class Feed");
  c += usecase(556, 466, 120, 28, "Edit Profile");
  c += usecase(450, 576, 142, 30, "Approve Posts / Manage Users");

  c += line(114, 208, 246, 146);
  c += line(114, 216, 246, 248);
  c += line(114, 224, 238, 350);
  c += line(114, 232, 246, 466);
  c += line(114, 240, 444, 576);

  c += line(114, 476, 246, 248);
  c += line(114, 484, 238, 350);
  c += line(114, 492, 430, 350);
  c += line(114, 500, 246, 466);
  c += line(114, 508, 444, 576);

  c += line(770, 346, 592, 576);
  c += line(770, 338, 648, 466);
  c += line(770, 330, 648, 350);
  c += line(770, 322, 648, 248);
  c += line(770, 314, 648, 146);

  return c;
}

function componentDiagram() {
  let c = "";
  c += label("UML Component Diagram", 450, 34, "title");
  c += componentBox(60, 110, 230, 214, "Client Layer", [
    "React + Vite",
    "Pages",
    "UI Components",
    "Responsive Interface",
    "Theme Toggle",
  ]);
  c += componentBox(334, 110, 230, 184, "State Management", [
    "Zustand Store",
    "TanStack Query",
    "Client-side Filters",
    "Session State",
  ]);
  c += componentBox(610, 110, 220, 214, "Server Layer", [
    "Node.js + Express",
    "REST API Routes",
    "Validation",
    "Business Logic",
    "Moderation Flow",
  ]);
  c += componentBox(184, 428, 210, 176, "Authentication", [
    "JWT Tokens",
    "Role-based Access",
    "Protected Routes",
  ]);
  c += componentBox(446, 428, 210, 176, "Data Layer", [
    "Drizzle ORM",
    "Repository Access",
    "Queries & Updates",
  ]);
  c += componentBox(682, 446, 150, 140, "Storage", [
    "SQLite DB",
    "Uploads",
  ]);

  c += pathLine("M290 208 L334 208", "uml-line");
  c += label("UI actions", 312, 198);
  c += pathLine("M564 208 L610 208", "uml-line");
  c += label("API calls", 588, 198);
  c += pathLine("M500 294 L500 428", "uml-line");
  c += label("data access", 500, 360);
  c += pathLine("M670 498 L682 498", "uml-line");
  c += label("persistence", 676, 488, "small", "end");
  c += pathLine("M720 324 L720 446", "uml-line");
  c += label("files", 738, 392, "small", "start");
  c += pathLine("M290 260 C326 260 290 516 394 516", "uml-line");
  c += label("auth state", 320, 410);
  c += pathLine("M610 260 C580 260 632 516 656 516", "uml-line");
  c += label("secure queries", 620, 408);

  return c;
}

function sequenceDiagram() {
  let c = "";
  c += label("UML Sequence Diagram", 450, 34, "title");
  c += lifeline(120, 84, 680, "Client");
  c += lifeline(300, 84, 680, "Store");
  c += lifeline(476, 84, 680, "API");
  c += lifeline(650, 84, 680, "Auth");
  c += lifeline(794, 84, 680, "DB");

  c += label("Login flow", 96, 136, "caption", "start");
  c += message(120, 476, 176, "POST /auth/login");
  c += message(476, 794, 216, "find user by email");
  c += message(794, 476, 256, "user record");
  c += message(476, 650, 296, "verify password");
  c += message(650, 476, 336, "valid");
  c += message(476, 120, 376, "JWT + user");

  c += label("Posts visibility flow", 96, 446, "caption", "start");
  c += message(120, 300, 486, "fetchPosts(filters)");
  c += message(300, 476, 526, "GET /posts");
  c += message(476, 650, 566, "requireAuth");
  c += message(650, 476, 606, "role + class");
  c += message(476, 794, 646, "SELECT filtered posts");
  c += message(794, 476, 686, "posts list");
  return c;
}

function activityDiagram() {
  let c = "";
  c += label("UML Activity Diagram", 450, 34, "title");
  c += `<circle cx="144" cy="126" r="18" fill="${colors.umlStroke}"/>`;
  c += boxNote(92, 168, 130, 68, "Start", ["User opens", "posts feed"]);
  c += boxNote(298, 168, 174, 92, "Authenticate", ["Read JWT token", "Extract role and class"]);
  c += boxNote(560, 168, 174, 92, "Apply Rules", ["Approved only", "Class/global visibility"]);
  c += boxNote(318, 346, 156, 92, "Filter Data", ["Build WHERE clause", "Remove expired posts"]);
  c += boxNote(566, 346, 156, 92, "Return Result", ["Visible posts only", "Render in UI"]);
  c += `<polygon class="uml-box" points="148,346 208,386 148,426 88,386"/>`;
  c += label("Admin?", 148, 392);
  c += `<circle cx="648" cy="574" r="20" fill="${colors.umlStroke}"/>`;
  c += `<circle cx="648" cy="574" r="11" fill="${colors.bg}"/>`;

  c += pathLine("M144 144 L144 168", "uml-line");
  c += pathLine("M222 202 L298 202", "uml-line");
  c += pathLine("M472 214 L560 214", "uml-line");
  c += pathLine("M648 260 L648 346", "uml-line");
  c += pathLine("M560 392 L208 392", "uml-line");
  c += pathLine("M148 346 L148 236", "uml-line");
  c += pathLine("M148 426 L148 504 L648 504 L648 554", "uml-line");
  c += pathLine("M208 386 L318 386", "uml-line");
  c += pathLine("M474 392 L566 392", "uml-line");
  c += label("no", 176, 332, "small", "start");
  c += label("yes", 176, 494, "small", "start");

  return c;
}

write("er-diagram.svg", erDiagram());
write("class-diagram.svg", classDiagram());
write("use-case-diagram.svg", useCaseDiagram());
write("component-diagram.svg", componentDiagram());
write("sequence-publish-approval.svg", sequenceDiagram());
write("activity-diagram-post-visibility.svg", activityDiagram());

console.log("Reference-style diagrams generated in docs/diagrams");
