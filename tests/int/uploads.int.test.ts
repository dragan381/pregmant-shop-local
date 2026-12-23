import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { crc32 } from "node:zlib";
import { APIError, type Payload } from "payload";
import sharp from "sharp";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { UPLOAD_TOO_MANY_PIXELS, UPLOAD_TYPE_REJECTED } from "../../cms/hooks/messages";
import { createStaff, getTestPayload, resetDatabase, TEST_PASSWORD, type SessionUser } from "./helpers";
import { jwt, rest, tokenFor } from "./rest";

// Phase 7.3: upload content checks and no URL upload (NFR-040, ADR-008.6; D2–D4).

let payload: Payload;
let editor: SessionUser;

const GENERATED_NAME = /^[0-9a-f]{32}\.(jpg|png|webp|pdf)$/;

function upload(data: Buffer, name: string, mimetype = "image/jpeg") {
  return payload.create({
    collection: "media",
    data: {},
    file: { data, mimetype, name, size: data.length },
    overrideAccess: false,
    user: editor,
  });
}

async function expectRejected(action: Promise<unknown>, message: string) {
  const error: unknown = await action.then(
    () => undefined,
    (reason: unknown) => reason,
  );
  expect(error).toBeInstanceOf(APIError);
  expect((error as APIError).message).toBe(message);
  expect((error as APIError).status).toBe(400);
}

const jpeg = () => sharp({ create: { width: 40, height: 30, channels: 3, background: "#cc8800" } }).jpeg().toBuffer();
const png = () => sharp({ create: { width: 40, height: 30, channels: 3, background: "#cccccc" } }).png().toBuffer();

/** A PNG whose header claims width × height; only the header exists, so it costs a few bytes. */
function pngHeader(width: number, height: number): Buffer {
  const chunk = (type: string, data: Buffer) => {
    const length = Buffer.alloc(4);
    length.writeUInt32BE(data.length);
    const body = Buffer.concat([Buffer.from(type, "latin1"), data]);
    const crc = Buffer.alloc(4);
    crc.writeUInt32BE(crc32(body));
    return Buffer.concat([length, body, crc]);
  };
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr.writeUInt8(8, 8); // bit depth
  ihdr.writeUInt8(2, 9); // RGB
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", ihdr),
    chunk("IDAT", Buffer.from([0x78, 0x9c, 0x03, 0x00, 0x00, 0x00, 0x00, 0x01])),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

/** The smallest PDF Payload's own structure check accepts. */
const minimalPdf = () =>
  Buffer.from(
    "%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n2 0 obj<</Type/Pages/Kids[]/Count 0>>endobj\n" +
      "xref\n0 3\n0000000000 65535 f \ntrailer<</Size 3/Root 1 0 R>>\nstartxref\n0\n%%EOF\n",
    "latin1",
  );

afterAll(async () => {
  await payload.destroy();
});

beforeAll(async () => {
  payload = await getTestPayload();
  await resetDatabase(payload);
  ({ editor } = await createStaff(payload));
});

describe("disguised files are refused (NFR-040)", () => {
  it("refuses an HTML page renamed to .jpg", async () => {
    const html = Buffer.from("<!doctype html><html><body><script>alert(1)</script></body></html>");
    await expectRejected(upload(html, "slika.jpg"), UPLOAD_TYPE_REJECTED);
  });

  it("refuses an SVG renamed to .jpg", async () => {
    const svg = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" onload="alert(1)"><rect width="1" height="1"/></svg>');
    await expectRejected(upload(svg, "logo.jpg"), UPLOAD_TYPE_REJECTED);
  });

  it("refuses an SVG under its own name", async () => {
    const svg = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"><rect width="1" height="1"/></svg>');
    await expectRejected(upload(svg, "logo.svg", "image/svg+xml"), UPLOAD_TYPE_REJECTED);
  });

  it("refuses a text file named .pdf and a GIF named .png", async () => {
    await expectRejected(upload(Buffer.from("samo tekst, nije PDF"), "uputstvo.pdf", "application/pdf"), UPLOAD_TYPE_REJECTED);
    const gif = await sharp({ create: { width: 4, height: 4, channels: 3, background: "#000" } }).gif().toBuffer();
    await expectRejected(upload(gif, "slika.png", "image/png"), UPLOAD_TYPE_REJECTED);
  });

  it("checks the seed script's uploads too (overrideAccess, no user)", async () => {
    const html = Buffer.from("<html><body>nije slika</body></html>");
    await expectRejected(
      payload.create({
        collection: "media",
        data: {},
        file: { data: html, mimetype: "image/jpeg", name: "LEP-001.jpg", size: html.length },
        overrideAccess: true,
      }),
      UPLOAD_TYPE_REJECTED,
    );
  });

  it("stores nothing for a refused file", async () => {
    expect((await payload.count({ collection: "media", overrideAccess: true })).totalDocs).toBe(0);
  });
});

describe("accepted files get a generated name (NFR-040, D3, D4)", () => {
  it("accepts a real JPEG named x.php.jpg and stores it as <random>.jpg", async () => {
    const doc = await upload(await jpeg(), "x.php.jpg");
    expect(doc.filename).toMatch(GENERATED_NAME);
    expect(doc.filename!.endsWith(".jpg")).toBe(true);
    expect(doc.filename).not.toContain("php");
    expect(doc.originalFilename).toBe("x.php.jpg");
    expect(doc.mimeType).toBe("image/jpeg");
    expect(doc.sizes?.thumb?.filename).toMatch(/\.webp$/);
  });

  it("stores a PNG saved as .jpg under .png, its real type", async () => {
    const doc = await upload(await png(), "telefon-slika.jpg");
    expect(doc.filename).toMatch(/^[0-9a-f]{32}\.png$/);
    expect(doc.mimeType).toBe("image/png");
    expect(doc.originalFilename).toBe("telefon-slika.jpg");
  });

  it("accepts a PDF and keeps only the base name of a path", async () => {
    const doc = await upload(minimalPdf(), "C:\\Users\\vlasnik\\Desktop\\tehnicki-list.pdf", "application/pdf");
    expect(doc.filename).toMatch(/^[0-9a-f]{32}\.pdf$/);
    expect(doc.originalFilename).toBe("tehnicki-list.pdf");
  });

  it("gives two uploads of the same name two different stored names", async () => {
    const first = await upload(await jpeg(), "cement.jpg");
    const second = await upload(await jpeg(), "cement.jpg");
    expect(first.filename).not.toBe(second.filename);
  });

  it("keeps the uploaded name when an update sends no new file (review NIT 19)", async () => {
    const doc = await upload(await jpeg(), "pravi-naziv.jpg");
    const updated = await payload.update({
      collection: "media",
      id: doc.id,
      data: { originalFilename: "lazni-naziv.jpg" },
      overrideAccess: false,
      user: editor,
    });
    expect(updated.originalFilename).toBe("pravi-naziv.jpg");
  });

  it("checks a replaced file on update too", async () => {
    const doc = await upload(await jpeg(), "zamena.jpg");
    const html = Buffer.from("<html><body>nije slika</body></html>");
    await expectRejected(
      payload.update({
        collection: "media",
        id: doc.id,
        data: {},
        file: { data: html, mimetype: "image/jpeg", name: "zamena.jpg", size: html.length },
        overrideAccess: false,
        user: editor,
      }),
      UPLOAD_TYPE_REJECTED,
    );
  });
});

describe("through the REST API, as the admin uploads (review MINOR 12)", () => {
  it("answers a disguised file with 400 and the Serbian message", async () => {
    const token = await tokenFor(payload, editor.email, TEST_PASSWORD);
    const form = new FormData();
    form.append("file", new Blob([Buffer.from("<html><body>nije slika</body></html>")], { type: "image/jpeg" }), "slika.jpg");
    const response = await rest("POST", "/api/media", { headers: jwt(token), body: form });
    expect(response.status).toBe(400);
    expect(((await response.json()) as { errors: { message: string }[] }).errors[0]!.message).toBe(UPLOAD_TYPE_REJECTED);
  });

  it("accepts a real image and stores it under a generated name", async () => {
    const token = await tokenFor(payload, editor.email, TEST_PASSWORD);
    const form = new FormData();
    form.append("file", new Blob([await jpeg()], { type: "image/jpeg" }), "proizvod.jpg");
    const response = await rest("POST", "/api/media", { headers: jwt(token), body: form });
    expect(response.status).toBe(201);
    const { doc } = (await response.json()) as { doc: { filename: string; originalFilename: string } };
    expect(doc.filename).toMatch(GENERATED_NAME);
    expect(doc.originalFilename).toBe("proizvod.jpg");
  });
});

describe("pixel limit (NFR-040)", () => {
  it("refuses a 20,000 × 20,000 px PNG before decoding it", async () => {
    await expectRejected(upload(pngHeader(20_000, 20_000), "ogromna.png", "image/png"), UPLOAD_TOO_MANY_PIXELS);
  });

  it("refuses an image just above 50 megapixels", async () => {
    await expectRejected(upload(pngHeader(10_001, 5_000), "velika.png", "image/png"), UPLOAD_TOO_MANY_PIXELS);
  });
});

describe("no upload from a URL (NFR-040, ADR-008.6)", () => {
  let server: Server;
  let hits = 0;

  beforeAll(async () => {
    server = createServer((_request, response) => {
      hits += 1;
      response.writeHead(200, { "content-type": "image/jpeg" });
      response.end();
    });
    await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  });

  afterAll(async () => {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  });

  it("refuses POST /api/media with a URL and no file, and never fetches it", async () => {
    const { port } = server.address() as AddressInfo;
    const token = await tokenFor(payload, editor.email, TEST_PASSWORD);
    const before = (await payload.count({ collection: "media", overrideAccess: true })).totalDocs;
    const url = `http://127.0.0.1:${port}/slika.jpg`;

    const response = await rest("POST", "/api/media", { headers: jwt(token), json: { url, filename: "slika.jpg" } });

    // Refused by `pasteURL: false` itself, not only by Payload's private-address guard (review MINOR 5).
    expect(response.status).toBe(400);
    expect(await response.text()).toContain("Uploading files from URLs is disabled");
    expect(payload.collections.media.config.upload.pasteURL).toBe(false);
    expect(hits).toBe(0);
    expect((await payload.count({ collection: "media", overrideAccess: true })).totalDocs).toBe(before);
  });

  it("has no paste-URL endpoint either", async () => {
    const { port } = server.address() as AddressInfo;
    const token = await tokenFor(payload, editor.email, TEST_PASSWORD);
    const response = await rest("GET", `/api/media/paste-url?src=${encodeURIComponent(`http://127.0.0.1:${port}/x.jpg`)}`, {
      headers: jwt(token),
    });
    expect(response.status).toBeGreaterThanOrEqual(400);
    expect(hits).toBe(0);
  });
});
