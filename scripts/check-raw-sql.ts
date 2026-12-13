// NFR-036 / ADR-008.1: no string-built SQL. Flags `sql.raw(` and `.query|.execute|.unsafe(` calls whose
// first argument is a template literal with `${…}` or a string literal joined with `+`, also when the call
// spans several lines. Drizzle `sql` tagged templates (`execute(sql\`…${x}\`)`) are parameterised and are
// not flagged. Reviewed exceptions go in scripts/raw-sql-allowlist.txt as `<path>: <trimmed first line>`
// (one per line, `#` comments allowed). Test files are not scanned (they hold the fixtures).
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";

const SCAN_DIRS = ["app", "cms", "lib", "services", "scripts"];
const EXTENSIONS = /\.(ts|tsx|js|mjs|cjs)$/;
const TEST_FILE = /\.test\.(ts|tsx|js|mjs)$/;
const SELF = "scripts/check-raw-sql.ts";

const RAW_SQL_PATTERNS: RegExp[] = [
  /sql\.raw\(/g,
  /\.(query|execute|unsafe)\(\s*`[^`]*\$\{/g,
  /\.(query|execute|unsafe)\(\s*(["'])[^"'\n]*\2\s*\+/g,
];

export interface RawSqlFinding {
  line: number;
  text: string;
}

/** Pure: every suspicious call in `content`, with the 1-based line where it starts. */
export function findRawSql(content: string): RawSqlFinding[] {
  const lines = content.split(/\r?\n/);
  const lineStarts: number[] = [];
  let offset = 0;
  for (const line of lines) {
    lineStarts.push(offset);
    offset += line.length + 1;
  }
  const normalised = lines.join("\n");
  const lineAt = (index: number) => {
    let line = 0;
    while (line + 1 < lineStarts.length && lineStarts[line + 1] <= index) line++;
    return line;
  };

  const found = new Map<number, RawSqlFinding>();
  for (const pattern of RAW_SQL_PATTERNS) {
    for (const match of normalised.matchAll(pattern)) {
      const line = lineAt(match.index ?? 0);
      found.set(line, { line: line + 1, text: lines[line].trim() });
    }
  }
  return [...found.values()].sort((a, b) => a.line - b.line);
}

function toPosix(path: string): string {
  return path.split("\\").join("/");
}

function listFiles(dir: string, recursive: boolean): string[] {
  if (!existsSync(dir)) return [];
  return readdirSync(dir).flatMap((name) => {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) {
      return recursive && name !== "node_modules" ? listFiles(full, true) : [];
    }
    return EXTENSIONS.test(name) && !TEST_FILE.test(name) ? [full] : [];
  });
}

function main(root: string): void {
  const allowlistFile = join(root, "scripts", "raw-sql-allowlist.txt");
  const allowlist = new Set(
    existsSync(allowlistFile)
      ? readFileSync(allowlistFile, "utf8")
          .split(/\r?\n/)
          .map((line) => line.trim())
          .filter((line) => line !== "" && !line.startsWith("#"))
      : [],
  );

  // Root-level files (proxy.ts, instrumentation.ts, payload.config.ts) plus the server code folders.
  const files = [...listFiles(root, false), ...SCAN_DIRS.flatMap((dir) => listFiles(join(root, dir), true))];
  const findings: string[] = [];
  for (const file of files) {
    const path = toPosix(relative(root, file));
    if (path === SELF) continue;
    for (const { line, text } of findRawSql(readFileSync(file, "utf8"))) {
      if (!allowlist.has(`${path}: ${text}`)) findings.push(`${path}:${line}: ${text}`);
    }
  }

  if (findings.length > 0) {
    console.error("Possible string-built SQL (NFR-036). Use bound parameters or add a reviewed allow-list entry:");
    for (const finding of findings) console.error(`  ${finding}`);
    process.exit(1);
  }
  console.log(`check:sql OK (${files.length} files: root, ${SCAN_DIRS.join(", ")})`);
}

if (import.meta.main) main(process.cwd());
