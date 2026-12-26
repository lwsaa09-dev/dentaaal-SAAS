import { ok, withDb } from "@/lib/server";
import { listMovements } from "@/lib/stock-server";
import type { NextRequest } from "next/server";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  return withDb(async () => {
    const limit = Number(request.nextUrl.searchParams.get("limit") ?? "40");
    const movements = await listMovements(Number.isFinite(limit) ? limit : 40);
    return ok({ movements });
  });
}
