import path from "node:path";
import { fileURLToPath } from "node:url";
import { APIError, type CollectionBeforeDeleteHook, type CollectionConfig } from "payload";
import { anyone, isStaff } from "../access";
import { ADMIN_GROUPS, isTestDataField } from "../fields/shared";
import { checkUpload } from "../hooks/uploads";
import { IMAGE_HINT } from "./Products";

/**
 * A product image row cannot be empty, so the database refuses to delete a picture a product still
 * uses; say why in Serbian instead of a generic error (review MAJOR 5). Category and banner images
 * are optional and simply become empty.
 */
const blockDeleteWhileUsed: CollectionBeforeDeleteHook = async ({ id, req }) => {
  const { docs, totalDocs } = await req.payload.find({
    collection: "products",
    where: { "images.image": { equals: id } },
    limit: 1,
    depth: 0,
    select: { name: true, sku: true },
    overrideAccess: true,
    req,
  });
  if (totalDocs === 0) return;
  const example = docs[0] ? ` (npr. „${docs[0].name}”, šifra ${docs[0].sku})` : "";
  throw new APIError(
    `Ova slika se koristi kod ${totalDocs} proizvoda${example}. Prvo je uklonite iz tih proizvoda, pa je obrišite.`,
    409,
    undefined,
    true,
  );
};

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");

/**
 * Images and PDF datasheets (FR-079, NFR-034). Without S3 settings files go to `media/` on disk
 * (development); with `S3_BUCKET` set the storage plugin in `payload.config.ts` takes over.
 * The 10 MB limit is the global `upload.limits.fileSize` of the config. Content type, pixel limit and
 * the generated file name are checked by `checkUpload`; URL upload is off (NFR-040, Phase 7.3).
 */
export const Media: CollectionConfig = {
  slug: "media",
  labels: { singular: "Slika ili dokument", plural: "Slike i dokumenti" },
  admin: {
    group: ADMIN_GROUPS.catalog,
    description: `Fotografije proizvoda i kategorija (JPG, PNG ili WebP) i PDF dokumenti, do 10 MB. ${IMAGE_HINT}`,
    // The stored name is random (NFR-040), so the list shows the name the file was uploaded with.
    useAsTitle: "originalFilename",
    defaultColumns: ["originalFilename", "mimeType", "filesize", "updatedAt"],
    listSearchableFields: ["originalFilename", "filename"],
    hideAPIURL: true,
  },
  access: {
    read: anyone,
    create: isStaff,
    update: isStaff,
    delete: isStaff,
  },
  hooks: {
    beforeOperation: [checkUpload],
    beforeDelete: [blockDeleteWhileUsed],
  },
  upload: {
    staticDir: path.join(projectRoot, "media"),
    mimeTypes: ["image/jpeg", "image/png", "image/webp", "application/pdf"],
    // NFR-040, ADR-008.6: no upload from a URL (it would make the server fetch any address).
    pasteURL: false,
    adminThumbnail: "thumb",
    focalPoint: false,
    crop: false,
    imageSizes: [
      { name: "thumb", width: 200, formatOptions: { format: "webp" }, withoutEnlargement: true },
      { name: "card", width: 480, formatOptions: { format: "webp" }, withoutEnlargement: true },
      { name: "gallery", width: 1200, formatOptions: { format: "webp" }, withoutEnlargement: true },
    ],
  },
  fields: [
    // Product images carry their own alt text (FR-139); this one stays hidden (plan §3).
    { name: "alt", type: "text", label: "Opis slike (alt)", localized: true, admin: { hidden: true } },
    {
      // Set by `checkUpload` on every upload (Phase 7.3 D4); shown, never typed.
      name: "originalFilename",
      type: "text",
      label: "Naziv fajla",
      maxLength: 200,
      admin: { readOnly: true, description: "Naziv fajla kakav je bio pri otpremanju." },
      // Changes only with a new file; a plain REST update keeps the stored name (review NIT 19).
      hooks: {
        beforeChange: [({ value, originalDoc, operation, req }) => (operation === "update" && !req.file ? originalDoc?.originalFilename : value)],
      },
    },
    isTestDataField,
  ],
};
