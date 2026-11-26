import type { NextRequest } from "next/server";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  const apiUrl =
    process.env.NEXT_PUBLIC_API_URL || process.env.API_URL || "http://127.0.0.1:8085";
  const cookie = request.headers.get("cookie");
  const search = request.nextUrl.search || "";
  const controller = new AbortController();

  const onAbort = () => controller.abort();
  request.signal.addEventListener("abort", onAbort);

  try {
    const upstream = await fetch(`${apiUrl}/api/v1/staff/workspace/stream${search}`, {
      method: "GET",
      headers: {
        Accept: "text/event-stream",
        "Accept-Encoding": "identity",
        ...(cookie ? { Cookie: cookie } : {}),
      },
      cache: "no-store",
      signal: controller.signal,
    });

    return new Response(upstream.body, {
      status: upstream.status,
      headers: {
        "Content-Type": "text/event-stream; charset=utf-8",
        "Cache-Control": "no-cache, no-transform",
        Connection: "keep-alive",
        "X-Accel-Buffering": "no",
      },
    });
  } catch {
    return new Response("event: error\ndata: {\"status\":\"disconnected\"}\n\n", {
      status: 502,
      headers: {
        "Content-Type": "text/event-stream; charset=utf-8",
        "Cache-Control": "no-cache, no-transform",
      },
    });
  } finally {
    request.signal.removeEventListener("abort", onAbort);
  }
}
