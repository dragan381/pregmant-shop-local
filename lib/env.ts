import { z } from "./zod";

/**
 * Server environment (plan §2.4 variable matrix). Validated once per process, lazily, so that
 * `next build` with an empty environment still passes (the check runs from `instrumentation.ts`
 * at server start only). Error messages name variables, never their values.
 *
 * Payload variables (DATABASE_URI, PAYLOAD_SECRET, S3_*, SMTP_*) are optional for local and CI use
 * (the public site does not read the database before Phase 9); deployed environments (APP_ENV
 * preview or production) must set the core ones, S3 included (Phase 7b). IP_HASH_SECRET and TRUSTED_IP_HEADER are required
 * on every running server from Phase 7.3 (login limit). PAYLOAD_SECRET, when set, has at least 32
 * characters everywhere (NFR-012).
 * A production server (NODE_ENV=production, i.e. `next start`) without APP_ENV refuses to start, so a
 * forgotten APP_ENV can never skip these checks (fail closed, as FR-105).
 */

export const APP_ENVS = ["local", "ci", "preview", "production"] as const;
export type AppEnv = (typeof APP_ENVS)[number];

const DEPLOYED_ENVS: readonly AppEnv[] = ["preview", "production"];

/** NFR-012: at least 32 random bytes' worth of characters, different per environment. */
export const MIN_PAYLOAD_SECRET_LENGTH = 32;

// An empty value in a .env file means "not set".
const optional = <T extends z.ZodType>(schema: T) =>
  z.preprocess((value) => (value === "" ? undefined : value), schema.optional());

const text = optional(z.string().trim().min(1));
const httpUrl = optional(z.url({ protocol: /^https?$/ }));

const serverEnvSchema = z
  .object({
    NODE_ENV: text,
    APP_ENV: optional(z.enum(APP_ENVS)),
    SITE_URL: httpUrl,

    DATABASE_URI: text,
    DATABASE_URI_MIGRATE: text,
    PAYLOAD_SECRET: optional(z.string().trim().min(MIN_PAYLOAD_SECRET_LENGTH)),

    S3_BUCKET: text,
    S3_ENDPOINT: httpUrl,
    S3_REGION: text,
    S3_ACCESS_KEY_ID: text,
    S3_SECRET_ACCESS_KEY: text,

    SMTP_HOST: text,
    SMTP_PORT: optional(z.coerce.number().int().min(1).max(65535)),
    SMTP_USER: text,
    SMTP_PASS: text,
    EMAIL_FROM: text,

    IP_HASH_SECRET: text,
    TRUSTED_IP_HEADER: optional(z.string().trim().toLowerCase().min(1)),

    CRON_SECRET: text,
    TELEGRAM_BOT_TOKEN: text,
    TELEGRAM_WEBHOOK_SECRET: text,

    PRELAUNCH_PROTECTION: text,
    PRELAUNCH_USER: text,
    PRELAUNCH_PASSWORD: optional(z.string().min(16)),

    TEST_ORDERS_TOKEN: text,
    HSTS_ENABLED: optional(z.literal("1")),
    CSP_MODE: optional(z.enum(["enforce", "report-only"])),
  })
  .superRefine((env, ctx) => {
    const requireVariable = (name: keyof typeof env) => {
      if (env[name] === undefined) {
        ctx.addIssue({ code: "custom", path: [name], message: "required" });
      }
    };

    if (env.NODE_ENV === "production") {
      requireVariable("APP_ENV");
    }

    if (env.APP_ENV && DEPLOYED_ENVS.includes(env.APP_ENV)) {
      requireVariable("SITE_URL");
      requireVariable("DATABASE_URI");
      requireVariable("PAYLOAD_SECRET");
      // Decision 6 (Phase 7b): media live on R2 on both hosts. Without S3 an upload would land on
      // the container's own disk and be lost at the next deploy.
      requireVariable("S3_BUCKET");
      // The Secure cookie flag and upgrade-insecure-requests follow SITE_URL (NFR-039, Phase 7.3).
      if (env.SITE_URL !== undefined && !env.SITE_URL.startsWith("https://")) {
        ctx.addIssue({ code: "custom", path: ["SITE_URL"], message: "must be https" });
      }
      if (env.IP_HASH_SECRET !== undefined && env.IP_HASH_SECRET.length < MIN_PAYLOAD_SECRET_LENGTH) {
        ctx.addIssue({ code: "custom", path: ["IP_HASH_SECRET"], message: "too short" });
      }
    }

    // Phase 7.3: the login limit (NFR-042, NFR-050) hashes the client address on every running
    // server, so a configured environment or any `next dev`/`next start` needs both. Unit tests and
    // `next build` (no APP_ENV, NODE_ENV test or unset) do not.
    if (env.APP_ENV !== undefined || env.NODE_ENV === "development" || env.NODE_ENV === "production") {
      requireVariable("IP_HASH_SECRET");
      requireVariable("TRUSTED_IP_HEADER");
    }

    // Partial settings would fail only at the first upload or email (7.1 follow-up, Phase 7b).
    if (env.S3_BUCKET !== undefined) {
      for (const name of ["S3_ENDPOINT", "S3_REGION", "S3_ACCESS_KEY_ID", "S3_SECRET_ACCESS_KEY"] as const) {
        requireVariable(name);
      }
    }
    if (env.SMTP_HOST !== undefined && env.APP_ENV && DEPLOYED_ENVS.includes(env.APP_ENV)) {
      requireVariable("SMTP_PORT");
      requireVariable("EMAIL_FROM");
    }

    // A deployed environment must run a production build: `next dev` would expose dev-only CSP
    // relaxations, stack traces and unminified code (Phase 7.1).
    if (env.APP_ENV && DEPLOYED_ENVS.includes(env.APP_ENV) && env.NODE_ENV !== "production") {
      ctx.addIssue({ code: "custom", path: ["NODE_ENV"], message: "must be production" });
    }

    // The rate-limit bypass for load scripts exists on preview only (plan §2.4).
    if (env.APP_ENV === "production" && env.TEST_ORDERS_TOKEN !== undefined) {
      ctx.addIssue({
        code: "custom",
        path: ["TEST_ORDERS_TOKEN"],
        message: "must not be set in production",
      });
    }
  });

export type ServerEnv = z.infer<typeof serverEnvSchema>;

export class EnvValidationError extends Error {
  readonly variables: string[];

  constructor(variables: string[]) {
    super(`Invalid or missing environment variables: ${variables.join(", ")}`);
    this.name = "EnvValidationError";
    this.variables = variables;
  }
}

/** Pure parser, used by tests and by `getServerEnv`. Throws `EnvValidationError`. */
export function parseServerEnv(source: Record<string, string | undefined>): ServerEnv {
  const result = serverEnvSchema.safeParse(source);
  if (!result.success) {
    const variables = [...new Set(result.error.issues.map((issue) => String(issue.path[0])))];
    throw new EnvValidationError(variables.sort());
  }
  return result.data;
}

let cachedEnv: ServerEnv | undefined;

export function getServerEnv(): ServerEnv {
  cachedEnv ??= parseServerEnv(process.env);
  return cachedEnv;
}

/** Tests only: the next `getServerEnv()` reads `process.env` again. */
export function resetServerEnvCache(): void {
  cachedEnv = undefined;
}

/**
 * The public origin for absolute URLs (canonical links, JSON-LD, sitemap). Local runs and tests
 * without `SITE_URL` use the dev server; preview and production require it (see above).
 */
export function siteUrl(): string {
  return getServerEnv().SITE_URL ?? "http://localhost:3000";
}

/** Called from `instrumentation.ts` on the Node.js runtime: a bad environment stops the server. */
export function assertServerEnvOrExit(): void {
  try {
    getServerEnv();
  } catch (error) {
    if (error instanceof EnvValidationError) {
      console.error(JSON.stringify({ level: "fatal", event: "env_invalid", variables: error.variables }));
      process.exit(1);
      return;
    }
    throw error;
  }
}
