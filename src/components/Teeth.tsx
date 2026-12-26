"use client";

import { useEffect, useMemo, useState } from "react";
import { apiSend } from "@/lib/client";
import { useLang } from "@/lib/lang-context";
import type {
  TeethPayload,
  ToothRecord,
  ToothStatus,
  ToothTreatment,
} from "@/lib/types";
import { TOOTH_STATUSES } from "@/lib/types";
import {
  ADULT_ARCH,
  CHILD_ARCH,
  TOOTH_STYLES,
  cn,
  fmtDate,
  todayISO,
} from "@/lib/utils";
import { Btn, Field, Input, Modal, Select, Spinner, Textarea } from "@/components/ui";

const PROCEDURE_OPTIONS = [
  "Détartrage",
  "Composite",
  "Extraction",
  "Dévitalisation",
  "Orthodontie",
  "Implants",
  "Couronne",
  "Bridge",
  "Implant",
];

/* ------------------------------ status chips ------------------------------ */

function StatusChips({
  value,
  onChange,
}: {
  value: ToothStatus;
  onChange: (status: ToothStatus) => void;
}) {
  const { t } = useLang();
  return (
    <div className="flex flex-wrap gap-2">
      {TOOTH_STATUSES.map((status) => {
        const style = TOOTH_STYLES[status];
        const active = value === status;
        return (
          <button
            key={status}
            type="button"
            onClick={() => onChange(status)}
            className={cn(
              "inline-flex items-center gap-2 rounded-full border px-3.5 py-2 text-[12px] font-bold transition",
              active ? "ring-2 ring-ink/70 ring-offset-1" : "hover:brightness-[0.98]",
            )}
            style={{
              backgroundColor: style.fill,
              color: style.color,
              borderColor: style.border,
            }}
          >
            <span
              className="h-2 w-2 rounded-full"
              style={{ backgroundColor: status === "saine" ? style.dot : "currentColor" }}
            />
            {t(`tooth.status.${status}`)}
          </button>
        );
      })}
    </div>
  );
}

/* ------------------------------- tooth chart ------------------------------ */

export function ToothChart({
  records,
  onSelect,
  treatedCount,
}: {
  records: ToothRecord[];
  onSelect: (toothNumber: number) => void;
  treatedCount: number;
}) {
  const { t } = useLang();
  const [mode, setMode] = useState<"adult" | "child">("adult");

  const statusByTooth = useMemo(() => {
    const map = new Map<number, ToothStatus>();
    for (const record of records) map.set(record.tooth_number, record.status);
    return map;
  }, [records]);

  const arch = mode === "adult" ? ADULT_ARCH : CHILD_ARCH;

  const cell = (tooth: number) => {
    const status = statusByTooth.get(tooth) ?? "saine";
    const style = TOOTH_STYLES[status];
    return (
      <button
        key={tooth}
        type="button"
        onClick={() => onSelect(tooth)}
        title={`${t("tooth.title", { n: tooth })} — ${t(`tooth.status.${status}`)}`}
        className="grid aspect-square min-w-0 flex-1 place-items-center rounded-2xl border text-[12px] font-extrabold transition hover:-translate-y-0.5 hover:shadow-[0_10px_20px_-14px_rgba(0,0,0,0.6)] sm:text-[13px]"
        style={{
          backgroundColor: style.fill,
          color: style.color,
          borderColor: style.border,
        }}
      >
        {tooth}
      </button>
    );
  };

  const row = (right: number[], left: number[]) => (
    <div className="flex items-center gap-2 sm:gap-3">
      <div className="flex flex-1 gap-1.5 sm:gap-2">{right.map(cell)}</div>
      <span className="h-9 w-px shrink-0 bg-line" />
      <div className="flex flex-1 gap-1.5 sm:gap-2">{left.map(cell)}</div>
    </div>
  );

  return (
    <div>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold tracking-tight text-ink">{t("patients.chart.title")}</h2>
          <p className="mt-1 text-[13px] text-ink-mute">{t("patients.chart.sub")}</p>
        </div>
        <div className="flex items-center gap-3">
          <span className="rounded-full bg-mint-tint px-3 py-1.5 text-[11px] font-bold text-mint-deep">
            {t("patients.chart.treated", { n: treatedCount })}
          </span>
          <div className="inline-flex rounded-full border border-line bg-porcelain p-1 text-[11px] font-bold">
            {(["adult", "child"] as const).map((value) => (
              <button
                key={value}
                type="button"
                onClick={() => setMode(value)}
                className={cn(
                  "rounded-full px-3 py-1.5 transition",
                  mode === value ? "bg-ink text-white" : "text-ink-mute hover:text-ink",
                )}
              >
                {t(value === "adult" ? "patients.chart.adult" : "patients.chart.child")}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div dir="ltr" className="mt-6">
        <div className="mb-2 flex items-center justify-between text-[10px] font-bold uppercase tracking-[0.16em] text-ink-mute">
          <span>{t("patients.chart.right")}</span>
          <span>{t("patients.chart.upper")}</span>
          <span>{t("patients.chart.left")}</span>
        </div>

        <div className="space-y-2 sm:space-y-3">
          {row(arch.upperRight, arch.upperLeft)}
          <div className="flex items-center justify-center py-1">
            <span className="h-1 w-24 rounded-full bg-sand-deep" />
          </div>
          {row(arch.lowerRight, arch.lowerLeft)}
        </div>

        <p className="mt-2 text-center text-[10px] font-bold uppercase tracking-[0.16em] text-ink-mute">
          {t("patients.chart.lower")}
        </p>

        <div className="mt-6 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 border-t border-line-soft pt-4">
          {TOOTH_STATUSES.map((status) => (
            <span
              key={status}
              className="inline-flex items-center gap-2 text-[11px] font-semibold text-ink-soft"
            >
              <span
                className="h-2.5 w-2.5 rounded-full"
                style={{ backgroundColor: TOOTH_STYLES[status].dot }}
              />
              {t(`tooth.status.${status}`)}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

/* -------------------------------- tooth fiche ----------------------------- */

export function ToothFicheModal({
  open,
  patientId,
  toothNumber,
  records,
  treatments,
  onClose,
  onChanged,
}: {
  open: boolean;
  patientId: number;
  toothNumber: number | null;
  records: ToothRecord[];
  treatments: ToothTreatment[];
  onClose: () => void;
  onChanged: (teeth: TeethPayload) => void;
}) {
  const { t, lang } = useLang();
  const [status, setStatus] = useState<ToothStatus>("saine");
  const [notes, setNotes] = useState("");
  const [flash, setFlash] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [formOpen, setFormOpen] = useState(false);
  const [procedure, setProcedure] = useState(PROCEDURE_OPTIONS[0]);
  const [customProcedure, setCustomProcedure] = useState("");
  const [statusAfter, setStatusAfter] = useState<ToothStatus>("saine");
  const [performedAt, setPerformedAt] = useState(todayISO());
  const [treatmentNote, setTreatmentNote] = useState("");
  const [savingTreatment, setSavingTreatment] = useState(false);

  useEffect(() => {
    if (!open || toothNumber === null) return;
    const record = records.find((item) => item.tooth_number === toothNumber);
    setStatus(record?.status ?? "saine");
    setNotes(record?.notes ?? "");
    setFlash(null);
    setError(null);
    setFormOpen(false);
    setStatusAfter(record?.status && record.status !== "saine" ? record.status : "saine");
    setProcedure(PROCEDURE_OPTIONS[0]);
    setCustomProcedure("");
    setPerformedAt(todayISO());
    setTreatmentNote("");
  }, [open, toothNumber, records]);

  const history = useMemo(
    () =>
      treatments
        .filter((item) => item.tooth_number === toothNumber)
        .sort((a, b) => (a.performed_at < b.performed_at ? 1 : -1)),
    [treatments, toothNumber],
  );

  if (toothNumber === null) return null;

  const saveFiche = async () => {
    setBusy(true);
    setError(null);
    try {
      const teeth = await apiSend<TeethPayload>(`/api/patients/${patientId}/teeth`, "PUT", {
        tooth_number: toothNumber,
        status,
        notes,
      });
      onChanged(teeth);
      setFlash(t("tooth.updated", { n: toothNumber }));
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : t("common.error"));
    } finally {
      setBusy(false);
    }
  };

  const saveTreatment = async () => {
    const label = procedure === "Autre" ? customProcedure.trim() : procedure;
    if (label.length < 2) {
      setError(t("common.error"));
      return;
    }
    setSavingTreatment(true);
    setError(null);
    try {
      const teeth = await apiSend<TeethPayload>(`/api/patients/${patientId}/teeth`, "POST", {
        tooth_number: toothNumber,
        procedure: label,
        status_after: statusAfter,
        performed_at: performedAt,
        notes: treatmentNote,
      });
      onChanged(teeth);
      setStatus(statusAfter);
      setFormOpen(false);
      setCustomProcedure("");
      setTreatmentNote("");
      setFlash(t("tooth.updated", { n: toothNumber }));
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : t("common.error"));
    } finally {
      setSavingTreatment(false);
    }
  };

  return (
    <Modal
      open={open && toothNumber !== null}
      onClose={onClose}
      title={t("tooth.title", { n: toothNumber })}
      subtitle={t("patients.chart.sub")}
      footer={
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="text-[12px] font-semibold text-mint-deep">{flash ?? ""}</span>
          <div className="flex items-center gap-3">
            <Btn variant="soft" onClick={onClose}>
              {t("common.close")}
            </Btn>
            <Btn variant="dark" onClick={saveFiche} disabled={busy}>
              {busy ? <Spinner /> : null}
              {t("tooth.saveFiche")}
            </Btn>
          </div>
        </div>
      }
    >
      <div className="space-y-6">
        <div>
          <p className="mb-2 text-[11px] font-bold uppercase tracking-[0.09em] text-ink-mute">
            {t("tooth.status")}
          </p>
          <StatusChips value={status} onChange={setStatus} />
        </div>

        <Field label={t("tooth.notes")}>
          <Textarea value={notes} onChange={(event) => setNotes(event.target.value)} />
        </Field>

        <div>
          <p className="mb-3 text-[11px] font-bold uppercase tracking-[0.09em] text-ink-mute">
            {t("tooth.history")}
          </p>
          {history.length === 0 ? (
            <p className="rounded-2xl bg-porcelain px-4 py-4 text-sm text-ink-mute">
              {t("tooth.historyEmpty")}
            </p>
          ) : (
            <ol className="space-y-3">
              {history.map((treatment) => {
                const style = TOOTH_STYLES[treatment.status_after];
                return (
                  <li key={treatment.id} className="flex gap-3">
                    <span
                      className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full"
                      style={{ backgroundColor: style.dot }}
                    />
                    <div className="min-w-0 flex-1 rounded-2xl bg-porcelain px-4 py-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="text-sm font-bold text-ink">{treatment.procedure}</p>
                        <p className="text-[11px] font-semibold text-ink-mute">
                          {fmtDate(treatment.performed_at, lang)}
                        </p>
                      </div>
                      <p
                        className="mt-1 inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold"
                        style={{ backgroundColor: style.fill, color: style.color }}
                      >
                        {t(`tooth.status.${treatment.status_after}`)}
                      </p>
                      {treatment.notes ? (
                        <p className="mt-2 text-[13px] text-ink-soft">{treatment.notes}</p>
                      ) : null}
                    </div>
                  </li>
                );
              })}
            </ol>
          )}
        </div>

        {formOpen ? (
          <div className="rounded-3xl border border-line bg-cream/70 p-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label={t("tooth.date")}>
                <Input
                  type="date"
                  value={performedAt}
                  onChange={(event) => setPerformedAt(event.target.value)}
                />
              </Field>
              <Field label={t("tooth.procedure")}>
                <Select value={procedure} onChange={(event) => setProcedure(event.target.value)}>
                  {PROCEDURE_OPTIONS.map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                  <option value="Autre">{t("tooth.procedureOther")}</option>
                </Select>
              </Field>
              {procedure === "Autre" ? (
                <Field label={t("tooth.procedureOther")} className="sm:col-span-2">
                  <Input
                    value={customProcedure}
                    onChange={(event) => setCustomProcedure(event.target.value)}
                    placeholder={t("sm.otherPh")}
                  />
                </Field>
              ) : null}
            </div>

            <div className="mt-4">
              <p className="mb-2 text-[11px] font-bold uppercase tracking-[0.09em] text-ink-mute">
                {t("tooth.statusAfter")}
              </p>
              <StatusChips value={statusAfter} onChange={setStatusAfter} />
            </div>

            <Field label={`${t("common.note")} (${t("common.optional")})`} className="mt-4">
              <Textarea
                value={treatmentNote}
                onChange={(event) => setTreatmentNote(event.target.value)}
              />
            </Field>

            <div className="mt-4 flex items-center justify-end gap-3">
              <Btn variant="ghost" onClick={() => setFormOpen(false)}>
                {t("common.cancel")}
              </Btn>
              <Btn variant="mint" onClick={saveTreatment} disabled={savingTreatment}>
                {savingTreatment ? <Spinner /> : null}
                {t("tooth.save")}
              </Btn>
            </div>
          </div>
        ) : (
          <Btn variant="mint" className="w-full" onClick={() => setFormOpen(true)}>
            {t("tooth.addTreatment")}
          </Btn>
        )}

        {error ? (
          <p className="rounded-2xl bg-coral-tint px-4 py-3 text-sm font-semibold text-coral-deep">
            {error}
          </p>
        ) : null}
      </div>
    </Modal>
  );
}
