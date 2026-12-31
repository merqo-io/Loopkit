import type { NextRequest } from "next/server";

// Logs the pathname only: query strings, headers and bodies can carry tokens.
export function withLogging<A extends unknown[]>(
  handler: (req: NextRequest, ...args: A) => Response | Promise<Response>,
) {
  return async (req: NextRequest, ...args: A): Promise<Response> => {
    const start = Date.now();
    const entry = {
      requestId: req.headers.get("x-request-id") ?? crypto.randomUUID(),
      method: req.method,
      path: new URL(req.url).pathname,
    };
    let status = 500;
    try {
      const res = await handler(req, ...args);
      status = res.status;
      return res;
    } finally {
      console.warn({ ...entry, status, durationMs: Date.now() - start });
    }
  };
}
