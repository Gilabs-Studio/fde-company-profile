import type { NextRequest } from "next/server";

const SSE_HEADERS = {
  "Content-Type": "text/event-stream; charset=utf-8",
  "Cache-Control": "no-cache, no-transform",
  Connection: "keep-alive",
  "X-Accel-Buffering": "no",
} as const;

/**
 * Proxies a Server-Sent Events stream from the upstream Go API while keeping
 * client-disconnect abort propagation attached for the full stream lifetime.
 * Prevents upstream socket and goroutine leaks when browser tabs close.
 */
export async function proxySSEStream(
  request: NextRequest,
  upstreamPath: string
): Promise<Response> {
  const apiUrl =
    process.env.NEXT_PUBLIC_API_URL || process.env.API_URL || "http://127.0.0.1:8085";
  const cookie = request.headers.get("cookie");
  const controller = new AbortController();

  let cleanedUp = false;
  let reader: ReadableStreamDefaultReader<Uint8Array> | null = null;

  const cleanup = () => {
    if (cleanedUp) return;
    cleanedUp = true;
    request.signal.removeEventListener("abort", onAbort);
    if (reader) {
      const r = reader;
      reader = null;
      void r.cancel().catch(() => {});
    }
    if (!controller.signal.aborted) {
      controller.abort();
    }
  };

  const onAbort = () => {
    cleanup();
  };

  if (request.signal.aborted) {
    return new Response(null, { status: 499 });
  }
  request.signal.addEventListener("abort", onAbort, { once: true });

  try {
    const upstream = await fetch(`${apiUrl}${upstreamPath}`, {
      method: "GET",
      headers: {
        Accept: "text/event-stream",
        "Accept-Encoding": "identity",
        ...(cookie ? { Cookie: cookie } : {}),
      },
      cache: "no-store",
      signal: controller.signal,
    });

    if (!upstream.ok || !upstream.body) {
      cleanup();
      return new Response(upstream.body, {
        status: upstream.status,
        headers: SSE_HEADERS,
      });
    }

    reader = upstream.body.getReader();
    const stream = new ReadableStream<Uint8Array>({
      async pull(streamController) {
        if (!reader) {
          streamController.close();
          cleanup();
          return;
        }
        try {
          const { done, value } = await reader.read();
          if (done) {
            streamController.close();
            cleanup();
            return;
          }
          if (value) {
            streamController.enqueue(value);
          }
        } catch {
          try {
            streamController.close();
          } catch {
            // Stream already closed
          }
          cleanup();
        }
      },
      cancel() {
        cleanup();
      },
    });

    return new Response(stream, {
      status: upstream.status,
      headers: SSE_HEADERS,
    });
  } catch {
    cleanup();
    return new Response('event: error\ndata: {"status":"disconnected"}\n\n', {
      status: 502,
      headers: {
        "Content-Type": "text/event-stream; charset=utf-8",
        "Cache-Control": "no-cache, no-transform",
      },
    });
  }
}
