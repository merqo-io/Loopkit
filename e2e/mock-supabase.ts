import { createServer, type IncomingMessage, type Server } from "node:http";

// Stands in for GoTrue and PostgREST on the CI dummy project URL, where the
// smoke job has no database.

const USER_ID = "6df824a1-9da2-4608-ad13-2400a9114ec0";
const USER_EMAIL = "e2e-vendor@merqo.test";
const OBJECT_ACCEPT = "application/vnd.pgrst.object+json";

export type MockFixtures = {
  /**
   * Rows PostgREST returns per table; a table not listed is empty. A function
   * is read on every request, so a spec can serve rows its RPCs have changed.
   */
  tables?: Record<string, unknown[] | (() => unknown[])>;
  /**
   * JSON an RPC returns; an RPC not listed returns null. A function receives
   * the RPC's JSON arguments and may keep state between calls.
   */
  rpc?: Record<string, unknown>;
};

type RpcHandler = (args: Record<string, unknown>) => unknown;

function base64url(value: unknown): string {
  return Buffer.from(JSON.stringify(value)).toString("base64url");
}

const user = {
  id: USER_ID,
  aud: "authenticated",
  role: "authenticated",
  email: USER_EMAIL,
  app_metadata: { provider: "email" },
  user_metadata: {},
  factors: [],
  created_at: "2026-01-01T00:00:00Z",
};

/** The Supabase auth cookie for a signed-in, MFA-cleared (`aal2`) session. */
export function signedInCookie(
  supabaseUrl: string,
  { aal = "aal2" }: { aal?: "aal1" | "aal2" } = {},
): {
  name: string;
  value: string;
} {
  const expiresAt = Math.floor(Date.now() / 1000) + 24 * 3600;
  const accessToken = [
    base64url({ alg: "HS256", typ: "JWT" }),
    base64url({
      sub: USER_ID,
      email: USER_EMAIL,
      role: "authenticated",
      aal,
      amr: [{ method: "totp", timestamp: expiresAt - 3600 }],
      session_id: "5f1f0f6e-0d6e-4d3e-9a8e-0c4f2f6d2b11",
      exp: expiresAt,
    }),
    "mock-signature",
  ].join(".");
  const session = {
    access_token: accessToken,
    token_type: "bearer",
    expires_in: 24 * 3600,
    expires_at: expiresAt,
    refresh_token: "mock-refresh-token",
    user,
  };
  return {
    name: `sb-${new URL(supabaseUrl).hostname.split(".")[0]}-auth-token`,
    value: `base64-${base64url(session)}`,
  };
}

type Send = (status: number, body: unknown, headers?: object) => void;

function readRows(
  method: string | undefined,
  accept: string | undefined,
  rows: unknown[],
  send: Send,
) {
  const range = {
    "content-range": `0-${Math.max(rows.length - 1, 0)}/${rows.length}`,
  };
  if (method === "HEAD") return send(200, undefined, range);
  if (!accept?.includes(OBJECT_ACCEPT)) return send(200, rows, range);
  return rows.length === 1
    ? send(200, rows[0], range)
    : send(406, { code: "PGRST116", message: "no single row" });
}

async function readJson(
  req: IncomingMessage,
): Promise<Record<string, unknown>> {
  const chunks: Buffer[] = [];
  for await (const chunk of req) chunks.push(chunk as Buffer);
  try {
    return JSON.parse(Buffer.concat(chunks).toString("utf8") || "{}");
  } catch {
    return {};
  }
}

// The app pages through tables until an empty page, by offset or by a keyset
// cursor (`id.gt.X`, or `updated_at`/`id` descending via an `or` filter), so
// honour all three or a non-empty table would be re-served forever.
function selectRows(all: unknown[], url: URL): unknown[] {
  const { searchParams } = url;
  const idAfter = searchParams.get("id")?.match(/^gt\.(.+)$/)?.[1];
  const before = searchParams
    .get("or")
    ?.match(
      /^\(updated_at\.lt\.([^,]+),and\(updated_at\.eq\.[^,]+,id\.lt\.([^)]+)\)\)$/,
    );
  const keyed = all.filter((row) => {
    const { id, updated_at } = row as { id?: unknown; updated_at?: unknown };
    if (idAfter !== undefined && String(id) <= idAfter) return false;
    if (!before) return true;
    const stamp = String(updated_at);
    return stamp < before[1] || (stamp === before[1] && String(id) < before[2]);
  });
  const offset = Number(searchParams.get("offset") ?? 0);
  const limit = searchParams.get("limit");
  return keyed.slice(
    offset,
    limit === null ? undefined : offset + Number(limit),
  );
}

async function handleRest(
  req: IncomingMessage,
  pathname: string,
  fixtures: MockFixtures,
  send: Send,
) {
  const rpc = /^\/rest\/v1\/rpc\/(.+)$/.exec(pathname);
  if (rpc) {
    const result = fixtures.rpc?.[rpc[1]];
    if (typeof result !== "function") return send(200, result ?? null);
    return send(200, (result as RpcHandler)(await readJson(req)) ?? null);
  }

  const table = /^\/rest\/v1\/([^/]+)$/.exec(pathname)?.[1];
  if (!table) return send(404, { message: "not mocked" });
  if (req.method !== "GET" && req.method !== "HEAD") {
    return send(204, undefined);
  }
  const source = fixtures.tables?.[table] ?? [];
  const all = typeof source === "function" ? source() : source;
  const rows = selectRows(all, new URL(req.url ?? "/", "https://mock.invalid"));
  return readRows(req.method, req.headers.accept, rows, send);
}

export function startSupabaseMock(fixtures: MockFixtures = {}): Server {
  return createServer((req, res) => {
    const { pathname } = new URL(req.url ?? "/", "https://mock.invalid");
    const send: Send = (status, body, headers = {}) => {
      res.writeHead(status, { "content-type": "application/json", ...headers });
      res.end(body === undefined ? "" : JSON.stringify(body));
    };

    if (pathname === "/auth/v1/user") {
      return req.headers.authorization
        ? send(200, user)
        : send(401, { code: 401, msg: "no session" });
    }
    if (pathname === "/auth/v1/admin/users") {
      return send(200, { users: [user], aud: "authenticated" });
    }
    return handleRest(req, pathname, fixtures, send);
  });
}
