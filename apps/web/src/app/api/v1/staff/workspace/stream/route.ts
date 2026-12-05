import type { NextRequest } from "next/server";
import { proxySSEStream } from "@/shared/lib/sseProxy";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  const search = request.nextUrl.search || "";
  return proxySSEStream(request, `/api/v1/staff/workspace/stream${search}`);
}
