import { query } from "@/db";
import { isoDate, isoDateTime, num, str } from "./server";
import type { TeethPayload, ToothRecord, ToothStatus, ToothTreatment } from "./types";
import { TOOTH_STATUSES } from "./types";

export function normalizeStatus(value: unknown): ToothStatus {
  const candidate = str(value, "saine");
  return (TOOTH_STATUSES as string[]).includes(candidate) ? (candidate as ToothStatus) : "saine";
}

export async function loadTeeth(patientId: number): Promise<TeethPayload> {
  const records = await query<Record<string, unknown>>(
    `SELECT tooth_number, status, notes FROM tooth_records
     WHERE patient_id = $1 ORDER BY tooth_number`,
    [patientId],
  );
  const treatments = await query<Record<string, unknown>>(
    `SELECT id, tooth_number, procedure, status_after, notes,
            performed_at::text AS performed_at, created_at
     FROM tooth_treatments
     WHERE patient_id = $1
     ORDER BY performed_at DESC, id DESC`,
    [patientId],
  );

  const mappedRecords: ToothRecord[] = records.map((row) => ({
    tooth_number: num(row.tooth_number),
    status: normalizeStatus(row.status),
    notes: str(row.notes),
  }));

  const mappedTreatments: ToothTreatment[] = treatments.map((row) => ({
    id: num(row.id),
    tooth_number: num(row.tooth_number),
    procedure: str(row.procedure),
    status_after: normalizeStatus(row.status_after),
    notes: str(row.notes),
    performed_at: isoDate(row.performed_at),
    created_at: isoDateTime(row.created_at),
  }));

  return { records: mappedRecords, treatments: mappedTreatments };
}
