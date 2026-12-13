// NFR-012: the build output must not carry secrets. Run after `next build`.
// 1. Client bundles (.next/static) must not contain credential URIs, private keys, cloud keys or the
//    names of server-only secret variables (a name there means client code reads server config).
// 2. No file under .next (except the build cache) may contain the literal value of a secret variable
//    that is set in the current environment (CI sets dummy values).
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";

const ROOT = process.cwd();
const BUILD_DIR = join(ROOT, ".next");
const CLIENT_DIR = join(BUILD_DIR, "static");
const TEXT_FILES = /\.(js|mjs|cjs|json|html|rsc|txt|css|map|body|meta)$/;

const SECRET_VARIABLES = [
  "DATABASE_URI",
  "DATABASE_URI_MIGRATE",
  "PAYLOAD_SECRET",
  "S3_ACCESS_KEY_ID",
  "S3_SECRET_ACCESS_KEY",
  "SMTP_USER",
  "SMTP_PASS",
  "IP_HASH_SECRET",
  "CRON_SECRET",
  "TELEGRAM_BOT_TOKEN",
  "TELEGRAM_WEBHOOK_SECRET",
  "PRELAUNCH_PASSWORD",
  "TEST_ORDERS_TOKEN",
];

const CLIENT_PATTERNS: { name: string; pattern: RegExp }[] = [
  { name: "credential URI", pattern: /\b(postgres(ql)?|mysql|mongodb(\+srv)?|smtps?):\/\/[^\s"'`/:@]+:[^\s"'`/@]+@/ },
  { name: "private key", pattern: /-----BEGIN [A-Z ]*PRIVATE KEY-----/ },
  { name: "AWS access key", pattern: /\bAKIA[0-9A-Z]{16}\b/ },
  { name: "secret variable name", pattern: new RegExp(`\\b(${SECRET_VARIABLES.join("|")})\\b`) },
];

function listFiles(dir: string): string[] {
  if (!existsSync(dir)) return [];
  return readdirSync(dir).flatMap((name) => {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) return name === "cache" ? [] : listFiles(full);
    return TEXT_FILES.test(name) ? [full] : [];
  });
}

if (!existsSync(BUILD_DIR)) {
  console.error("check:build-secrets: .next not found, run `npm run build` first.");
  process.exit(1);
}

const findings: string[] = [];

for (const file of listFiles(CLIENT_DIR)) {
  const content = readFileSync(file, "utf8");
  for (const { name, pattern } of CLIENT_PATTERNS) {
    if (pattern.test(content)) findings.push(`${relative(ROOT, file)}: ${name}`);
  }
}

const secretValues = SECRET_VARIABLES.flatMap((name) => {
  const value = process.env[name];
  return value && value.length >= 8 ? [{ name, value }] : [];
});
if (secretValues.length > 0) {
  for (const file of listFiles(BUILD_DIR)) {
    const content = readFileSync(file, "utf8");
    for (const { name, value } of secretValues) {
      // Only the variable name is reported, never the value.
      if (content.includes(value)) findings.push(`${relative(ROOT, file)}: value of ${name}`);
    }
  }
}

if (findings.length > 0) {
  console.error("Secrets found in the build output (NFR-012):");
  for (const finding of findings) console.error(`  ${finding}`);
  process.exit(1);
}
console.log(`check:build-secrets OK (${secretValues.length} secret value(s) checked)`);
