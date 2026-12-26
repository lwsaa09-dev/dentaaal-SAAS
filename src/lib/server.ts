import { NextResponse } from "next/server";
import { ensureSchema } from "@/db/schema";
import { query, queryOne } from "@/db";
import type { PatientSummary } from "./types";

export function ok<T>(data: T, status = 200): NextResponse {
  return NextResponse.json(data, { status });
}

export function fail(message: string, status = 400): NextResponse {
  return NextResponse.json({ error: message }, { status });
}

export function errorResponse(error: unknown): NextResponse {
  const message = error instanceof Error ? error.message : "Unexpected error";
  console.error("[denta3d]", message);
  if (/duplicate key/i.test(message)) {
    return fail("Cette entrée existe déjà (valeur en double).", 409);
  }
  if (/invalid input syntax|violates|null value/i.test(message)) {
    return fail("Données invalides.", 400);
  }
  return fail(message, 500);
}

/** Ensures the schema exists, then runs the handler with uniform error handling. */
export async function withDb(handler: () => Promise<Response>): Promise<Response> {
  try {
    await ensureSchema();
    return await handler();
  } catch (error) {
    return errorResponse(error);
  }
}

export function num(value: unknown, fallback = 0): number {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}

export function str(value: unknown, fallback = ""): string {
  return typeof value === "string" ? value : fallback;
}

export function optionalStr(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

export function optionalInt(value: unknown): number | null {
  if (value === null || value === undefined || value === "") return null;
  const n = Number(value);
  return Number.isFinite(n) ? Math.trunc(n) : null;
}

export async function logActivity(
  type: string,
  description: string,
  patientId?: number | null,
): Promise<void> {
  await query(
    `INSERT INTO activity_log (type, description, patient_id) VALUES ($1, $2, $3)`,
    [type, description, patientId ?? null],
  );
}

export async function patientName(patientId: number): Promise<string> {
  const row = await queryOne<{ full_name: string }>(
    `SELECT full_name FROM patients WHERE id = $1`,
    [patientId],
  );
  return row?.full_name ?? `#${patientId}`;
}

/* ------------------------- patients (with balances) ------------------------ */

export const PATIENT_SELECT = `
  SELECT p.id, p.full_name, p.phone, p.age, p.blood_group, p.medical_notes, p.photo,
         p.created_at,
         COALESCE(s.total, 0)::int AS total_cost,
         COALESCE(pay.paid, 0)::int AS paid,
         (COALESCE(s.total, 0) - COALESCE(pay.paid, 0))::int AS balance,
         s.last_visit
  FROM patients p
  LEFT JOIN (
    SELECT patient_id, SUM(total_cost) AS total, MAX(date)::text AS last_visit
    FROM sessions GROUP BY patient_id
  ) s ON s.patient_id = p.id
  LEFT JOIN (
    SELECT patient_id, SUM(amount) AS paid FROM payments GROUP BY patient_id
  ) pay ON pay.patient_id = p.id
`;

export function mapPatientRow(row: Record<string, unknown>): PatientSummary {
  const createdAt = row.created_at;
  return {
    id: num(row.id),
    full_name: str(row.full_name),
    phone: str(row.phone),
    age: row.age === null || row.age === undefined ? null : num(row.age),
    blood_group: row.blood_group === null || row.blood_group === undefined ? null : str(row.blood_group),
    medical_notes:
      row.medical_notes === null || row.medical_notes === undefined ? null : str(row.medical_notes),
    photo: row.photo === null || row.photo === undefined ? null : str(row.photo),
    created_at:
      createdAt instanceof Date ? createdAt.toISOString() : str(createdAt ?? new Date().toISOString()),
    total_cost: num(row.total_cost),
    paid: num(row.paid),
    balance: num(row.balance),
    last_visit: row.last_visit === null || row.last_visit === undefined ? null : str(row.last_visit),
  };
}

export async function listPatients(search?: string): Promise<PatientSummary[]> {
  const term = (search ?? "").trim();
  if (!term) {
    const rows = await query<Record<string, unknown>>(
      `${PATIENT_SELECT} ORDER BY p.created_at DESC, p.id DESC`,
    );
    return rows.map(mapPatientRow);
  }
  const digits = term.replace(/\D+/g, "");
  const tail = digits.length >= 4 ? digits.slice(-9) : "";
  const params: unknown[] = [];
  const conditions: string[] = [];

  params.push(`%${term}%`);
  conditions.push(`p.full_name ILIKE $${params.length}`);
  conditions.push(`p.phone ILIKE $${params.length}`);

  if (tail) {
    params.push(`%${tail}%`);
    conditions.push(`regexp_replace(p.phone, '\\D', '', 'g') LIKE $${params.length}`);
  }

  const rows = await query<Record<string, unknown>>(
    `${PATIENT_SELECT} WHERE (${conditions.join(" OR ")}) ORDER BY p.created_at DESC, p.id DESC`,
    params,
  );
  return rows.map(mapPatientRow);
}

export async function getPatientSummary(patientId: number): Promise<PatientSummary | null> {
  const row = await queryOne<Record<string, unknown>>(
    `${PATIENT_SELECT} WHERE p.id = $1`,
    [patientId],
  );
  return row ? mapPatientRow(row) : null;
}

export async function getPatientTotals(
  patientId: number,
): Promise<{ total: number; paid: number; balance: number }> {
  const row = await queryOne<{ total: number; paid: number }>(
    `SELECT
       (SELECT COALESCE(SUM(total_cost), 0)::int FROM sessions WHERE patient_id = $1) AS total,
       (SELECT COALESCE(SUM(amount), 0)::int FROM payments WHERE patient_id = $1) AS paid`,
    [patientId],
  );
  const total = num(row?.total);
  const paid = num(row?.paid);
  return { total, paid, balance: total - paid };
}

/* --------------------------------- dates ---------------------------------- */

export function isoDate(value: unknown): string {
  if (value instanceof Date) return value.toISOString().slice(0, 10);
  const s = str(value);
  return s.length >= 10 ? s.slice(0, 10) : s;
}

export function isoDateTime(value: unknown): string {
  if (value instanceof Date) return value.toISOString();
  return str(value ?? new Date().toISOString());
}
