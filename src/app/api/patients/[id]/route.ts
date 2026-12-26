import { query, queryOne } from "@/db";
import {
  fail,
  getPatientSummary,
  getPatientTotals,
  isoDate,
  isoDateTime,
  logActivity,
  num,
  ok,
  optionalInt,
  optionalStr,
  str,
  withDb,
} from "@/lib/server";
import { loadTeeth } from "@/lib/teeth";
import type { Payment, Session } from "@/lib/types";
import type { NextRequest } from "next/server";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(_request: NextRequest, ctx: Ctx) {
  return withDb(async () => {
    const { id } = await ctx.params;
    const patientId = Number(id);
    if (!Number.isFinite(patientId)) return fail("Identifiant invalide.", 400);

    const patient = await getPatientSummary(patientId);
    if (!patient) return fail("Patient introuvable.", 404);

    const sessionRows = await query<Record<string, unknown>>(
      `SELECT id, patient_id, date::text AS date, time, procedures, notes, total_cost, created_at
       FROM sessions WHERE patient_id = $1 ORDER BY date DESC, id DESC`,
      [patientId],
    );
    const paymentRows = await query<Record<string, unknown>>(
      `SELECT id, patient_id, session_id, amount, type, note, date::text AS date, created_at
       FROM payments WHERE patient_id = $1 ORDER BY date DESC, id DESC`,
      [patientId],
    );

    const sessions: Session[] = sessionRows.map((row) => ({
      id: num(row.id),
      patient_id: num(row.patient_id),
      date: isoDate(row.date),
      time: str(row.time),
      procedures: Array.isArray(row.procedures) ? (row.procedures as string[]).map(String) : [],
      notes: str(row.notes),
      total_cost: num(row.total_cost),
      created_at: isoDateTime(row.created_at),
    }));

    const payments: Payment[] = paymentRows.map((row) => ({
      id: num(row.id),
      patient_id: num(row.patient_id),
      session_id: row.session_id === null || row.session_id === undefined ? null : num(row.session_id),
      amount: num(row.amount),
      type: str(row.type, "Paiement"),
      note: str(row.note),
      date: isoDate(row.date),
      created_at: isoDateTime(row.created_at),
    }));

    const [totals, teeth] = await Promise.all([
      getPatientTotals(patientId),
      loadTeeth(patientId),
    ]);

    return ok({ patient, sessions, payments, totals, teeth });
  });
}

export async function PATCH(request: NextRequest, ctx: Ctx) {
  return withDb(async () => {
    const { id } = await ctx.params;
    const patientId = Number(id);
    if (!Number.isFinite(patientId)) return fail("Identifiant invalide.", 400);

    const existing = await queryOne<Record<string, unknown>>(
      `SELECT id, full_name, photo FROM patients WHERE id = $1`,
      [patientId],
    );
    if (!existing) return fail("Patient introuvable.", 404);

    const body = (await request.json()) as Record<string, unknown>;
    const sets: string[] = [];
    const params: unknown[] = [];

    const add = (column: string, value: unknown) => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if ("full_name" in body) {
      const value = str(body.full_name).trim();
      if (value.length < 2) return fail("Le nom du patient est obligatoire.", 422);
      add("full_name", value);
    }
    if ("phone" in body) {
      const value = str(body.phone).trim();
      if (value.length < 6) return fail("Numéro de téléphone invalide.", 422);
      add("phone", value);
    }
    if ("age" in body) add("age", optionalInt(body.age));
    if ("blood_group" in body) add("blood_group", optionalStr(body.blood_group));
    if ("medical_notes" in body) add("medical_notes", optionalStr(body.medical_notes));
    if ("photo" in body) add("photo", optionalStr(body.photo));

    if (sets.length === 0) return fail("Aucune modification fournie.", 400);

    params.push(patientId);
    await query(`UPDATE patients SET ${sets.join(", ")} WHERE id = $${params.length}`, params);

    const patient = await getPatientSummary(patientId);
    const label = patient?.full_name ?? str(existing.full_name);
    if ("photo" in body) {
      await logActivity(
        "patient",
        optionalStr(body.photo) ? `Photo du patient mise à jour : ${label}` : `Photo supprimée : ${label}`,
        patientId,
      );
    } else {
      await logActivity("patient", `Dossier patient modifié : ${label}`, patientId);
    }

    return ok({ patient });
  });
}
