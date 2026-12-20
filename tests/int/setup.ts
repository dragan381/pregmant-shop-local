import { loadIntEnv } from "./env";

// Each test file runs in its own worker: point it at the integration database too.
loadIntEnv();
