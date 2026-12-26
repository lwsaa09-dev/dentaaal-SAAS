import { query, queryOne } from "@/db";
import { fail, logActivity, num, ok, str, withDb } from "@/lib/server";
import type { NextRequest } from "next/server";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

export async function PATCH(request: NextRequest, ctx: Ctx) {
  return withDb(async () => {
    const { id } = await ctx.params;
    const reminderId = Number(id);
    if (!Number.isFinite(reminderId)) return fail("Identifiant invalide.", 400);

    const body = (await request.json()) as Record<string, unknown>;
    const status = str(body.status, "sent") === "pending" ? "pending" : "sent";

    const reminder = await queryOne<Record<string, unknown>>(
      `SELECT r.id, r.patient_id, r.template, r.status, p.full_name
       FROM reminders r JOIN patients p ON p.id = r.patient_id
       WHERE r.id = $1`,
      [reminderId],
    );
    if (!reminder) return fail("Rappel introuvable.", 404);

    await query(`UPDATE reminders SET status = $1 WHERE id = $2`, [status, reminderId]);

    await logActivity(
      "message",
      status === "sent"
        ? `Rappel ${str(reminder.template)} envoyé à ${str(reminder.full_name)}`
        : `Rappel ${str(reminder.template)} remis en attente pour ${str(reminder.full_name)}`,
      num(reminder.patient_id),
    );

    return ok({ reminder: { id: reminderId, status } });
  });
}
