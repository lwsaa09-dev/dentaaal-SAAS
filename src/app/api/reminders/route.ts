import { query, queryOne } from "@/db";
import { fail, isoDateTime, listPatients, logActivity, num, ok, str, withDb } from "@/lib/server";
import type { Reminder, ReminderTemplate } from "@/lib/types";
import type { NextRequest } from "next/server";

export const dynamic = "force-dynamic";

const TEMPLATES: ReminderTemplate[] = ["appointment", "balance", "aftercare"];

export async function GET() {
  return withDb(async () => {
    const [rows, patients] = await Promise.all([
      query<Record<string, unknown>>(
        `SELECT r.id, r.patient_id, r.template, r.language, r.status, r.scheduled_at,
                r.created_at, p.full_name, p.phone
         FROM reminders r
         JOIN patients p ON p.id = r.patient_id
         ORDER BY (r.status = 'pending') DESC, r.created_at DESC
         LIMIT 100`,
      ),
      listPatients(),
    ]);

    const reminders: Reminder[] = rows.map((row) => {
      const template = str(row.template, "appointment");
      return {
        id: num(row.id),
        patient_id: num(row.patient_id),
        patient_name: str(row.full_name),
        phone: str(row.phone),
        template: (TEMPLATES as string[]).includes(template)
          ? (template as ReminderTemplate)
          : "appointment",
        language: str(row.language) === "ar" ? "ar" : "fr",
        status: str(row.status) === "sent" ? "sent" : "pending",
        scheduled_at:
          row.scheduled_at === null || row.scheduled_at === undefined
            ? null
            : isoDateTime(row.scheduled_at),
        created_at: isoDateTime(row.created_at),
      };
    });

    return ok({
      reminders,
      patients: patients.map((patient) => ({
        id: patient.id,
        full_name: patient.full_name,
        phone: patient.phone,
        age: patient.age,
        blood_group: patient.blood_group,
        medical_notes: patient.medical_notes,
        photo: patient.photo,
        created_at: patient.created_at,
        balance: patient.balance,
      })),
      pending: reminders.filter((reminder) => reminder.status === "pending").length,
    });
  });
}

export async function POST(request: NextRequest) {
  return withDb(async () => {
    const body = (await request.json()) as Record<string, unknown>;
    const patientId = num(body.patient_id);
    const templateRaw = str(body.template, "appointment");
    const template = (TEMPLATES as string[]).includes(templateRaw)
      ? (templateRaw as ReminderTemplate)
      : "appointment";
    const language = str(body.language) === "ar" ? "ar" : "fr";

    if (!patientId) return fail("Patient requis.", 422);

    const patient = await queryOne<{ full_name: string }>(
      `SELECT full_name FROM patients WHERE id = $1`,
      [patientId],
    );
    if (!patient) return fail("Patient introuvable.", 404);

    const scheduledAt = str(body.scheduled_at).trim() || null;
    const directSend = str(body.status) === "sent";

    const created = await queryOne<Record<string, unknown>>(
      `INSERT INTO reminders (patient_id, template, language, status, scheduled_at)
       VALUES ($1, $2, $3, $4, COALESCE($5::timestamptz, now()))
       RETURNING id, patient_id, template, language, status, scheduled_at, created_at`,
      [patientId, template, language, directSend ? "sent" : "pending", scheduledAt],
    );

    await logActivity(
      "message",
      directSend
        ? `Rappel ${template} envoyé à ${patient.full_name}`
        : `Rappel programmé (${template}) pour ${patient.full_name}`,
      patientId,
    );

    const reminder: Reminder = {
      id: num(created?.id),
      patient_id: patientId,
      patient_name: patient.full_name,
      phone: "",
      template,
      language,
      status: directSend ? "sent" : "pending",
      scheduled_at:
        created?.scheduled_at === null || created?.scheduled_at === undefined
          ? null
          : isoDateTime(created.scheduled_at),
      created_at: isoDateTime(created?.created_at),
    };

    return ok({ reminder }, 201);
  });
}
