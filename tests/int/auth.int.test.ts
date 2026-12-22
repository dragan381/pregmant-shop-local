import { AuthenticationError, LockedAuth, type Payload } from "payload";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createStaff, getTestPayload, resetDatabase, TEST_PASSWORD, type SessionUser } from "./helpers";

/**
 * NFR-010: 5 failed logins lock the account for 10 minutes. (The 12-character password rule is in
 * `access.int.test.ts`.)
 */

let payload: Payload;
let editor: SessionUser;

const login = (password: string) =>
  payload.login({ collection: "users", data: { email: editor.email, password } });

afterAll(async () => {
  await payload.destroy();
});

beforeAll(async () => {
  payload = await getTestPayload();
  await resetDatabase(payload);
  ({ editor } = await createStaff(payload));
});

describe("login lockout (NFR-010)", () => {
  it("locks the account for 10 minutes after 5 wrong passwords, even for the right one", async () => {
    for (let attempt = 1; attempt <= 5; attempt++) {
      await expect(login("pogresna-lozinka-123")).rejects.toBeInstanceOf(AuthenticationError);
    }

    await expect(login(TEST_PASSWORD)).rejects.toBeInstanceOf(LockedAuth);

    const locked = await payload.findByID({ collection: "users", id: editor.id, showHiddenFields: true });
    const lockUntil = new Date(String(locked.lockUntil)).getTime();
    const minutesLeft = (lockUntil - Date.now()) / 60_000;
    expect(minutesLeft).toBeGreaterThan(9);
    expect(minutesLeft).toBeLessThanOrEqual(10);
  });

  it("lets the account in again once the Administrator unlocks it", async () => {
    await payload.unlock({ collection: "users", data: { email: editor.email } as { email: string; password: string }, overrideAccess: true });
    const session = await login(TEST_PASSWORD);
    expect(session.user?.id).toBe(editor.id);
  });
});
