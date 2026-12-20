import type { Field } from "payload";
import { describe, expect, it } from "vitest";
import { Categories } from "./collections/Categories";
import { Pages } from "./collections/Pages";
import { Products } from "./collections/Products";
import { PromoBanner } from "./globals/PromoBanner";
import { SiteSettings } from "./globals/SiteSettings";

/**
 * NFR-021 review: every customer-text field can hold a second language later (Payload localization,
 * only sr-Latn active), and codes, prices, flags and slugs are not localized (ADR-005).
 */

/** Data paths ("seo.title", "specs.label") of every named field, through rows, tabs, groups and arrays. */
function fieldPaths(fields: Field[], prefix = ""): Map<string, Field> {
  const paths = new Map<string, Field>();
  for (const field of fields) {
    if (field.type === "tabs") {
      for (const tab of field.tabs) {
        const tabPrefix = "name" in tab && tab.name ? `${prefix}${tab.name}.` : prefix;
        fieldPaths(tab.fields, tabPrefix).forEach((value, key) => paths.set(key, value));
      }
      continue;
    }
    const path = "name" in field && field.name ? `${prefix}${field.name}` : null;
    if (path) paths.set(path, field);
    if ("fields" in field) {
      fieldPaths(field.fields, path ? `${path}.` : prefix).forEach((value, key) => paths.set(key, value));
    }
  }
  return paths;
}

const LOCALIZED: Record<string, { fields: Field[]; paths: string[] }> = {
  products: {
    fields: Products.fields,
    paths: ["name", "packaging", "description", "specs.label", "specs.value", "images.alt", "seo.title", "seo.description"],
  },
  categories: { fields: Categories.fields, paths: ["name", "description"] },
  pages: { fields: Pages.fields, paths: ["title", "description", "body"] },
  siteSettings: {
    fields: SiteSettings.fields,
    paths: ["trustBar.text", "heroTitle", "heroSubtitle", "paymentText", "deliveryText", "submitLabel", "submitNote", "workingHours"],
  },
  promoBanner: { fields: PromoBanner.fields, paths: ["title", "text"] },
};

const NOT_LOCALIZED: Record<string, { fields: Field[]; paths: string[] }> = {
  products: {
    fields: Products.fields,
    paths: ["sku", "slug", "brand", "price", "oldPrice", "unit", "outOfStock", "status", "searchText", "skuKey", "category"],
  },
  categories: { fields: Categories.fields, paths: ["slug", "parent", "icon", "sortOrder"] },
  pages: { fields: Pages.fields, paths: ["slug"] },
  siteSettings: { fields: SiteSettings.fields, paths: ["phone", "email", "pib", "companyRegNo", "mapEmbedUrl"] },
};

describe("NFR-021 localized fields", () => {
  for (const [owner, { fields, paths }] of Object.entries(LOCALIZED)) {
    it.each(paths)(`${owner}.%s is localized`, (path) => {
      const field = fieldPaths(fields).get(path);
      expect(field, `${owner}.${path} exists`).toBeDefined();
      expect(field && "localized" in field && field.localized).toBe(true);
    });
  }

  for (const [owner, { fields, paths }] of Object.entries(NOT_LOCALIZED)) {
    it.each(paths)(`${owner}.%s is not localized`, (path) => {
      const field = fieldPaths(fields).get(path);
      expect(field, `${owner}.${path} exists`).toBeDefined();
      expect(field && "localized" in field ? Boolean(field.localized) : false).toBe(false);
    });
  }
});
