import { APIError, type Payload, type RequiredDataFromCollectionSlug } from "payload";
import sharp from "sharp";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createCategory, createStaff, getTestPayload, resetDatabase, type SessionUser } from "./helpers";

let payload: Payload;
let editor: SessionUser;
let categoryId: number;

async function uploadImage(name: string) {
  const data = await sharp({ create: { width: 40, height: 30, channels: 3, background: "#cccccc" } }).png().toBuffer();
  return payload.create({
    collection: "media",
    data: {},
    file: { data, mimetype: "image/png", name, size: data.length },
    overrideAccess: false,
    user: editor,
  });
}

afterAll(async () => {
  await payload.destroy();
});

beforeAll(async () => {
  payload = await getTestPayload();
  await resetDatabase(payload);
  ({ editor } = await createStaff(payload));
  categoryId = (await createCategory(payload, "Alat", "alat")).id;
});

describe("deleting a media file (review MAJOR 5)", () => {
  it("refuses to delete an image a product uses, with a Serbian reason", async () => {
    const image = await uploadImage("koristi-se.png");
    await payload.create({
      collection: "products",
      data: {
        sku: "ALT-001",
        name: "Čekić 500 g",
        category: categoryId,
        price: 900,
        unit: "kom",
        images: [{ image: image.id }],
      } as RequiredDataFromCollectionSlug<"products">,
      overrideAccess: false,
      user: editor,
    });

    const attempt = payload.delete({ collection: "media", id: image.id, overrideAccess: false, user: editor });
    await expect(attempt).rejects.toBeInstanceOf(APIError);
    await expect(attempt).rejects.toThrow(/koristi kod 1 proizvoda.*ALT-001/);
    expect((await payload.findByID({ collection: "media", id: image.id, overrideAccess: true })).id).toBe(image.id);
  });

  it("deletes an image no product uses", async () => {
    const image = await uploadImage("slobodna.png");
    await payload.delete({ collection: "media", id: image.id, overrideAccess: false, user: editor });
    const { totalDocs } = await payload.find({ collection: "media", where: { id: { equals: image.id } }, overrideAccess: true });
    expect(totalDocs).toBe(0);
  });
});
