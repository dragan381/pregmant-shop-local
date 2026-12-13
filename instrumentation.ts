export async function register() {
  // Validate the environment when the Node.js server starts, but not while `next build` runs,
  // so the build needs no secrets (plan §2.4, M8).
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  if (process.env.NEXT_PHASE === "phase-production-build") return;

  const { assertServerEnvOrExit } = await import("./lib/env");
  assertServerEnvOrExit();
}
