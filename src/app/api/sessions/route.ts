import { query, queryOne } from "@/db";
import {
  fail,
  getPatientTotals,
  isoDate,
  isoDateTime,
  logActivity,
  num,
  ok,
  str,
  withDb,
} from "@/lib/server";
import { fmtNumber } from "@/lib/utils";
import type { NextRequest } from "next/server";

export const dynamic = "force-dynamic";

type Consumed = { name: string; unit: string; quantity: number };

export async function POST(request: NextRequest) {
  return withDb(async () => {
    const body = (await request.json()) as Record<string, unknown>;
    const patientId = num(body.patient_id);
    if (!patientId) return fail("Patient requis.", 422);

    const patient = await queryOne<{ id: number; full_name: string }>(
      `SELECT id, full_name FROM patients WHERE id = $1`,
      [patientId],
    );
    if (!patient) return fail("Patient introuvable.", 404);

    const procedures = Array.isArray(body.procedures)
      ? (body.procedures as unknown[]).map((item) => String(item).trim()).filter(Boolean)
      : [];
    if (procedures.length === 0) return fail("Au moins une procédure est requise.", 422);

    const date = str(body.date).slice(0, 10) || null;
    const time = str(body.time).slice(0, 5);
    const notes = str(body.notes);
    const totalCost = Math.max(0, Math.round(num(body.total_cost)));

    const created = await queryOne<Record<string, unknown>>(
      `INSERT INTO sessions (patient_id, date, time, procedures, notes, total_cost)
       VALUES ($1, COALESCE($2::date, CURRENT_DATE), $3, $4::jsonb, $5, $6)
       RETURNING id, patient_id, date::text AS date, time, procedures, notes, total_cost, created_at`,
      [patientId, date, time, JSON.stringify(procedures), notes, totalCost],
    );

    /* ------------------- auto-deduction of consumables ------------------- */
    const rules = await query<Record<string, unknown>>(
      `SELECT tc.procedure, tc.stock_item_id, tc.quantity, si.name, si.unit
       FROM treatment_consumption tc
       JOIN stock_items si ON si.id = tc.stock_item_id
       WHERE tc.procedure = ANY($1::text[])`,
      [procedures],
    );

    const occurrences = new Map<string, number>();
    for (const procedure of procedures) {
      occurrences.set(procedure, (occurrences.get(procedure) ?? 0) + 1);
    }

    const perItem = new Map<number, Consumed>();
    for (const rule of rules) {
      const procedure = str(rule.procedure);
      const times = occurrences.get(procedure) ?? 1;
      const itemId = num(rule.stock_item_id);
      const quantity = num(rule.quantity) * times;
      const current = perItem.get(itemId);
      if (current) {
        current.quantity += quantity;
      } else {
        perItem.set(itemId, { name: str(rule.name), unit: str(rule.unit), quantity });
      }
    }

    const deducted: Consumed[] = [];
    for (const [stockItemId, consumed] of perItem) {
      if (consumed.quantity <= 0) continue;
      await query(
        `UPDATE stock_items SET quantity = GREATEST(quantity - $1, 0) WHERE id = $2`,
        [consumed.quantity, stockItemId],
      );
      await query(
        `INSERT INTO stock_movements (stock_item_id, delta, type, reason, patient_id)
         VALUES ($1, $2, 'auto', $3, $4)`,
        [stockItemId, -consumed.quantity, `Soin — ${procedures.join(", ")}`, patientId],
      );
      deducted.push(consumed);
    }

    const session = {
      id: num(created?.id),
      patient_id: num(created?.patient_id),
      date: isoDate(created?.date),
      time: str(created?.time),
      procedures,
      notes,
      total_cost: num(created?.total_cost),
      created_at: isoDateTime(created?.created_at),
    };

    await logActivity(
      "session",
      `Séance enregistrée : ${procedures.join(", ")} — ${patient.full_name} (${fmtNumber(totalCost)} DZD)`,
      patientId,
    );

    if (deducted.length > 0) {
      const summary = deducted
        .map((item) => `${item.quantity} × ${item.name}`)
        .join(", ");
      await logActivity(
        "stock",
        `Déduction automatique : ${summary} — séance de ${patient.full_name}`,
        patientId,
      );
    }

    const totals = await getPatientTotals(patientId);
    return ok({ session, deducted, totals }, 201);
  });
}
