import { query, queryOne } from "@/db";
import { fail, logActivity, num, ok, patientName, str, withDb } from "@/lib/server";
import { loadTeeth, normalizeStatus } from "@/lib/teeth";
import type { NextRequest } from "next/server";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(_request: NextRequest, ctx: Ctx) {
  return withDb(async () => {
    const { id } = await ctx.params;
    const patientId = Number(id);
    if (!Number.isFinite(patientId)) return fail("Identifiant invalide.", 400);
    const teeth = await loadTeeth(patientId);
    return ok(teeth);
  });
}

/** Save the fiche: current status + notes for one tooth. */
export async function PUT(request: NextRequest, ctx: Ctx) {
  return withDb(async () => {
    const { id } = await ctx.params;
    const patientId = Number(id);
    if (!Number.isFinite(patientId)) return fail("Identifiant invalide.", 400);

    const body = (await request.json()) as Record<string, unknown>;
    const toothNumber = num(body.tooth_number);
    if (!toothNumber) return fail("Numéro de dent invalide.", 422);

    const patient = await queryOne<{ id: number }>(`SELECT id FROM patients WHERE id = $1`, [patientId]);
    if (!patient) return fail("Patient introuvable.", 404);

    const status = normalizeStatus(body.status);
    const notes = str(body.notes);

    await query(
      `INSERT INTO tooth_records (patient_id, tooth_number, status, notes)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (patient_id, tooth_number)
       DO UPDATE SET status = EXCLUDED.status, notes = EXCLUDED.notes, updated_at = now()`,
      [patientId, toothNumber, status, notes],
    );

    const name = await patientName(patientId);
    await logActivity("tooth", `Dent ${toothNumber} — fiche mise à jour (${name})`, patientId);

    return ok(await loadTeeth(patientId));
  });
}

/** Add a treatment on a tooth: history row + status/notes update. */
export async function POST(request: NextRequest, ctx: Ctx) {
  return withDb(async () => {
    const { id } = await ctx.params;
    const patientId = Number(id);
    if (!Number.isFinite(patientId)) return fail("Identifiant invalide.", 400);

    const body = (await request.json()) as Record<string, unknown>;
    const toothNumber = num(body.tooth_number);
    const procedure = str(body.procedure).trim();
    if (!toothNumber) return fail("Numéro de dent invalide.", 422);
    if (procedure.length < 2) return fail("La procédure est obligatoire.", 422);

    const patient = await queryOne<{ id: number }>(`SELECT id FROM patients WHERE id = $1`, [patientId]);
    if (!patient) return fail("Patient introuvable.", 404);

    const statusAfter = normalizeStatus(body.status_after);
    const notes = str(body.notes);
    const performedAt = str(body.performed_at).slice(0, 10) || null;

    await query(
      `INSERT INTO tooth_treatments (patient_id, tooth_number, procedure, status_after, notes, performed_at)
       VALUES ($1, $2, $3, $4, $5, COALESCE($6::date, CURRENT_DATE))`,
      [patientId, toothNumber, procedure, statusAfter, notes, performedAt],
    );

    await query(
      `INSERT INTO tooth_records (patient_id, tooth_number, status, notes)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (patient_id, tooth_number)
       DO UPDATE SET status = EXCLUDED.status,
                     notes = CASE WHEN tooth_records.notes = '' THEN EXCLUDED.notes ELSE tooth_records.notes END,
                     updated_at = now()`,
      [patientId, toothNumber, statusAfter, notes],
    );

    const name = await patientName(patientId);
    await logActivity(
      "tooth",
      `Dent ${toothNumber} — ${procedure} enregistré (${name})`,
      patientId,
    );

    return ok(await loadTeeth(patientId), 201);
  });
}
