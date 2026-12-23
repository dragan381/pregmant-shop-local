import { handleEndpoints, type Payload } from "payload";
import config from "../../payload.config";

/**
 * Calls Payload's REST API in-process, through the same `handleEndpoints` the route
 * `app/(payload)/api/[...slug]/route.ts` uses, so HTTP-level rules apply: CSRF and the session
 * cookie, status codes, error bodies and the login limit (Phase 7.3). No server is started.
 */

/** The configured site origin (`serverURL`), which `csrf` and `cors` allow. */
export async function siteOrigin(): Promise<string> {
  return (await config).serverURL;
}

export interface RestInit {
  headers?: Record<string, string>;
  /** Sent as JSON with `Content-Type: application/json`. */
  json?: unknown;
  body?: BodyInit;
}

export async function rest(method: string, path: string, init: RestInit = {}): Promise<Response> {
  const headers = new Headers(init.headers);
  let body = init.body;
  if (init.json !== undefined) {
    headers.set("content-type", "application/json");
    body = JSON.stringify(init.json);
  }
  const request = new Request(new URL(path, await siteOrigin()), { method, headers, body });
  return handleEndpoints({ config, request });
}

/** A Local API login (not limited, no cookie); the token goes into `Authorization: JWT …`. */
export async function tokenFor(payload: Payload, email: string, password: string): Promise<string> {
  const { token } = await payload.login({ collection: "users", data: { email, password } });
  if (!token) throw new Error(`no token for ${email}`);
  return token;
}

export const jwt = (token: string) => ({ authorization: `JWT ${token}` });
