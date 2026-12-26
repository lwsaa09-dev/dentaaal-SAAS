import { query, queryOne } from "@/db";
import { isoDate, isoDateTime, listPatients, num, ok, str, withDb } from "@/lib/server";
import { normalizePeriod, periodStart, seriesFrom } from "@/lib/periods";
import type { Payment } from "@/lib/types";
import type { NextRequest } from "next/server";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  return withDb(async () => {
    const params = request.nextUrl.searchParams;
    const period = normalizePeriod(params.get("period"), "month");
    const lang = params.get("lang") === "ar" ? "ar" : "fr";
    const start = periodStart(period);

    const [paymentRows, ledgerRows, billedRow, patients] = await Promise.all([
      query<{ date: string; amount: number }>(
        `SELECT date::text AS date, amount::int AS amount FROM payments`,
      ),
      query<Record<string, unknown>>(
        `SELECT pay.id, pay.patient_id, pay.session_id, pay.amount, pay.type, pay.note,
                pay.date::text AS date, pay.created_at, pat.full_name AS patient_name
         FROM payments pay
         JOIN patients pat ON pat.id = pay.patient_id
         ORDER BY pay.date DESC, pay.id DESC
         LIMIT 200`,
      ),
      queryOne<{ total: number }>(`SELECT COALESCE(SUM(total_cost), 0)::int AS total FROM sessions`),
      listPatients(),
    ]);

    const billed = num(billedRow?.total);
    const collectedAll = paymentRows.reduce((sum, row) => sum + num(row.amount), 0);
    const paid30 = paymentRows
      .filter((row) => row.date >= start)
      .reduce((sum, row) => sum + num(row.amount), 0);

    const ledger: Payment[] = ledgerRows.map((row) => ({
      id: num(row.id),
      patient_id: num(row.patient_id),
      patient_name: str(row.patient_name),
      session_id:
        row.session_id === null || row.session_id === undefined ? null : num(row.session_id),
      amount: num(row.amount),
      type: str(row.type, "Paiement"),
      note: str(row.note),
      date: isoDate(row.date),
      created_at: isoDateTime(row.created_at),
    }));

    const debts = patients
      .filter((patient) => patient.balance > 0)
      .sort((a, b) => b.balance - a.balance);

    return ok({
      kpis: {
        collected: paid30,
        outstanding: billed - collectedAll,
        recovery: billed > 0 ? Math.round((collectedAll / billed) * 100) : 0,
        payments_count: paymentRows.filter((row) => row.date >= start).length,
        billed_period: billed,
      },
      series: seriesFrom(paymentRows, period, lang),
      ledger,
      debts,
    });
  });
}


