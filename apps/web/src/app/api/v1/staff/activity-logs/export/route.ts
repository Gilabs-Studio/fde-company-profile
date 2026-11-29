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
    const upstream = await fetch(`${apiUrl}/api/v1/staff/activity-logs/export${search}`, {
      method: "GET",
      headers: {
        Accept: "text/csv, application/json",
        ...(cookie ? { Cookie: cookie } : {}),
      },
      cache: "no-store",
      signal: controller.signal,
    });

    const headers = new Headers();
    headers.set(
      "Content-Type",
      upstream.headers.get("content-type") || "text/csv; charset=utf-8"
    );
    const disposition = upstream.headers.get("content-disposition");
    if (disposition) {
      headers.set("Content-Disposition", disposition);
    }
    headers.set("Cache-Control", "no-store");
    headers.set("X-Accel-Buffering", "no");

    return new Response(upstream.body, {
      status: upstream.status,
      headers,
    });
  } catch {
    return new Response("Gagal mengunduh berkas CSV log kontribusi.", {
      status: 502,
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Cache-Control": "no-store",
      },
    });
  } finally {
    request.signal.removeEventListener("abort", onAbort);
  }
}
