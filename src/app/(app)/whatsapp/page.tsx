"use client";

import { useEffect, useMemo, useState } from "react";
import { apiSend, useApi } from "@/lib/client";
import { useLang } from "@/lib/lang-context";
import type { Reminder, ReminderTemplate, RemindersPayload } from "@/lib/types";
import { buildReminderText, cn, fmtDateTime, fmtMoney, waLink } from "@/lib/utils";
import { Btn, Card, Field, Icon, Input, Pill, Select, Spinner } from "@/components/ui";

const TEMPLATES: ReminderTemplate[] = ["appointment", "balance", "aftercare"];

export default function WhatsappPage() {
  const { t, lang } = useLang();
  const api = useApi<RemindersPayload>("/api/reminders");
  const [patientId, setPatientId] = useState("");
  const [template, setTemplate] = useState<ReminderTemplate>("appointment");
  const [messageLang, setMessageLang] = useState<"fr" | "ar">("fr");
  const [time, setTime] = useState("10:00");
  const [scheduledAt, setScheduledAt] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setMessageLang(lang);
  }, [lang]);

  const patients = api.data?.patients ?? [];
  const reminders = api.data?.reminders ?? [];
  const selected = patients.find((patient) => patient.id === Number(patientId)) ?? null;

  const preview = useMemo(() => {
    if (!selected) return "";
    return buildReminderText(template, messageLang, {
      name: selected.full_name.split(" ")[0] ?? selected.full_name,
      amount: selected.balance,
      time,
    });
  }, [selected, template, messageLang, time]);

  const sendNow = async () => {
    if (!selected) return;
    window.open(waLink(selected.phone, preview), "_blank", "noopener");
    setBusy(true);
    try {
      await apiSend("/api/reminders", "POST", {
        patient_id: selected.id,
        template,
        language: messageLang,
        status: "sent",
      });
      api.refresh();
    } finally {
      setBusy(false);
    }
  };

  const schedule = async () => {
    if (!selected) return;
    setBusy(true);
    try {
      await apiSend("/api/reminders", "POST", {
        patient_id: selected.id,
        template,
        language: messageLang,
        scheduled_at: scheduledAt ? new Date(scheduledAt).toISOString() : null,
      });
      setScheduledAt("");
      api.refresh();
    } finally {
      setBusy(false);
    }
  };

  const markSent = async (id: number) => {
    await apiSend(`/api/reminders/${id}`, "PATCH", { status: "sent" });
    api.refresh();
  };

  const openReminder = async (reminder: Reminder) => {
    const target = patients.find((patient) => patient.id === reminder.patient_id);
    const text = buildReminderText(reminder.template, reminder.language, {
      name: reminder.patient_name.split(" ")[0] ?? reminder.patient_name,
      amount: target?.balance,
      time,
    });
    window.open(waLink(reminder.phone, text), "_blank", "noopener");
    if (reminder.status === "pending") await markSent(reminder.id);
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-[30px] font-extrabold leading-tight tracking-tight text-ink sm:text-[34px]">
          {t("wa.title")}
        </h1>
        <p className="mt-1 text-sm text-ink-mute">{t("wa.sub")}</p>
      </div>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        {/* ------------------------------- dispatcher ------------------------------ */}
        <Card className="xl:col-span-7">
          <h2 className="text-lg font-bold tracking-tight text-ink">{t("wa.template")}</h2>

          <div className="mt-4 space-y-4">
            <Field label={t("wa.target")}>
              <Select value={patientId} onChange={(event) => setPatientId(event.target.value)}>
                <option value="">{t("wa.pickPatient")}</option>
                {patients.map((patient) => (
                  <option key={patient.id} value={String(patient.id)}>
                    {patient.full_name} — {patient.phone}
                  </option>
                ))}
              </Select>
            </Field>

            {patients.length === 0 ? (
              <p className="rounded-2xl bg-amber-tint px-4 py-3 text-sm font-semibold text-amber-deep">
                {t("wa.noPatients")}
              </p>
            ) : null}

            <div>
              <p className="mb-2 text-[11px] font-bold uppercase tracking-[0.09em] text-ink-mute">
                {t("wa.template")}
              </p>
              <div className="flex flex-wrap gap-2">
                {TEMPLATES.map((value) => (
                  <button
                    key={value}
                    type="button"
                    onClick={() => setTemplate(value)}
                    className={cn(
                      "rounded-full px-4 py-2 text-[13px] font-semibold transition",
                      template === value
                        ? "bg-ink text-white"
                        : "bg-porcelain text-ink-soft hover:bg-sand-deep/70",
                    )}
                  >
                    {t(`wa.tpl.${value}`)}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <p className="mb-2 text-[11px] font-bold uppercase tracking-[0.09em] text-ink-mute">
                  {t("wa.language")}
                </p>
                <div className="inline-flex rounded-full border border-line bg-porcelain p-1 text-xs font-bold">
                  {(["fr", "ar"] as const).map((value) => (
                    <button
                      key={value}
                      type="button"
                      onClick={() => setMessageLang(value)}
                      className={cn(
                        "rounded-full px-4 py-2 transition",
                        messageLang === value ? "bg-ink text-white" : "text-ink-mute hover:text-ink",
                      )}
                    >
                      {t(`wa.lang.${value}`)}
                    </button>
                  ))}
                </div>
              </div>
              <Field label={t("wa.time")}>
                <Input type="time" value={time} onChange={(event) => setTime(event.target.value)} />
              </Field>
            </div>

            <div className="rounded-3xl bg-mint-tint/70 p-4">
              <p className="text-[11px] font-bold uppercase tracking-[0.09em] text-mint-deep">
                {t("wa.preview")}
              </p>
              <p
                dir={messageLang === "ar" ? "rtl" : "ltr"}
                className="mt-2 whitespace-pre-wrap text-[13px] leading-relaxed text-ink"
              >
                {preview || "—"}
              </p>
              {selected ? (
                <p className="mt-3 text-[11px] font-semibold text-ink-mute">
                  {t("wa.balanceLabel")} : {fmtMoney(selected.balance, lang)}
                </p>
              ) : null}
            </div>

            <div className="flex flex-wrap items-end gap-3">
              <Field label={`${t("wa.schedule")} (${t("common.optional")})`} className="flex-1">
                <Input
                  type="datetime-local"
                  value={scheduledAt}
                  onChange={(event) => setScheduledAt(event.target.value)}
                />
              </Field>
              <Btn variant="outline" onClick={schedule} disabled={!selected || busy}>
                {t("wa.schedule")}
              </Btn>
              <Btn variant="mint" onClick={sendNow} disabled={!selected || busy}>
                {busy ? <Spinner /> : null}
                <Icon name="chat" className="h-4 w-4" />
                {t("wa.send")}
              </Btn>
            </div>
          </div>
        </Card>

        {/* --------------------------------- queue -------------------------------- */}
        <Card className="xl:col-span-5">
          <div className="mb-4 flex items-center justify-between gap-3">
            <h2 className="text-lg font-bold tracking-tight text-ink">{t("wa.queue")}</h2>
            <Pill tone="amber">{api.data?.pending ?? 0}</Pill>
          </div>

          {reminders.length === 0 ? (
            <p className="rounded-2xl bg-porcelain px-4 py-5 text-sm text-ink-mute">
              {t("wa.empty")}
            </p>
          ) : (
            <ul className="space-y-2.5">
              {reminders.map((reminder) => (
                <li key={reminder.id} className="rounded-2xl bg-porcelain px-4 py-3">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <span className="min-w-0">
                      <span className="block truncate text-[13px] font-bold text-ink">
                        {reminder.patient_name}
                      </span>
                      <span className="block text-[11px] text-ink-mute">
                        {t(`wa.tpl.${reminder.template}`)} ·{" "}
                        {reminder.language === "ar" ? t("wa.lang.ar") : t("wa.lang.fr")}
                        {reminder.scheduled_at
                          ? ` · ${fmtDateTime(reminder.scheduled_at, lang)}`
                          : ""}
                      </span>
                    </span>
                    <Pill tone={reminder.status === "sent" ? "mint" : "amber"}>
                      {reminder.status === "sent" ? t("wa.sent") : t("wa.pending")}
                    </Pill>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => void openReminder(reminder)}
                      className="inline-flex items-center gap-1.5 rounded-full bg-ink px-3 py-1.5 text-[11px] font-bold text-white transition hover:bg-ink/90"
                    >
                      <Icon name="chat" className="h-3.5 w-3.5" />
                      {t("wa.send")}
                    </button>
                    {reminder.status === "pending" ? (
                      <button
                        type="button"
                        onClick={() => void markSent(reminder.id)}
                        className="rounded-full bg-mint-tint px-3 py-1.5 text-[11px] font-bold text-mint-deep transition hover:bg-mint/30"
                      >
                        {t("wa.markSent")}
                      </button>
                    ) : null}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </div>
  );
}
