// NFR-020: everything a visitor or the Editor sees is Serbian Latin, and the UI never says "korpa".
// Parses the UI sources with the TypeScript compiler and checks the texts a user can see: JSX text,
// UI attributes (aria-label, title, placeholder, alt, label), string props of our own components
// (`<EmptyState heading="…">`), toast(...) arguments and object properties such as `description`,
// also through `a ? "x" : "y"`, `a ?? "x"`, `a || "x"` and `a && "x"`, plus every string in
// lib/messages and data/placeholder. Known blind spot: a constant declared first and rendered later
// (`const T = "…"; <p>{T}</p>`); keep such texts in lib/messages, which is scanned in full. A word
// from ENGLISH_UI_WORDS fails the check; so does any word starting with "korp" in any string of the
// scanned files. Comments and identifiers are not checked. Test files are skipped.
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import ts from "typescript";

// cms/: the admin labels, help texts and validation messages the Editor sees (Phase 7, NFR-020).
const SCAN_DIRS = ["app", "components", "cms", "lib/messages", "data/placeholder"];
/** Folders whose every string is user-facing text. */
const ALL_STRINGS_DIRS = ["lib/messages/", "data/placeholder/"];
const EXTENSIONS = /\.(ts|tsx)$/;
const TEST_FILE = /\.test\.(ts|tsx)$/;

const UI_ATTRIBUTES = new Set(["aria-label", "aria-description", "aria-placeholder", "title", "placeholder", "alt", "label"]);
const UI_PROPERTIES = new Set(["description", "title", "label", "message", "text", "placeholder"]);
/** Props of capitalised components that carry code values, not text. */
const CODE_PROPS = new Set([
  "className", "href", "id", "type", "variant", "size", "side", "align", "key", "name", "role", "src",
  "as", "value", "defaultValue", "inputMode", "autoComplete", "enterKeyHint", "method", "action",
  "target", "rel", "htmlFor", "orientation", "dir", "sizes", "targetId", "icon", "loading", "decoding",
]);
const TOAST = /^toast(\.\w+)?$/;

/**
 * English words that would only appear in untranslated UI. Words that are also Serbian ("to",
 * "more", "sale") are left out on purpose.
 */
export const ENGLISH_UI_WORDS = new Set([
  "add", "about", "address", "and", "apply", "available", "back", "call", "cancel", "cart",
  "categories", "category", "checkout", "clear", "close", "contact", "continue", "delete", "details",
  "edit", "error", "filter", "filters", "found", "free", "hide", "home", "invalid", "loading",
  "login", "logout", "menu", "name", "next", "open", "order", "orders", "page", "phone", "please",
  "previous", "price", "product", "products", "quantity", "remove", "required", "results", "save",
  "search", "send", "shipping", "show", "slide", "sort", "stock", "submit", "success", "the",
  "total", "unavailable", "view", "welcome", "with", "yes", "your",
]);

export interface UiStringFinding {
  line: number;
  word: string;
  text: string;
}

/** The node whose parent decides whether a literal is UI text: climbs `?:`, `??`, `||`, `&&` and `( )`. */
function textPosition(node: ts.Node): ts.Node {
  let current = node;
  for (;;) {
    const parent = current.parent;
    const climbs =
      ts.isParenthesizedExpression(parent) ||
      (ts.isConditionalExpression(parent) && parent.condition !== current) ||
      // Either side of ?? and || can be the value shown; only the right side of && can.
      (ts.isBinaryExpression(parent) &&
        ([ts.SyntaxKind.QuestionQuestionToken, ts.SyntaxKind.BarBarToken].includes(parent.operatorToken.kind) ||
          (parent.operatorToken.kind === ts.SyntaxKind.AmpersandAmpersandToken && parent.right === current)));
    if (!climbs) return current;
    current = parent;
  }
}

function isUiAttributeName(attribute: ts.JsxAttribute): boolean {
  const name = attribute.name.getText();
  if (UI_ATTRIBUTES.has(name)) return true;
  // String props of our own (capitalised) components, for example <EmptyState heading="…">.
  const tag = attribute.parent.parent.tagName.getText();
  return /^[A-Z]/.test(tag) && !CODE_PROPS.has(name) && !name.startsWith("data-") && !name.startsWith("aria-");
}

function isUiString(literal: ts.Node): boolean {
  const node = textPosition(literal);
  const parent = node.parent;
  if (ts.isJsxAttribute(parent)) return isUiAttributeName(parent);
  if (ts.isJsxExpression(parent)) {
    if (ts.isJsxAttribute(parent.parent)) return isUiAttributeName(parent.parent);
    // {"text"} as a JSX child.
    return ts.isJsxElement(parent.parent) || ts.isJsxFragment(parent.parent);
  }
  if (ts.isPropertyAssignment(parent) && parent.initializer === node) {
    return UI_PROPERTIES.has(parent.name.getText().replace(/["']/g, ""));
  }
  if (ts.isCallExpression(parent) && parent.arguments.includes(node as ts.Expression)) {
    return TOAST.test(parent.expression.getText());
  }
  return false;
}

/** Developer-facing strings inside the all-strings folders: `throw new Error(...)` and file paths. */
function isDeveloperString(node: ts.Node, text: string): boolean {
  const parent = node.parent;
  if (ts.isNewExpression(parent) && /Error$/.test(parent.expression.getText())) return true;
  return !/\s/.test(text) && text.includes("/");
}

/** The literal text of a string or template literal (template expressions are left out). */
function literalText(node: ts.Node): string | null {
  if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) return node.text;
  if (ts.isTemplateExpression(node)) {
    return [node.head.text, ...node.templateSpans.map((span) => span.literal.text)].join(" ");
  }
  return null;
}

/** Pure: findings for one source file. `allStrings` treats every string as UI text. */
export function findUiStringProblems(source: string, fileName: string, allStrings: boolean): UiStringFinding[] {
  const file = ts.createSourceFile(fileName, source, ts.ScriptTarget.Latest, true, fileName.endsWith(".tsx") ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
  const findings: UiStringFinding[] = [];

  const check = (node: ts.Node, text: string, isUi: boolean) => {
    const line = file.getLineAndCharacterOfPosition(node.getStart(file)).line + 1;
    for (const word of text.toLowerCase().match(/\p{L}+/gu) ?? []) {
      if (word.startsWith("korp")) findings.push({ line, word, text: text.trim() });
      else if (isUi && ENGLISH_UI_WORDS.has(word)) findings.push({ line, word, text: text.trim() });
    }
  };

  const visit = (node: ts.Node) => {
    if (ts.isJsxText(node)) {
      if (node.text.trim() !== "") check(node, node.text, true);
    } else if (ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) {
      return; // module paths are not text
    } else {
      const text = literalText(node);
      if (text !== null) {
        // "use client" and other directives are not text either.
        if (!(ts.isExpressionStatement(node.parent) && ts.isStringLiteral(node))) {
          check(node, text, (allStrings && !isDeveloperString(node, text)) || isUiString(node));
        }
        if (ts.isTemplateExpression(node)) node.templateSpans.forEach((span) => visit(span.expression));
        return;
      }
    }
    ts.forEachChild(node, visit);
  };
  visit(file);
  return findings;
}

function toPosix(path: string): string {
  return path.split("\\").join("/");
}

function listFiles(dir: string): string[] {
  if (!existsSync(dir)) return [];
  return readdirSync(dir).flatMap((name) => {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) return listFiles(full);
    return EXTENSIONS.test(name) && !TEST_FILE.test(name) ? [full] : [];
  });
}

function main(root: string): void {
  const files = SCAN_DIRS.flatMap((dir) => listFiles(join(root, dir)));
  const problems: string[] = [];
  for (const file of files) {
    const path = toPosix(relative(root, file));
    const allStrings = ALL_STRINGS_DIRS.some((dir) => path.startsWith(dir));
    for (const { line, word, text } of findUiStringProblems(readFileSync(file, "utf8"), path, allStrings)) {
      problems.push(`${path}:${line}: "${word}" in "${text}"`);
    }
  }
  if (problems.length > 0) {
    console.error('UI text that is not Serbian, or says "korpa" (NFR-020):');
    for (const problem of problems) console.error(`  ${problem}`);
    process.exit(1);
  }
  console.log(`check:strings OK (${files.length} files: ${SCAN_DIRS.join(", ")})`);
}

if (import.meta.main) main(process.cwd());
