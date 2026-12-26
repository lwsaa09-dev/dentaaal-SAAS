import { query, queryOne } from "@/db";
import { num, ok, str, withDb } from "@/lib/server";
import { buildBuckets, seriesFrom } from "@/lib/periods";
import type { NextRequest } from "next/server";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  return withDb(async () => {
    const lang = request.nextUrl.searchParams.get("lang") === "ar" ? "ar" : "fr";

    const [
      patientsRow,
      newPatientsRow,
      sessionsMonthRow,
      paymentRows,
      procedureRows,
      categoryRows,
      sessionMonthRows,
      materialRows,
      stockRow,
      consumedRow,
    ] = await Promise.all([
      queryOne<{ count: number }>(`SELECT COUNT(*)::int AS count FROM patients`),
      queryOne<{ count: number }>(
        `SELECT COUNT(*)::int AS count FROM patients WHERE created_at >= date_trunc('month', now())`,
      ),
      queryOne<{ count: number }>(
        `SELECT COUNT(*)::int AS count FROM sessions WHERE date >= date_trunc('month', CURRENT_DATE)`,
      ),
      query<{ date: string; amount: number }>(
        `SELECT date::text AS date, amount::int AS amount FROM payments`,
      ),
      query<Record<string, unknown>>(
        `SELECT p.name AS label, COUNT(*)::int AS count
         FROM sessions s
         CROSS JOIN LATERAL jsonb_array_elements_text(s.procedures) AS p(name)
         GROUP BY p.name
         ORDER BY count DESC, label ASC`,
      ),
      query<Record<string, unknown>>(
        `SELECT si.category AS label, COALESCE(SUM(ABS(m.delta)), 0)::int AS value
         FROM stock_movements m
         JOIN stock_items si ON si.id = m.stock_item_id
         WHERE m.delta < 0
         GROUP BY si.category
         ORDER BY value DESC`,
      ),
      query<Record<string, unknown>>(
        `SELECT to_char(date_trunc('month', date), 'YYYY-MM') AS bucket, COUNT(*)::int AS value
         FROM sessions
         WHERE date >= date_trunc('month', CURRENT_DATE) - interval '5 months'
         GROUP BY bucket`,
      ),
      query<Record<string, unknown>>(
        `SELECT si.name AS label, COALESCE(SUM(ABS(m.delta)), 0)::int AS value
         FROM stock_movements m
         JOIN stock_items si ON si.id = m.stock_item_id
         WHERE m.delta < 0
         GROUP BY si.name
         ORDER BY value DESC
         LIMIT 8`,
      ),
      queryOne<{ total: number }>(
        `SELECT COALESCE(SUM(quantity), 0)::int AS total FROM stock_items`,
      ),
      queryOne<{ total: number }>(
        `SELECT COALESCE(SUM(ABS(delta)), 0)::int AS total FROM stock_movements
         WHERE delta < 0 AND created_at > now() - interval '30 days'`,
      ),
    ]);

    const patientCount = num(patientsRow?.count);
    const collectedAll = paymentRows.reduce((sum, row) => sum + num(row.amount), 0);
    const onHand = num(stockRow?.total);
    const consumed30 = num(consumedRow?.total);

    const monthBuckets = buildBuckets("month", lang).slice(-6);
    const monthTotals = new Array<number>(monthBuckets.length).fill(0);
    const monthIndex = new Map(monthBuckets.map((bucket, index) => [bucket.key, index]));
    for (const row of paymentRows) {
      const key = row.date.slice(0, 7);
      const position = monthIndex.get(key);
      if (position !== undefined) monthTotals[position] += num(row.amount);
    }

    const sessionsByMonth = monthBuckets.map((bucket, index) => {
      const found = sessionMonthRows.find((row) => str(row.bucket) === bucket.key);
      return { label: bucket.label, value: found ? num(found.value) : 0 };
    });

    const procedures = procedureRows.map((row) => ({
      label: str(row.label),
      count: num(row.count),
    }));

    return ok({
      kpis: {
        patients: patientCount,
        new_patients_month: num(newPatientsRow?.count),
        sessions_month: num(sessionsMonthRow?.count),
        avg_revenue: patientCount > 0 ? Math.round(collectedAll / patientCount) : 0,
        stock_usage: onHand + consumed30 > 0 ? Math.round((consumed30 / (onHand + consumed30)) * 100) : 0,
      },
      revenue_trend: seriesFrom(paymentRows, "month", lang).slice(-6),
      procedures: procedures.slice(0, 8),
      stock_by_category: categoryRows.map((row) => ({
        label: str(row.label),
        value: num(row.value),
      })),
      sessions_by_month: sessionsByMonth,
      top_procedures: procedures.slice(0, 6),
      top_materials: materialRows.map((row) => ({ label: str(row.label), value: num(row.value) })),
    });
  });
}
