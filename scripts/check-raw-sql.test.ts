import { describe, expect, it } from "vitest";
import { findRawSql } from "./check-raw-sql";

const lines = (content: string) => findRawSql(content).map((finding) => finding.line);

describe("findRawSql (NFR-036)", () => {
  it.each([
    ["template with interpolation", "db.execute(`SELECT * FROM t WHERE id = ${id}`);"],
    ["parentheses before the interpolation", "db.execute(`SELECT count(*) FROM orders WHERE year = ${y}`);"],
    ["function call in the SQL", "client.query(`SELECT * FROM p WHERE lower(name) = ${n}`);"],
    ["string concatenation", 'pool.query("SELECT * FROM t WHERE id = " + id);'],
    ["single-quoted concatenation", "sql.unsafe('DELETE FROM t WHERE id = ' + id);"],
    ["sql.raw", "db.execute(sql.raw(input));"],
  ])("flags %s", (_name, code) => {
    expect(lines(code)).toEqual([1]);
  });

  it("flags a call whose template starts on the next line, reporting the call's line", () => {
    const code = ["const a = 1;", "await db.execute(", "  `UPDATE t SET x = 1", "   WHERE id = ${id}`,", ");"].join("\n");
    expect(lines(code)).toEqual([2]);
  });

  it.each([
    ["Drizzle sql tagged template (ADR-003)", "await tx.execute(sql`INSERT INTO order_counters(year,last) VALUES(${y},1)`);"],
    ["template without interpolation", "db.execute(`SELECT 1`);"],
    ["plain string", 'db.query("SELECT 1");'],
    ["unrelated execute", "runner.execute(task);"],
  ])("does not flag %s", (_name, code) => {
    expect(lines(code)).toEqual([]);
  });

  it("reports correct line numbers with CRLF line endings", () => {
    expect(lines("const a = 1;\r\nconst b = 2;\r\ndb.execute(`x ${a}`);\r\n")).toEqual([3]);
  });
});
