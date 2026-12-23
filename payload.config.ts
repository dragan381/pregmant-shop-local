import path from "node:path";
import { fileURLToPath } from "node:url";
import { postgresAdapter } from "@payloadcms/db-postgres";
import { nodemailerAdapter } from "@payloadcms/email-nodemailer";
import { s3Storage } from "@payloadcms/storage-s3";
import { rsLatin } from "@payloadcms/translations/languages/rsLatin";
import { buildConfig } from "payload";
import sharp from "sharp";
import { Categories } from "./cms/collections/Categories";
import { LoginAttempts } from "./cms/collections/LoginAttempts";
import { Media } from "./cms/collections/Media";
import { Pages } from "./cms/collections/Pages";
import { Products } from "./cms/collections/Products";
import { SystemFlags } from "./cms/collections/SystemFlags";
import { Users } from "./cms/collections/Users";
import { restrictedEditor } from "./cms/editor";
import { Notifications } from "./cms/globals/Notifications";
import { PromoBanner } from "./cms/globals/PromoBanner";
import { SiteSettings } from "./cms/globals/SiteSettings";

const dirname = path.dirname(fileURLToPath(import.meta.url));

/**
 * Read straight from `process.env`, not through `getServerEnv()`: this file is also loaded by
 * `next build` and the Payload CLI, which must work with an empty environment. `lib/env.ts`
 * validates the same variables when the server starts (instrumentation.ts).
 */
const env = (name: string): string | undefined => process.env[name]?.trim() || undefined;

const siteUrl = env("SITE_URL") ?? "http://localhost:3000";
const smtpHost = env("SMTP_HOST");
const smtpPort = Number(env("SMTP_PORT") ?? 1025);
const smtpUser = env("SMTP_USER");
const s3Bucket = env("S3_BUCKET");

export default buildConfig({
  serverURL: siteUrl,
  // Spike S9: an empty list accepts the session cookie from any Origin; the site origin only.
  csrf: [siteUrl],
  cors: [siteUrl],
  secret: env("PAYLOAD_SECRET") ?? "",
  telemetry: false,
  // NFR-046: error responses never carry a stack trace (Payload adds one only with debug on).
  debug: false,
  admin: {
    user: Users.slug,
    // Gravatar would be a third-party request (spike S9, NFR-013).
    avatar: "default",
    // Phase 7.3 D5: a fixed light theme. Payload then renders no inline theme script, so the admin
    // runs under the same strict nonce CSP as the shop (NFR-038); light is the project's theme.
    theme: "light",
    importMap: { baseDir: dirname },
    components: {
      // FR-073: a labelled "Odjava" at the top right of every page (visible on phones without
      // opening the menu), and the same label instead of Payload's bare icon in the side menu.
      actions: [{ path: "/cms/components/LogoutButton#LogoutButton", clientProps: { placement: "header" } }],
      logout: { Button: { path: "/cms/components/LogoutButton#LogoutButton", clientProps: { placement: "nav" } } },
    },
    meta: {
      titleSuffix: " – PREGMAT administracija",
      // Replaces Payload's English defaults; "off" also disables the public /api/og image endpoint.
      description: "Administracija sajta PREGMAT",
      defaultOGImageType: "off",
      openGraph: { siteName: "PREGMAT administracija", description: "Administracija sajta PREGMAT" },
    },
  },
  collections: [Products, Categories, Media, Pages, Users, LoginAttempts, SystemFlags],
  globals: [SiteSettings, PromoBanner, Notifications],
  editor: restrictedEditor,
  // NFR-051: no GraphQL endpoint or playground.
  graphQL: { disable: true },
  localization: {
    // NFR-021: customer texts are localizable; Serbian Latin is the only active language.
    locales: [{ code: "sr-Latn", label: "Srpski (latinica)" }],
    defaultLocale: "sr-Latn",
    fallback: true,
  },
  // Spike S2: the key is "rs-latin", not the import name.
  i18n: { supportedLanguages: { "rs-latin": rsLatin }, fallbackLanguage: "rs-latin" },
  db: postgresAdapter({
    pool: { connectionString: env("DATABASE_URI") ?? "" },
    // Plan §6 migration rule: the schema changes only through committed migrations.
    push: false,
    migrationDir: path.resolve(dirname, "migrations"),
  }),
  // FR-079: uploads up to 10 MB.
  upload: { limits: { fileSize: 10 * 1024 * 1024 } },
  sharp,
  // ADR-007: SMTP, provider-neutral (Mailpit in development). Without SMTP_HOST, Payload logs mail
  // to the console instead (build and unit runs).
  email: smtpHost
    ? nodemailerAdapter({
        defaultFromAddress: env("EMAIL_FROM") ?? "no-reply@localhost",
        defaultFromName: "PREGMAT",
        skipVerify: true,
        transportOptions: {
          host: smtpHost,
          port: smtpPort,
          secure: smtpPort === 465,
          auth: smtpUser ? { user: smtpUser, pass: env("SMTP_PASS") } : undefined,
        },
      })
    : undefined,
  plugins: [
    s3Storage({
      // Local disk (media/) in development; S3-compatible storage when S3_BUCKET is set.
      enabled: s3Bucket !== undefined,
      // The plugin's columns exist either way, so development and production share one schema
      // and one set of migrations.
      alwaysInsertFields: true,
      collections: { media: true },
      bucket: s3Bucket ?? "",
      config: {
        endpoint: env("S3_ENDPOINT"),
        region: env("S3_REGION") ?? "auto",
        forcePathStyle: true,
        credentials: {
          accessKeyId: env("S3_ACCESS_KEY_ID") ?? "",
          secretAccessKey: env("S3_SECRET_ACCESS_KEY") ?? "",
        },
      },
    }),
  ],
  typescript: { outputFile: path.resolve(dirname, "payload-types.ts") },
});
