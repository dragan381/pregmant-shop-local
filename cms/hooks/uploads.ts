import { randomBytes } from "node:crypto";
import { open } from "node:fs/promises";
import path from "node:path";
import { fileTypeFromBuffer } from "file-type";
import { APIError, type CollectionBeforeOperationHook, type PayloadRequest } from "payload";
import sharp from "sharp";
import { isStaffUser } from "../access";
import { confirmedUser } from "../auth/secondFactor";
import { UPLOAD_TOO_MANY_PIXELS, UPLOAD_TYPE_REJECTED } from "./messages";

/** NFR-040: the only types the shop stores, by their signature bytes. */
export const ALLOWED_UPLOADS: Readonly<Record<string, string>> = {
  jpg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  pdf: "application/pdf",
};

/** NFR-040: refused before decoding (a 20,000 × 20,000 px image would need gigabytes of memory). */
export const MAX_IMAGE_PIXELS = 50_000_000;

/** `file-type` needs at most this many bytes to recognise these formats. */
const SNIFF_BYTES = 4100;

type UploadedFile = NonNullable<PayloadRequest["file"]>;

/**
 * Media upload checks (NFR-040, ADR-008.6; Phase 7.3 D2–D4). A `beforeOperation` hook, because
 * Payload decodes the image, builds the WebP sizes and fixes the file name before `beforeValidate`.
 *
 * - The type comes from the signature bytes only: JPG, PNG, WebP or PDF. Payload's own check falls
 *   back to the extension when it recognises nothing, so a text or HTML file named `.jpg` would pass
 *   it; it is refused here. The extension need not match (a PNG saved as `.jpg` is stored as `.png`).
 * - Images above 50 megapixels are refused from the header, before decoding.
 * - The stored name is random plus the detected extension; the name the Editor chose is kept in
 *   `originalFilename` ("Naziv fajla") for the media list and the Phase 8 import.
 */
export const checkUpload: CollectionBeforeOperationHook = async ({ args, operation, req }) => {
  if (operation !== "create" && operation !== "update") return args;
  const file = req.file;
  if (!file) return args;
  // This hook runs before Payload's access check: leave callers who may not upload at all to that
  // check (403), without reading their file. The seed script (overrideAccess) is still checked.
  // If uploads ever become public (Media access.create), drop this line so they are checked too.
  if (!(args as { overrideAccess?: boolean }).overrideAccess && !isStaffUser(confirmedUser(req))) return args;

  const detected = await fileTypeFromBuffer(await readHead(file));
  const mime = detected ? ALLOWED_UPLOADS[detected.ext] : undefined;
  if (!detected || mime === undefined || mime !== detected.mime) {
    throw new APIError(UPLOAD_TYPE_REJECTED, 400, undefined, true);
  }

  if (mime.startsWith("image/") && (await decodedPixels(file)) > MAX_IMAGE_PIXELS) {
    throw new APIError(UPLOAD_TOO_MANY_PIXELS, 400, undefined, true);
  }

  const originalFilename = displayName(file.name);
  file.name = `${randomBytes(16).toString("hex")}.${detected.ext}`;
  file.mimetype = mime;
  // A REST upload without other form fields has no `data` yet.
  const data = (args as { data?: unknown }).data;
  return { ...args, data: { ...(data && typeof data === "object" ? data : {}), originalFilename } };
};

/** The upload is in memory, or in a temp file when Payload's `useTempFiles` is on. */
async function readHead(file: UploadedFile): Promise<Uint8Array> {
  if (file.data && file.data.length > 0) return file.data.subarray(0, SNIFF_BYTES);
  if (!file.tempFilePath) return new Uint8Array();
  const handle = await open(file.tempFilePath, "r");
  try {
    const buffer = Buffer.alloc(SNIFF_BYTES);
    const { bytesRead } = await handle.read(buffer, 0, SNIFF_BYTES, 0);
    return buffer.subarray(0, bytesRead);
  } finally {
    await handle.close();
  }
}

/**
 * Pixels Payload would decode, from the header only: every frame of an animated WebP counts (review
 * MINOR 10). An unreadable image counts as refused.
 */
async function decodedPixels(file: UploadedFile): Promise<number> {
  const input = file.data && file.data.length > 0 ? file.data : file.tempFilePath;
  try {
    const { width = 0, height = 0, pageHeight, pages } = await sharp(input, { limitInputPixels: false }).metadata();
    return width * (pageHeight ?? height) * (pages ?? 1);
  } catch {
    throw new APIError(UPLOAD_TYPE_REJECTED, 400, undefined, true);
  }
}

/** The base name as the Editor saw it, without folders, at most 200 characters. */
function displayName(name: string): string {
  return path.posix.basename(name.replaceAll("\\", "/")).slice(0, 200);
}
