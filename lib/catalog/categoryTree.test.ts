import { describe, expect, it } from "vitest";
import { makeCategory } from "@/tests/factories";
import { buildCategoryTree, categoryTrail } from "./categoryTree";

describe("buildCategoryTree (FR-061)", () => {
  it("puts subcategories under their parent and keeps the input order", () => {
    const tree = buildCategoryTree([
      makeCategory({ id: "1", name: "Cement" }),
      makeCategory({ id: "2", name: "Alat" }),
      makeCategory({ id: "3", name: "Ručni alat", parentId: "2" }),
      makeCategory({ id: "4", name: "Malteri", parentId: "1" }),
      makeCategory({ id: "5", name: "Pribor", parentId: "2" }),
    ]);
    expect(tree.map((node) => [node.category.name, node.children.map((child) => child.name)])).toEqual([
      ["Cement", ["Malteri"]],
      ["Alat", ["Ručni alat", "Pribor"]],
    ]);
  });

  it("leaves out a subcategory whose parent is missing", () => {
    const tree = buildCategoryTree([makeCategory({ id: "1" }), makeCategory({ id: "9", parentId: "404" })]);
    expect(tree).toHaveLength(1);
    expect(tree[0].children).toEqual([]);
  });
});

describe("categoryTrail", () => {
  const categories = [
    makeCategory({ id: "1", name: "Alat i pribor" }),
    makeCategory({ id: "2", name: "Ručni alat", parentId: "1" }),
    makeCategory({ id: "3", name: "Siroče", parentId: "99" }),
  ];

  it("lists the parent before the subcategory", () => {
    expect(categoryTrail("2", categories).map((c) => c.name)).toEqual(["Alat i pribor", "Ručni alat"]);
  });

  it("lists a top-level category alone, skips a missing parent, and is empty for an unknown id", () => {
    expect(categoryTrail("1", categories).map((c) => c.name)).toEqual(["Alat i pribor"]);
    expect(categoryTrail("3", categories).map((c) => c.name)).toEqual(["Siroče"]);
    expect(categoryTrail("42", categories)).toEqual([]);
  });
});
