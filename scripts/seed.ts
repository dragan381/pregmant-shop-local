/**
 * Developer seed tool (plan ADR-005, F14). Run through the Payload CLI, which loads `.env.local`
 * and the TypeScript config:
 *
 *   npm run seed -- admin <email>      create the first Administrator (asks for the password) and
 *                                      set up their second factor
 *   npm run seed -- totp <email>       set up, or replace, an account's second factor (NFR-055); also
 *                                      the recovery for a lost phone. Logs the account out everywhere
 *   npm run seed -- totp-off <email>   switch an Editor's second factor off (never an Administrator's)
 *
 * Phase 8 adds the `placeholder`, `catalog` and `reset` modes. Run it against the target database
 * right after the first `npm run migrate` of every environment (plan Phase 7, F14). `payload run`
 * passes only positional arguments to scripts, so every argument is positional (plan §10, 7.1).
 *
 * Run it from PowerShell or Windows Terminal: Git Bash (mintty) is not a TTY to Node, so the
 * password would be shown while typed.
 */
import { createInterface } from "node:readline";
import { Writable } from "node:stream";
import { getPayload } from "payload";
import type { Payload } from "payload";
import { disableTotp, enrollTotp } from "../cms/auth/secondFactor";
import { MIN_PASSWORD_LENGTH } from "../cms/collections/Users";
import config from "../payload.config";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Reads lines from stdin; in a terminal the typed characters are not echoed. */
function createPrompt(): { ask: (question: string) => Promise<string>; close: () => void } {
  const interactive = process.stdin.isTTY === true;
  let muted = false;
  const output = new Writable({
    write(chunk: Buffer, _encoding, callback) {
      if (!muted) process.stdout.write(chunk);
      callback();
    },
  });
  const rl = createInterface({ input: process.stdin, output, terminal: interactive });
  const lines = rl[Symbol.asyncIterator]();
  return {
    ask: async (question) => {
      process.stdout.write(question);
      muted = true;
      const { value, done } = await lines.next();
      muted = false;
      process.stdout.write("\n");
      if (done) throw new Error("No input: run the command in a terminal.");
      return String(value);
    },
    close: () => rl.close(),
  };
}

async function seedAdmin(email: string | undefined): Promise<void> {
  if (!email || !EMAIL.test(email)) {
    throw new Error("Usage: npm run seed -- admin <email>");
  }
  const payload = await getPayload({ config });
  try {
    const existing = await payload.count({ collection: "users", where: { email: { equals: email.toLowerCase() } } });
    if (existing.totalDocs > 0) throw new Error(`A user with the email ${email} already exists.`);

    const prompt = createPrompt();
    let password: string;
    try {
      password = await prompt.ask(`Password for ${email} (at least ${MIN_PASSWORD_LENGTH} characters): `);
      const repeated = await prompt.ask("Repeat the password: ");
      if (password !== repeated) throw new Error("The passwords do not match.");
      if (password.length < MIN_PASSWORD_LENGTH) {
        throw new Error(`The password must have at least ${MIN_PASSWORD_LENGTH} characters.`);
      }
    } finally {
      prompt.close();
    }

    const user = await payload.create({
      collection: "users",
      data: { email, password, role: "admin" },
      overrideAccess: true,
    });
    console.log(`Administrator ${email} created. /admin/create-first-user is now closed.`);
    await printEnrolment(payload, user.id, email);
  } finally {
    await payload.destroy();
  }
}

async function findUserId(payload: Payload, email: string | undefined, usage: string): Promise<number> {
  if (!email || !EMAIL.test(email)) throw new Error(`Usage: ${usage}`);
  const { docs } = await payload.find({
    collection: "users",
    where: { email: { equals: email.toLowerCase() } },
    limit: 1,
    overrideAccess: true,
  });
  const user = docs[0];
  if (!user) throw new Error(`No user with the email ${email}.`);
  return user.id;
}

/** Prints the new secret once; it is stored only encrypted and cannot be shown again. */
async function printEnrolment(payload: Payload, userId: number, email: string): Promise<void> {
  const { secret, uri } = await enrollTotp(payload, userId);
  console.log(
    [
      "",
      `Second factor set up for ${email}. Add it to an authenticator app now; it is shown only once.`,
      `  Link (paste into the app, or turn it into a QR code offline): ${uri}`,
      `  Key (for "enter a setup key"): ${secret.replace(/(.{4})/g, "$1 ").trim()}`,
      "Every login of this account now also asks for the 6-digit code. Older sessions were logged out.",
      "Do not paste the link or the key into chats, tickets or online QR generators.",
    ].join("\n"),
  );
}

async function seedTotp(email: string | undefined): Promise<void> {
  const payload = await getPayload({ config });
  try {
    const userId = await findUserId(payload, email, "npm run seed -- totp <email>");
    await printEnrolment(payload, userId, email!);
  } finally {
    await payload.destroy();
  }
}

async function seedTotpOff(email: string | undefined): Promise<void> {
  const payload = await getPayload({ config });
  try {
    const userId = await findUserId(payload, email, "npm run seed -- totp-off <email>");
    await disableTotp(payload, userId);
    console.log(`Second factor switched off for ${email}. The account was logged out everywhere.`);
  } finally {
    await payload.destroy();
  }
}

const [mode, ...args] = process.argv.slice(2);

try {
  switch (mode) {
    case "admin":
      await seedAdmin(args[0]);
      break;
    case "totp":
      await seedTotp(args[0]);
      break;
    case "totp-off":
      await seedTotpOff(args[0]);
      break;
    default:
      throw new Error("Usage: npm run seed -- admin|totp|totp-off <email>   (more modes arrive in Phase 8)");
  }
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
  // `payload run` exits with code 0 after the script; exit here so a failure is visible to callers.
  process.exit(1);
}
