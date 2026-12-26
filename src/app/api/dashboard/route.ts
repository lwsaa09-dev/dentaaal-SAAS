import { query, queryOne } from "@/db";
import { isoDateTime, num, ok, str, withDb } from "@/lib/server";
import { normalizePeriod, seriesFrom } from "@/lib/periods";
import type { ActivityLog, ActivityType } from "@/lib/types";
import type { NextRequest } from "next/server";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  return withDb(async () => {
    const params = request.nextUrl.searchParams;
    const periodRaw = params.get("period") ?? "month";
    const period = periodRaw === "day" || periodRaw === "week" || periodRaw === "month"
      ? normalizePeriod(periodRaw)
      : "month";
    const lang = params.get("lang") === "ar" ? "ar" : "fr";

    const [
      paymentRows,
      billedRow,
      thirtyRow,
      activeRow,
      recordsRow,
      remindersRow,
      lowStockRow,
      activityRows,
      balances,
    ] = await Promise.all([
      query<{ date: string; amount: number }>(
        `SELECT date::text AS date, amount::int AS amount FROM payments`,
      ),
      queryOne<{ total: number }>(`SELECT COALESCE(SUM(total_cost), 0)::int AS total FROM sessions`),
      queryOne<{ total: number }>(
        `SELECT COALESCE(SUM(amount), 0)::int AS total FROM payments
         WHERE date >= CURRENT_DATE - interval '30 days'`,
      ),
      queryOne<{ count: number }>(
        `SELECT COUNT(*)::int AS count FROM patients p
         WHERE EXISTS (SELECT 1 FROM sessions s WHERE s.patient_id = p.id)
            OR EXISTS (SELECT 1 FROM payments pay WHERE pay.patient_id = p.id)`,
      ),
      queryOne<{ count: number }>(`SELECT COUNT(*)::int AS count FROM patients`),
      queryOne<{ count: number }>(
        `SELECT COUNT(*)::int AS count FROM reminders WHERE status = 'pending'`,
      ),
      queryOne<{ count: number }>(
        `SELECT COUNT(*)::int AS count FROM stock_items WHERE quantity <= threshold`,
      ),
      query<Record<string, unknown>>(
        `SELECT id, type, description, patient_id, created_at
         FROM activity_log ORDER BY created_at DESC, id DESC LIMIT 8`,
      ),
      query<{ patient_id: number; balance: number }>(
        `SELECT p.id AS patient_id,
                (COALESCE((SELECT SUM(total_cost) FROM sessions WHERE patient_id = p.id), 0)
                 - COALESCE((SELECT SUM(amount) FROM payments WHERE patient_id = p.id), 0))::int AS balance
         FROM patients p`,
      ),
    ]);

    const billed = num(billedRow?.total);
    const collected = paymentRows.reduce((sum, row) => sum + num(row.amount), 0);
    const balanceById = new Map(balances.map((row) => [num(row.patient_id), num(row.balance)]));

    const recent = activityRows.map((row) => {
      const type = str(row.type, "patient") as ActivityType;
      const description = str(row.description);
      const patientId =
        row.patient_id === null || row.patient_id === undefined ? null : num(row.patient_id);
      let status = "done";
      if (type === "message" && /programm/i.test(description)) status = "pending";
      else if (patientId !== null && (balanceById.get(patientId) ?? 0) > 0) status = "partial";

      const log: ActivityLog & { status: string } = {
        id: num(row.id),
        type,
        description,
        patient_id: patientId,
        created_at: isoDateTime(row.created_at),
        status,
      };
      return log;
    });

    const baseSeries = seriesFrom(paymentRows, period, lang);

    return ok({
      kpis: {
        outstanding: billed - collected,
        billed,
        collected,
        recovery: billed > 0 ? Math.round((collected / billed) * 100) : 0,
        collected_30d: num(thirtyRow?.total),
        active_patients: num(activeRow?.count),
        records: num(recordsRow?.count),
        pending_reminders: num(remindersRow?.count),
        low_stock: num(lowStockRow?.count),
      },
      series: baseSeries.map((bucket) => ({
        label: bucket.label,
        collected: bucket.value,
        profit: bucket.value,
      })),
      recent,
    });
  });
}
