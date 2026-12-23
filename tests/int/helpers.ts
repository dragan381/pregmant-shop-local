import { getPayload, ValidationError, type Payload } from "payload";
import config from "../../payload.config";
import type { Category, Page, User } from "../../payload-types";

let cached: Payload | undefined;

/** One Payload instance per test file (each file runs in its own worker). */
export async function getTestPayload(): Promise<Payload> {
  cached ??= await getPayload({ config });
  return cached;
}

export const TEST_PASSWORD = "test-lozinka-dugacka-1"; // gitleaks:allow (test-only account)

/** A user as `req.user` carries it, for Local API calls with `overrideAccess: false`. */
export type SessionUser = User & { collection: "users" };

/** Removes every record the tests can create, so each file starts from an empty database. */
export async function resetDatabase(payload: Payload): Promise<void> {
  // FR-111 refuses a category that still has subcategories, so subcategories go first (as in seed reset).
  const steps = [
    ["products", {}],
    ["categories", { parent: { exists: true } }],
    ["categories", {}],
    ["pages", {}],
    ["media", {}],
    ["users", {}],
    ["login_attempts", {}],
  ] as const;
  for (const [collection, where] of steps) {
    const { errors } = await payload.delete({
      collection,
      where: { and: [{ id: { exists: true } }, where] },
      overrideAccess: true,
    });
    if (errors.length > 0) throw new Error(`resetDatabase: ${collection}: ${errors.map((e) => e.message).join("; ")}`);
  }
}

/** Creates an Administrator first (F14: the first account is always one), then an Editor. */
export async function createStaff(payload: Payload): Promise<{ admin: SessionUser; editor: SessionUser }> {
  const admin = await payload.create({
    collection: "users",
    data: { email: "admin@test.pregmat.local", password: TEST_PASSWORD, role: "admin" },
    overrideAccess: true,
  });
  const editor = await payload.create({
    collection: "users",
    data: { email: "urednik@test.pregmat.local", password: TEST_PASSWORD, role: "editor" },
    overrideAccess: true,
  });
  return { admin: { ...admin, collection: "users" }, editor: { ...editor, collection: "users" } };
}

/** A minimal Lexical document with one paragraph. */
export function richText(text: string): NonNullable<Page["body"]> {
  return {
    root: {
      type: "root",
      direction: "ltr",
      format: "",
      indent: 0,
      version: 1,
      children: [
        {
          type: "paragraph",
          direction: "ltr",
          format: "",
          indent: 0,
          version: 1,
          textFormat: 0,
          children: [{ type: "text", text, detail: 0, format: 0, mode: "normal", style: "", version: 1 }],
        },
      ],
    },
  };
}

export const INFO_PAGES = ["kontakt", "o-nama", "dostava", "reklamacije", "uslovi-kupovine", "privatnost"] as const;

/** The six fixed pages, created the way the seed will create them (`overrideAccess`, FR-141). */
export async function createInfoPages(payload: Payload): Promise<Page[]> {
  const pages: Page[] = [];
  for (const slug of INFO_PAGES) {
    pages.push(
      await payload.create({
        collection: "pages",
        data: { slug, title: `[PLACEHOLDER] ${slug}`, body: richText(`[PLACEHOLDER] Tekst stranice ${slug}.`) },
        overrideAccess: true,
      }),
    );
  }
  return pages;
}

export async function createCategory(payload: Payload, name: string, slug: string): Promise<Category> {
  return payload.create({ collection: "categories", data: { name, slug, icon: "cement" }, overrideAccess: true });
}

/**
 * Asserts a Payload `ValidationError` whose field message (the text the admin shows next to the
 * field) matches; the error's own message only names the field.
 */
export async function expectFieldError(action: Promise<unknown>, path: string, message: RegExp): Promise<void> {
  const error: unknown = await action.then(
    () => undefined,
    (reason: unknown) => reason,
  );
  if (!(error instanceof ValidationError)) throw new Error(`expected a ValidationError, got ${String(error)}`);
  const field = error.data.errors.find((entry) => entry.path === path);
  if (field === undefined) throw new Error(`no error for ${path}: ${JSON.stringify(error.data.errors)}`);
  if (!message.test(field.message)) throw new Error(`message for ${path} was "${field.message}"`);
}
