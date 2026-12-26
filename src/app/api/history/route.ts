import { query } from "@/db";
import { isoDateTime, num, ok, str, withDb } from "@/lib/server";
import type { ActivityLog, ActivityType } from "@/lib/types";
import type { NextRequest } from "next/server";

export const dynamic = "force-dynamic";

const FILTERS: Record<string, string[] | null> = {
  all: null,
  patients: ["patient"],
  sessions: ["session", "tooth"],
  payments: ["payment"],
  stock: ["stock"],
  messages: ["message"],
};

export async function GET(request: NextRequest) {
  return withDb(async () => {
    const params = request.nextUrl.searchParams;
    const filter = params.get("type") ?? "all";
    const limitRaw = Number(params.get("limit") ?? "120");
    const limit = Number.isFinite(limitRaw) ? Math.max(1, Math.min(limitRaw, 400)) : 120;
    const allowed = filter in FILTERS ? FILTERS[filter] : null;

    const rows = allowed
      ? await query<Record<string, unknown>>(
          `SELECT id, type, description, patient_id, created_at
           FROM activity_log
           WHERE type = ANY($1::text[])
           ORDER BY created_at DESC, id DESC
           LIMIT $2`,
          [allowed, limit],
        )
      : await query<Record<string, unknown>>(
          `SELECT id, type, description, patient_id, created_at
           FROM activity_log
           ORDER BY created_at DESC, id DESC
           LIMIT $1`,
          [limit],
        );

    const items: ActivityLog[] = rows.map((row) => ({
      id: num(row.id),
      type: str(row.type, "patient") as ActivityType,
      description: str(row.description),
      patient_id:
        row.patient_id === null || row.patient_id === undefined ? null : num(row.patient_id),
      created_at: isoDateTime(row.created_at),
    }));

    return ok({ items });
  });
}
