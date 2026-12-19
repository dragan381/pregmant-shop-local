import { describe, expect, it } from "vitest";
import { loadCart, MAX_AGE_MS, saveCart, STORAGE_KEY, STORAGE_VERSION, type CartStorageLike } from "./cartStorage";
import type { CartLine } from "./types";

class MemoryStorage implements CartStorageLike {
  values = new Map<string, string>();
  getItem(key: string) {
    return this.values.get(key) ?? null;
  }
  setItem(key: string, value: string) {
    this.values.set(key, value);
  }
  removeItem(key: string) {
    this.values.delete(key);
  }
}

const line: CartLine = {
  productId: "1",
  quantity: 10,
  product: {
    sku: "CEM-001",
    slug: "portland-cement-25-kg",
    name: "Portland cement 25 kg",
    brand: null,
    unit: "kom",
    packaging: "vreća 25 kg",
    price: 850,
    quantityStep: null,
    imageUrl: "/images/category-cement.jpg",
  },
};

const NOW = Date.UTC(2026, 11, 14, 12);

describe("cart storage (FR-035, US-005)", () => {
  it("survives a reload", () => {
    const storage = new MemoryStorage();
    saveCart(storage, [line], NOW);
    expect(loadCart(storage, NOW + 1000)).toEqual([line]);
  });

  it("reads a line stored before Phase 5 without a quantity step", () => {
    const storage = new MemoryStorage();
    const oldProduct: Record<string, unknown> = { ...line.product };
    delete oldProduct.quantityStep;
    storage.setItem(STORAGE_KEY, JSON.stringify({ version: STORAGE_VERSION, savedAt: NOW, lines: [{ ...line, product: oldProduct }] }));
    expect(loadCart(storage, NOW)).toEqual([{ ...line, product: { ...line.product, quantityStep: null } }]);
  });

  it("keeps a stored quantity step", () => {
    const storage = new MemoryStorage();
    const stepped = { ...line, product: { ...line.product, quantityStep: 6 } };
    saveCart(storage, [stepped], NOW);
    expect(loadCart(storage, NOW)).toEqual([stepped]);
  });

  it("is still there after 30 days and gone after that", () => {
    const storage = new MemoryStorage();
    saveCart(storage, [line], NOW);
    expect(loadCart(storage, NOW + MAX_AGE_MS)).toEqual([line]);
    expect(loadCart(storage, NOW + MAX_AGE_MS + 1)).toEqual([]);
  });

  it("counts the 30 days from the last save (every visit saves)", () => {
    const storage = new MemoryStorage();
    saveCart(storage, [line], NOW);
    saveCart(storage, [line], NOW + MAX_AGE_MS - 1);
    expect(loadCart(storage, NOW + MAX_AGE_MS + 1000)).toEqual([line]);
  });

  it("drops a cart stored with another version", () => {
    const storage = new MemoryStorage();
    storage.setItem(STORAGE_KEY, JSON.stringify({ version: STORAGE_VERSION + 1, savedAt: NOW, lines: [line] }));
    expect(loadCart(storage, NOW)).toEqual([]);
  });

  const store = (storage: MemoryStorage, lines: unknown[], savedAt = NOW) =>
    storage.setItem(STORAGE_KEY, JSON.stringify({ version: STORAGE_VERSION, savedAt, lines }));

  it("treats a broken envelope as an empty cart", () => {
    const storage = new MemoryStorage();
    storage.setItem(STORAGE_KEY, "{not json");
    expect(loadCart(storage, NOW)).toEqual([]);
    storage.setItem(STORAGE_KEY, JSON.stringify({ version: STORAGE_VERSION, lines: [line] }));
    expect(loadCart(storage, NOW)).toEqual([]);
  });

  it("drops a bad line and keeps the good ones", () => {
    const storage = new MemoryStorage();
    const other = { ...line, productId: "2" };
    store(storage, [line, { ...line, productId: "3", quantity: 0 }, { ...line, productId: "abc" }, "junk", other]);
    expect(loadCart(storage, NOW)).toEqual([line, other]);
  });

  it("keeps only numeric product ids, as the cart check accepts them", () => {
    const storage = new MemoryStorage();
    store(storage, [{ ...line, productId: "1 OR 1=1" }, { ...line, productId: "-1" }]);
    expect(loadCart(storage, NOW)).toEqual([]);
  });

  it("keeps the first 100 lines and drops duplicates", () => {
    const storage = new MemoryStorage();
    const many = Array.from({ length: 101 }, (_, i) => ({ ...line, productId: String(i + 1) }));
    store(storage, [line, ...many]);
    const loaded = loadCart(storage, NOW);
    expect(loaded).toHaveLength(100);
    expect(new Set(loaded.map((l) => l.productId)).size).toBe(100);
  });

  it("accepts long product texts, since the cart check replaces them", () => {
    const storage = new MemoryStorage();
    const long = { ...line, product: { ...line.product, name: "x".repeat(400) } };
    store(storage, [long]);
    expect(loadCart(storage, NOW)).toEqual([long]);
  });

  it("rejects a cart saved in the future (edited by hand)", () => {
    const storage = new MemoryStorage();
    store(storage, [line], NOW + 2 * 24 * 60 * 60 * 1000);
    expect(loadCart(storage, NOW)).toEqual([]);
    store(storage, [line], NOW + 60_000); // a small clock difference is fine
    expect(loadCart(storage, NOW)).toEqual([line]);
  });

  it("is empty when nothing is stored", () => {
    expect(loadCart(new MemoryStorage(), NOW)).toEqual([]);
  });

  it("removes the key for an empty cart", () => {
    const storage = new MemoryStorage();
    saveCart(storage, [line], NOW);
    saveCart(storage, [], NOW);
    expect(storage.values.has(STORAGE_KEY)).toBe(false);
  });

  it("keeps working when storage is blocked or full", () => {
    const blocked: CartStorageLike = {
      getItem: () => {
        throw new Error("SecurityError");
      },
      setItem: () => {
        throw new Error("QuotaExceededError");
      },
      removeItem: () => {
        throw new Error("SecurityError");
      },
    };
    expect(loadCart(blocked, NOW)).toEqual([]);
    expect(() => saveCart(blocked, [line], NOW)).not.toThrow();
    expect(() => saveCart(blocked, [], NOW)).not.toThrow();
  });
});
