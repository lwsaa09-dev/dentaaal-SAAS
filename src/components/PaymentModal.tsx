"use client";

import { useEffect, useState } from "react";
import { apiSend } from "@/lib/client";
import { useLang } from "@/lib/lang-context";
import { PAYMENT_TYPES, fmtMoney, todayISO } from "@/lib/utils";
import { Btn, Field, Input, Modal, Select, Spinner, Textarea } from "@/components/ui";

export default function PaymentModal({
  open,
  patient,
  onClose,
  onSaved,
}: {
  open: boolean;
  patient: { id: number; full_name: string; balance: number } | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const { t, lang } = useLang();
  const [amount, setAmount] = useState("");
  const [type, setType] = useState(PAYMENT_TYPES[1]);
  const [date, setDate] = useState(todayISO());
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open || !patient) return;
    setAmount(patient.balance > 0 ? String(patient.balance) : "");
    setType(patient.balance > 0 ? "Solde" : "Paiement");
    setDate(todayISO());
    setNote("");
    setError(null);
    setBusy(false);
  }, [open, patient]);

  const submit = async () => {
    if (!patient) return;
    const value = Math.round(Number(amount));
    if (!Number.isFinite(value) || value <= 0) {
      setError(t("pm.error"));
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await apiSend("/api/payments", "POST", {
        patient_id: patient.id,
        amount: value,
        type,
        note,
        date,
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
      title={t("pm.title")}
      subtitle={patient?.full_name}
      size="sm"
      footer={
        <div className="flex items-center justify-end gap-3">
          <Btn variant="soft" onClick={onClose}>
            {t("common.cancel")}
          </Btn>
          <Btn variant="mint" onClick={submit} disabled={busy}>
            {busy ? <Spinner /> : null}
            {t("pm.save")}
          </Btn>
        </div>
      }
    >
      <div className="space-y-4">
        {patient && patient.balance > 0 ? (
          <p className="rounded-2xl bg-amber-tint px-4 py-3 text-sm font-semibold text-amber-deep">
            {t("pm.remaining", { x: fmtMoney(patient.balance, lang) })}
          </p>
        ) : null}

        <Field label={t("pm.amount")}>
          <Input
            value={amount}
            onChange={(event) => setAmount(event.target.value.replace(/[^\d]/g, ""))}
            inputMode="numeric"
            placeholder="5000"
          />
        </Field>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={t("pm.type")}>
            <Select value={type} onChange={(event) => setType(event.target.value)}>
              {PAYMENT_TYPES.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </Select>
          </Field>
          <Field label={t("common.date")}>
            <Input type="date" value={date} onChange={(event) => setDate(event.target.value)} />
          </Field>
        </div>

        <Field label={`${t("common.note")} (${t("common.optional")})`}>
          <Textarea value={note} onChange={(event) => setNote(event.target.value)} />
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
