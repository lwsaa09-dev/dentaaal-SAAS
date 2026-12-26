"use client";

import { useEffect, useMemo, useState } from "react";
import { takePendingPatientSearch, useApi } from "@/lib/client";
import { useLang } from "@/lib/lang-context";
import type { PatientFile, PatientSummary } from "@/lib/types";
import {
  buildReminderText,
  cn,
  fmtDate,
  fmtMoney,
  fmtNumber,
  isTreated,
  waLink,
} from "@/lib/utils";
import { Avatar, Btn, Card, EmptyState, Icon, Pill, Spinner } from "@/components/ui";
import PatientFormModal from "@/components/PatientFormModal";
import SessionModal from "@/components/SessionModal";
import PaymentModal from "@/components/PaymentModal";
import { ToothChart, ToothFicheModal } from "@/components/Teeth";

export default function PatientsPage() {
  const { t, lang } = useLang();
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<PatientSummary | null>(null);
  const [sessionOpen, setSessionOpen] = useState(false);
  const [paymentOpen, setPaymentOpen] = useState(false);
  const [toothNumber, setToothNumber] = useState<number | null>(null);

  const listApi = useApi<{ patients: PatientSummary[] }>(
    `/api/patients?q=${encodeURIComponent(query.trim())}`,
  );
  const fileApi = useApi<PatientFile>(selectedId ? `/api/patients/${selectedId}` : null);

  const patients = listApi.data?.patients ?? [];
  const file = fileApi.data && fileApi.data.patient.id === selectedId ? fileApi.data : null;

  useEffect(() => {
    const pending = takePendingPatientSearch();
    if (pending) {
      if (pending.query) setQuery(pending.query);
      if (pending.patientId) setSelectedId(pending.patientId);
    }

    const handler = (event: Event) => {
      const detail = (event as CustomEvent<number>).detail;
      if (typeof detail === "number" && detail > 0) setSelectedId(detail);
    };
    window.addEventListener("denta3d:open-patient", handler);
    return () => window.removeEventListener("denta3d:open-patient", handler);
  }, []);

  // Instant phone/name search: a single match opens its file straight away.
  useEffect(() => {
    if (query.trim().length < 3) return;
    const list = listApi.data?.patients ?? [];
    if (list.length === 1 && list[0].id !== selectedId) setSelectedId(list[0].id);
  }, [query, listApi.data, selectedId]);

  const treatedCount = useMemo(
    () => (file?.teeth.records ?? []).filter((record) => isTreated(record.status)).length,
    [file],
  );

  const refreshAll = () => {
    listApi.refresh();
    fileApi.refresh();
  };

  const paymentStatus = (total: number, balance: number) => {
    if (total <= 0) return null;
    if (balance <= 0) return { key: "patients.status.paid", tone: "mint" as const };
    if (balance < total) return { key: "patients.status.partial", tone: "amber" as const };
    return { key: "patients.status.debt", tone: "coral" as const };
  };

  const openWhatsApp = (patient: { full_name: string; phone: string; balance: number }) => {
    const text = buildReminderText("balance", lang, {
      name: patient.full_name.split(" ")[0] ?? patient.full_name,
      amount: patient.balance > 0 ? patient.balance : undefined,
    });
    window.open(waLink(patient.phone, patient.balance > 0 ? text : ""), "_blank", "noopener");
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-[30px] font-extrabold leading-tight tracking-tight text-ink sm:text-[34px]">
            {t("patients.title")}
          </h1>
          <p className="mt-1 text-sm text-ink-mute">{t("brand.tagline")}</p>
        </div>
        <Btn
          variant="dark"
          onClick={() => {
            setEditing(null);
            setFormOpen(true);
          }}
        >
          {t("patients.new")}
        </Btn>
      </div>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        {/* ------------------------------ patient list ------------------------------ */}
        <div className="xl:col-span-4">
          <Card className="p-4 sm:p-5">
            <div className="relative">
              <span className="pointer-events-none absolute start-4 top-1/2 -translate-y-1/2 text-ink-mute">
                <Icon name="search" className="h-4 w-4" />
              </span>
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder={t("patients.search")}
                className="w-full rounded-2xl border border-line bg-porcelain py-3 pe-4 ps-11 text-sm text-ink outline-none transition focus:border-mint-strong focus:bg-white focus:ring-2 focus:ring-mint/25"
              />
            </div>

            <div className="mt-4 max-h-[620px] space-y-1.5 overflow-y-auto pe-1">
              {listApi.loading && !listApi.data ? (
                <p className="flex items-center gap-2 px-3 py-6 text-sm text-ink-mute">
                  <Spinner /> {t("common.loading")}
                </p>
              ) : null}

              {!listApi.loading && patients.length === 0 ? (
                <p className="px-3 py-6 text-sm text-ink-mute">
                  {query.trim().length > 0 ? t("patients.listEmpty") : t("patients.emptyTitle")}
                </p>
              ) : null}

              {patients.map((patient) => {
                const active = patient.id === selectedId;
                return (
                  <button
                    key={patient.id}
                    type="button"
                    onClick={() => setSelectedId(patient.id)}
                    className={cn(
                      "flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-start transition",
                      active ? "bg-ink text-white" : "hover:bg-porcelain",
                    )}
                  >
                    <Avatar
                      name={patient.full_name}
                      photo={patient.photo}
                      size="sm"
                      className={active ? "bg-white/15 text-white" : undefined}
                    />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[13px] font-bold">
                        {patient.full_name}
                      </span>
                      <span
                        className={cn(
                          "block truncate text-[11px]",
                          active ? "text-white/70" : "text-ink-mute",
                        )}
                      >
                        {patient.phone}
                      </span>
                    </span>
                    <span
                      className={cn(
                        "shrink-0 rounded-full px-2.5 py-1 text-[10px] font-extrabold",
                        active
                          ? "bg-white/15 text-white"
                          : patient.balance > 0
                            ? "bg-coral-tint text-coral-deep"
                            : "bg-mint-tint text-mint-deep",
                      )}
                    >
                      {fmtNumber(patient.balance)}
                    </span>
                  </button>
                );
              })}
            </div>
          </Card>
        </div>

        {/* ------------------------------ patient file ------------------------------ */}
        <div className="space-y-5 xl:col-span-8">
          {!selectedId && patients.length === 0 && !listApi.loading ? (
            <Card>
              <EmptyState
                title={t("patients.emptyTitle")}
                subtitle={t("patients.emptySub")}
                action={
                  <Btn
                    variant="dark"
                    onClick={() => {
                      setEditing(null);
                      setFormOpen(true);
                    }}
                  >
                    {t("patients.new")}
                  </Btn>
                }
              />
            </Card>
          ) : null}

          {!selectedId && patients.length > 0 ? (
            <Card>
              <EmptyState title={t("patients.selectPrompt")} icon="users" />
            </Card>
          ) : null}

          {selectedId && fileApi.loading && !file ? (
            <Card className="flex items-center gap-3 text-sm text-ink-mute">
              <Spinner /> {t("common.loading")}
            </Card>
          ) : null}

          {file ? (
            <>
              {/* ------------------------------- header ------------------------------- */}
              <Card>
                <div className="flex flex-wrap items-start gap-4">
                  <Avatar name={file.patient.full_name} photo={file.patient.photo} size="lg" />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-xl font-extrabold tracking-tight text-ink">
                        {file.patient.full_name}
                      </h2>
                      {(() => {
                        const status = paymentStatus(file.totals.total, file.totals.balance);
                        return status ? (
                          <Pill tone={status.tone}>{t(status.key)}</Pill>
                        ) : null;
                      })()}
                    </div>
                    <p className="mt-1 text-sm font-semibold text-ink-mute">
                      {file.patient.phone}
                    </p>
                    <p className="mt-0.5 text-[12px] text-ink-mute">
                      {t("patients.openedOn", { date: fmtDate(file.patient.created_at, lang) })}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Btn
                      variant="mint"
                      className="px-4 py-2 text-xs"
                      onClick={() => openWhatsApp(file.patient)}
                    >
                      <Icon name="chat" className="h-4 w-4" />
                      {t("patients.whatsapp")}
                    </Btn>
                    <Btn
                      variant="outline"
                      className="px-4 py-2 text-xs"
                      onClick={() => {
                        setEditing(file.patient);
                        setFormOpen(true);
                      }}
                    >
                      {t("patients.modify")}
                    </Btn>
                  </div>
                </div>

                {file.patient.medical_notes ? (
                  <div className="mt-4 rounded-2xl bg-coral-tint px-4 py-3">
                    <p className="text-[11px] font-bold uppercase tracking-[0.09em] text-coral-deep">
                      {t("patients.medical")}
                    </p>
                    <p className="mt-1 text-[13px] font-semibold text-coral-deep">
                      {file.patient.medical_notes}
                    </p>
                  </div>
                ) : null}

                <div className="mt-5 grid gap-3 sm:grid-cols-3">
                  <div className="rounded-2xl bg-porcelain px-4 py-4">
                    <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-ink-mute">
                      {t("patients.age")}
                    </p>
                    <p className="mt-1.5 text-2xl font-extrabold text-ink">
                      {file.patient.age ?? "—"}
                      {file.patient.age !== null ? (
                        <span className="ms-1 text-xs font-bold text-ink-mute">
                          {t("patients.years")}
                        </span>
                      ) : null}
                    </p>
                  </div>
                  <div className="rounded-2xl bg-porcelain px-4 py-4">
                    <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-ink-mute">
                      {t("patients.blood")}
                    </p>
                    <p className="mt-1.5 text-2xl font-extrabold text-ink">
                      {file.patient.blood_group ?? "—"}
                    </p>
                  </div>
                  <div className="rounded-2xl bg-porcelain px-4 py-4">
                    <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-ink-mute">
                      {t("patients.balance")}
                    </p>
                    <p className="mt-1.5 text-2xl font-extrabold text-ink">
                      {fmtNumber(file.totals.balance)}
                      <span className="ms-1 text-xs font-bold text-ink-mute">{t("common.dzd")}</span>
                    </p>
                  </div>
                </div>
              </Card>

              {/* ----------------------------- tooth chart ---------------------------- */}
              <Card>
                <ToothChart
                  records={file.teeth.records}
                  treatedCount={treatedCount}
                  onSelect={(tooth) => setToothNumber(tooth)}
                />
              </Card>

              <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
                {/* ------------------------------ sessions ---------------------------- */}
                <Card>
                  <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                    <h2 className="text-lg font-bold tracking-tight text-ink">
                      {t("patients.sessions.title")}
                    </h2>
                    <Btn
                      variant="dark"
                      className="px-4 py-2 text-xs"
                      onClick={() => setSessionOpen(true)}
                    >
                      {t("patients.sessions.new")}
                    </Btn>
                  </div>

                  {file.sessions.length === 0 ? (
                    <p className="rounded-2xl bg-porcelain px-4 py-5 text-sm text-ink-mute">
                      {t("patients.sessions.empty")}
                    </p>
                  ) : (
                    <ul className="space-y-2.5">
                      {file.sessions.map((session) => (
                        <li key={session.id} className="rounded-2xl bg-porcelain px-4 py-3">
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <p className="text-[13px] font-bold text-ink">
                              {fmtDate(session.date, lang)}
                              {session.time ? ` · ${session.time}` : ""}
                            </p>
                            <div className="flex items-center gap-2">
                              <span className="text-[13px] font-extrabold text-ink">
                                {fmtMoney(session.total_cost, lang)}
                              </span>
                              <Pill tone={file.totals.balance <= 0 ? "mint" : "amber"}>
                                {file.totals.balance <= 0
                                  ? t("patients.status.paid")
                                  : t("dash.statusPending")}
                              </Pill>
                            </div>
                          </div>
                          <div className="mt-2 flex flex-wrap gap-1.5">
                            {session.procedures.map((procedure, index) => (
                              <span
                                key={`${session.id}-${procedure}-${index}`}
                                className="rounded-full bg-white px-2.5 py-1 text-[11px] font-semibold text-ink-soft"
                              >
                                {procedure}
                              </span>
                            ))}
                          </div>
                          {session.notes ? (
                            <p className="mt-2 text-[12px] text-ink-mute">{session.notes}</p>
                          ) : null}
                        </li>
                      ))}
                    </ul>
                  )}
                </Card>

                {/* ----------------------------- accounting --------------------------- */}
                <Card>
                  <h2 className="text-lg font-bold tracking-tight text-ink">
                    {t("patients.accounting.title")}
                  </h2>

                  <div className="mt-4 space-y-2.5">
                    <div className="flex items-center justify-between rounded-2xl bg-porcelain px-4 py-3 text-[13px] font-semibold text-ink-soft">
                      <span>{t("patients.accounting.total")}</span>
                      <span className="font-extrabold text-ink">
                        {fmtNumber(file.totals.total)} {t("common.dzd")}
                      </span>
                    </div>
                    <div className="flex items-center justify-between rounded-2xl bg-porcelain px-4 py-3 text-[13px] font-semibold text-ink-soft">
                      <span>{t("patients.accounting.paid")}</span>
                      <span className="font-extrabold text-mint-deep">
                        {fmtNumber(file.totals.paid)} {t("common.dzd")}
                      </span>
                    </div>
                    <div className="flex items-center justify-between rounded-2xl bg-coral-tint px-4 py-3 text-[13px] font-bold text-coral-deep">
                      <span>{t("patients.accounting.balance")}</span>
                      <span className="font-extrabold">
                        {fmtNumber(file.totals.balance)} {t("common.dzd")}
                      </span>
                    </div>
                  </div>

                  <div className="mt-4 flex flex-wrap gap-2">
                    <Btn variant="mint" className="px-4 py-2 text-xs" onClick={() => setPaymentOpen(true)}>
                      {t("patients.accounting.collect")}
                    </Btn>
                  </div>

                  <p className="mt-5 text-[11px] font-bold uppercase tracking-[0.09em] text-ink-mute">
                    {t("patients.accounting.payments")}
                  </p>
                  {file.payments.length === 0 ? (
                    <p className="mt-2 rounded-2xl bg-porcelain px-4 py-4 text-sm text-ink-mute">
                      {t("patients.accounting.noPayments")}
                    </p>
                  ) : (
                    <ul className="mt-2 space-y-2">
                      {file.payments.map((payment) => (
                        <li
                          key={payment.id}
                          className="flex items-center justify-between gap-3 rounded-2xl bg-porcelain px-4 py-2.5"
                        >
                          <span className="min-w-0">
                            <span className="block text-[13px] font-bold text-ink">
                              {payment.type}
                            </span>
                            <span className="block text-[11px] text-ink-mute">
                              {fmtDate(payment.date, lang)}
                              {payment.note ? ` · ${payment.note}` : ""}
                            </span>
                          </span>
                          <span className="shrink-0 text-[13px] font-extrabold text-mint-deep">
                            +{fmtNumber(payment.amount)}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </Card>
              </div>

              <ToothFicheModal
                open={toothNumber !== null}
                patientId={file.patient.id}
                toothNumber={toothNumber}
                records={file.teeth.records}
                treatments={file.teeth.treatments}
                onClose={() => setToothNumber(null)}
                onChanged={(teeth) => {
                  fileApi.refresh();
                  void teeth;
                }}
              />
            </>
          ) : null}
        </div>
      </div>

      <PatientFormModal
        open={formOpen}
        patient={editing}
        onClose={() => setFormOpen(false)}
        onSaved={(patient) => {
          listApi.refresh();
          setSelectedId(patient.id);
        }}
      />

      <SessionModal
        open={sessionOpen}
        patient={file ? { id: file.patient.id, full_name: file.patient.full_name } : null}
        onClose={() => setSessionOpen(false)}
        onSaved={refreshAll}
      />

      <PaymentModal
        open={paymentOpen}
        patient={
          file
            ? {
                id: file.patient.id,
                full_name: file.patient.full_name,
                balance: file.totals.balance,
              }
            : null
        }
        onClose={() => setPaymentOpen(false)}
        onSaved={refreshAll}
      />
    </div>
  );
}
