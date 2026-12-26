"use client";

import { useEffect, useMemo, useState } from "react";
import { apiSend, useApi } from "@/lib/client";
import { useLang } from "@/lib/lang-context";
import type { ConsumptionPayload } from "@/lib/types";
import { cn, todayISO } from "@/lib/utils";
import { Btn, Field, Input, Modal, Spinner, Textarea } from "@/components/ui";

export default function SessionModal({
  open,
  patient,
  onClose,
  onSaved,
}: {
  open: boolean;
  patient: { id: number; full_name: string } | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const { t } = useLang();
  const consumption = useApi<ConsumptionPayload>(open ? "/api/consumption" : null);

  const [selected, setSelected] = useState<string[]>([]);
  const [custom, setCustom] = useState("");
  const [date, setDate] = useState(todayISO());
  const [time, setTime] = useState("10:00");
  const [cost, setCost] = useState("");
  const [notes, setNotes] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    setSelected([]);
    setCustom("");
    setDate(todayISO());
    const now = new Date();
    setTime(`${`${now.getHours()}`.padStart(2, "0")}:${`${now.getMinutes()}`.padStart(2, "0")}`);
    setCost("");
    setNotes("");
    setError(null);
    setBusy(false);
  }, [open]);

  const procedures = consumption.data?.procedures ?? [];

  const deduction = useMemo(() => {
    const mapping = consumption.data?.mapping ?? {};
    const totals = new Map<string, { name: string; unit: string; quantity: number }>();
    for (const procedure of selected) {
      for (const row of mapping[procedure] ?? []) {
        const current = totals.get(row.name);
        if (current) current.quantity += row.quantity;
        else totals.set(row.name, { name: row.name, unit: row.unit, quantity: row.quantity });
      }
    }
    return Array.from(totals.values());
  }, [selected, consumption.data]);

  const toggle = (procedure: string) => {
    setSelected((previous) =>
      previous.includes(procedure)
        ? previous.filter((item) => item !== procedure)
        : [...previous, procedure],
    );
  };

  const submit = async () => {
    if (!patient) return;
    const list = [...selected];
    if (custom.trim().length > 1) list.push(custom.trim());
    if (list.length === 0) {
      setError(t("sm.error"));
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await apiSend("/api/sessions", "POST", {
        patient_id: patient.id,
        date,
        time,
        procedures: list,
        notes,
        total_cost: Math.round(Number(cost) || 0),
      });
      onSaved();
      onClose();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : t("common.error"));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={t("sm.title")}
      subtitle={patient?.full_name}
      footer={
        <div className="flex items-center justify-end gap-3">
          <Btn variant="soft" onClick={onClose}>
            {t("common.cancel")}
          </Btn>
          <Btn variant="dark" onClick={submit} disabled={busy}>
            {busy ? <Spinner /> : null}
            {t("sm.save")}
          </Btn>
        </div>
      }
    >
      <div className="space-y-5">
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label={t("common.date")}>
            <Input type="date" value={date} onChange={(event) => setDate(event.target.value)} />
          </Field>
          <Field label={t("common.time")}>
            <Input type="time" value={time} onChange={(event) => setTime(event.target.value)} />
          </Field>
          <Field label={t("sm.cost")}>
            <Input
              value={cost}
              onChange={(event) => setCost(event.target.value.replace(/[^\d]/g, ""))}
              inputMode="numeric"
              placeholder="5000"
            />
          </Field>
        </div>

        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.09em] text-ink-mute">
            {t("sm.procedures")}
          </p>
          <p className="mt-1 text-[11px] text-ink-mute">{t("sm.proceduresHint")}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {procedures.length === 0 ? <Spinner className="text-ink-mute" /> : null}
            {procedures.map((procedure) => {
              const active = selected.includes(procedure);
              return (
                <button
                  key={procedure}
                  type="button"
                  onClick={() => toggle(procedure)}
                  className={cn(
                    "rounded-full px-4 py-2 text-[13px] font-semibold transition",
                    active
                      ? "bg-ink text-white"
                      : "bg-porcelain text-ink-soft hover:bg-sand-deep/70",
                  )}
                >
                  {procedure}
                </button>
              );
            })}
          </div>
        </div>

        <Field label={`${t("sm.other")} (${t("common.optional")})`}>
          <Input
            value={custom}
            onChange={(event) => setCustom(event.target.value)}
            placeholder={t("sm.otherPh")}
          />
        </Field>

        <div className="rounded-3xl bg-mint-tint/70 px-4 py-4">
          <p className="text-[11px] font-bold uppercase tracking-[0.09em] text-mint-deep">
            {t("sm.deduct")}
          </p>
          {deduction.length === 0 ? (
            <p className="mt-1 text-[13px] text-ink-mute">{t("sm.noDeduct")}</p>
          ) : (
            <ul className="mt-2 flex flex-wrap gap-2">
              {deduction.map((item) => (
                <li
                  key={item.name}
                  className="rounded-full bg-white px-3 py-1.5 text-[12px] font-semibold text-ink"
                >
                  {item.quantity} × {item.name}
                </li>
              ))}
            </ul>
          )}
        </div>

        <Field label={`${t("common.note")} (${t("common.optional")})`}>
          <Textarea value={notes} onChange={(event) => setNotes(event.target.value)} />
        </Field>

        {error ? (
          <p className="rounded-2xl bg-coral-tint px-4 py-3 text-sm font-semibold text-coral-deep">
            {error}
          </p>
        ) : null}
      </div>
    </Modal>
  );
}
