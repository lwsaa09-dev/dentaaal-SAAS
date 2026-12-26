import { queryOne } from "@/db";
import {
  fail,
  getPatientSummary,
  listPatients,
  logActivity,
  ok,
  optionalInt,
  optionalStr,
  str,
  withDb,
} from "@/lib/server";
import type { NextRequest } from "next/server";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  return withDb(async () => {
    const q = request.nextUrl.searchParams.get("q") ?? "";
    const patients = await listPatients(q);
    return ok({ patients });
  });
}

export async function POST(request: NextRequest) {
  return withDb(async () => {
    const body = (await request.json()) as Record<string, unknown>;
    const fullName = str(body.full_name).trim();
    const phone = str(body.phone).trim();

    if (fullName.length < 2) return fail("Le nom du patient est obligatoire.", 422);
    if (phone.length < 6) return fail("Numéro de téléphone invalide.", 422);

    const existing = await queryOne<{ id: number }>(
      `SELECT id FROM patients WHERE regexp_replace(phone, '\\D', '', 'g') = regexp_replace($1, '\\D', '', 'g')`,
      [phone],
    );
    if (existing) return fail("Un patient utilise déjà ce numéro de téléphone.", 409);

    const created = await queryOne<{ id: number }>(
      `INSERT INTO patients (full_name, phone, age, blood_group, medical_notes, photo)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING id`,
      [
        fullName,
        phone,
        optionalInt(body.age),
        optionalStr(body.blood_group),
        optionalStr(body.medical_notes),
        optionalStr(body.photo),
      ],
    );

    const patient = await getPatientSummary(Number(created?.id ?? 0));
    await logActivity("patient", `Nouveau patient : ${fullName}`, Number(created?.id ?? 0));
    return ok({ patient }, 201);
  });
}
