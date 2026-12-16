import { describe, expect, it } from "vitest";
import { fullName } from "./fullName";

describe("fullName (BR-023)", () => {
  it("adds the brand after the name", () => {
    expect(fullName("Lepak za pločice CM 11", "Ceresit")).toBe("Lepak za pločice CM 11 Ceresit");
  });

  it("is the name alone without a brand", () => {
    expect(fullName("Lepak za pločice", null)).toBe("Lepak za pločice");
    expect(fullName("Lepak za pločice", "  ")).toBe("Lepak za pločice");
  });

  it("does not repeat a brand the name already contains, compared under FR-030", () => {
    expect(fullName("Knauf Perlfix lepak", "Knauf")).toBe("Knauf Perlfix lepak");
    expect(fullName("Boja Sumadija Kolor 5 l", "Šumadija Kolor")).toBe("Boja Sumadija Kolor 5 l");
  });

  it("compares whole words, so a short brand inside a longer word is still added", () => {
    expect(fullName("Baumit lepak", "Bau")).toBe("Baumit lepak Bau");
    expect(fullName("Lepak za gips-ploče", "K")).toBe("Lepak za gips-ploče K");
    expect(fullName("Lepak K 25 kg", "K")).toBe("Lepak K 25 kg");
  });

  it("keeps two products with the same name apart by brand", () => {
    expect(fullName("Fasadna boja bela 15 l", "Gradex")).not.toBe(fullName("Fasadna boja bela 15 l", "Šumadija Kolor"));
  });
});
