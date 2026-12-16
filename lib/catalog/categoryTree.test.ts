import { describe, expect, it } from "vitest";
import { makeCategory } from "@/tests/factories";
import { buildCategoryTree } from "./categoryTree";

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
