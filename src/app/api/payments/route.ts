import { query, queryOne } from "@/db";
import {
  fail,
  getPatientTotals,
  isoDate,
  isoDateTime,
  logActivity,
  num,
  ok,
  optionalInt,
  str,
  withDb,
} from "@/lib/server";
import { fmtNumber } from "@/lib/utils";
import type { NextRequest } from "next/server";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  return withDb(async () => {
    const body = (await request.json()) as Record<string, unknown>;
    const patientId = num(body.patient_id);
    const amount = Math.round(num(body.amount));
    if (!patientId) return fail("Patient requis.", 422);
    if (amount <= 0) return fail("Montant invalide.", 422);

    const patient = await queryOne<{ full_name: string }>(
      `SELECT full_name FROM patients WHERE id = $1`,
      [patientId],
    );
    if (!patient) return fail("Patient introuvable.", 404);

    const type = str(body.type, "Paiement") || "Paiement";
    const note = str(body.note);
    const date = str(body.date).slice(0, 10) || null;

    const created = await queryOne<Record<string, unknown>>(
      `INSERT INTO payments (patient_id, session_id, amount, type, note, date)
       VALUES ($1, $2, $3, $4, $5, COALESCE($6::date, CURRENT_DATE))
       RETURNING id, patient_id, session_id, amount, type, note, date::text AS date, created_at`,
      [patientId, optionalInt(body.session_id), amount, type, note, date],
    );

    await logActivity(
      "payment",
      `Paiement encaissé : ${fmtNumber(amount)} DZD (${type}) — ${patient.full_name}`,
      patientId,
    );

    const payment = {
      id: num(created?.id),
      patient_id: num(created?.patient_id),
      session_id:
        created?.session_id === null || created?.session_id === undefined
          ? null
          : num(created.session_id),
      amount: num(created?.amount),
      type: str(created?.type, "Paiement"),
      note: str(created?.note),
      date: isoDate(created?.date),
      created_at: isoDateTime(created?.created_at),
    };

    const totals = await getPatientTotals(patientId);
    return ok({ payment, totals }, 201);
  });
}
