/**
 * Developer seed tool (plan ADR-005, F14). Run through the Payload CLI, which loads `.env.local`
 * and the TypeScript config:
 *
 *   npm run seed -- admin <email>      create the first Administrator (asks for the password)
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

    await payload.create({
      collection: "users",
      data: { email, password, role: "admin" },
      overrideAccess: true,
    });
    console.log(`Administrator ${email} created. /admin/create-first-user is now closed.`);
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
    default:
      throw new Error("Usage: npm run seed -- admin <email>   (more modes arrive in Phase 8)");
  }
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
  // `payload run` exits with code 0 after the script; exit here so a failure is visible to callers.
  process.exit(1);
}
