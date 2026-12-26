"use client";

import { useState } from "react";
import { useApi } from "@/lib/client";
import { useLang } from "@/lib/lang-context";
import type { PatientSummary, RevenuesPayload } from "@/lib/types";
import { fmtDate, fmtMoney, fmtNumber } from "@/lib/utils";
import { Bars, Btn, Card, Icon, Modal, Pill, Select, Spinner } from "@/components/ui";
import PaymentModal from "@/components/PaymentModal";

type Period = "day" | "week" | "month" | "year";

export default function RevenusPage() {
  const { t, lang } = useLang();
  const [period, setPeriod] = useState<Period>("month");
  const [pickerOpen, setPickerOpen] = useState(false);
  const [pickId, setPickId] = useState("");
  const [payTarget, setPayTarget] = useState<{
    id: number;
    full_name: string;
    balance: number;
  } | null>(null);

  const api = useApi<RevenuesPayload>(`/api/revenues?period=${period}&lang=${lang}`);
  const patientsApi = useApi<{ patients: PatientSummary[] }>(pickerOpen ? "/api/patients" : null);

  const kpis = api.data?.kpis;
  const debts = api.data?.debts ?? [];
  const ledger = api.data?.ledger ?? [];

  const kpiCards = [
    {
      label: t("rev.collected", { p: t(`rev.period.${period}`) }),
      value: fmtNumber(kpis?.collected ?? 0),
      unit: t("common.dzd"),
      tone: "mint" as const,
    },
    {
      label: t("rev.outstanding"),
      value: fmtNumber(kpis?.outstanding ?? 0),
      unit: t("common.dzd"),
      tone: "coral" as const,
    },
    {
      label: t("rev.recovery"),
      value: `${kpis?.recovery ?? 0}%`,
      unit: "",
      tone: "dark" as const,
    },
    {
      label: t("rev.count"),
      value: fmtNumber(kpis?.payments_count ?? 0),
      unit: "",
      tone: "dark" as const,
    },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[30px] font-extrabold leading-tight tracking-tight text-ink sm:text-[34px]">
            {t("rev.title")}
          </h1>
          <p className="mt-1 text-sm text-ink-mute">{t("rev.sub")}</p>
        </div>
        <Btn variant="dark" onClick={() => setPickerOpen(true)}>
          {t("rev.newPayment")}
        </Btn>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpiCards.map((card) => {
          const mint = card.tone === "mint";
          return (
            <div
              key={card.label}
              className={
                mint
                  ? "rounded-3xl bg-gradient-to-br from-mint to-mint-strong p-5 text-white shadow-[0_20px_45px_-24px_rgba(45,212,191,0.95)] sm:p-6"
                  : "rounded-3xl border border-line/70 bg-white p-5 card-shadow sm:p-6"
              }
            >
              <p className={mint ? "text-[13px] font-semibold text-white/90" : "text-[13px] font-semibold text-ink-soft"}>
                {card.label}
              </p>
              <p
                className={
                  mint
                    ? "mt-4 flex items-end gap-2 text-[32px] font-extrabold leading-none tracking-tight text-white"
                    : card.tone === "coral"
                      ? "mt-4 flex items-end gap-2 text-[32px] font-extrabold leading-none tracking-tight text-coral"
                      : "mt-4 flex items-end gap-2 text-[32px] font-extrabold leading-none tracking-tight text-ink"
                }
              >
                {card.value}
                {card.unit ? (
                  <span
                    className={
                      mint
                        ? "pb-1 text-xs font-bold text-white/80"
                        : "pb-1 text-xs font-bold text-ink-mute"
                    }
                  >
                    {card.unit}
                  </span>
                ) : null}
              </p>
            </div>
          );
        })}
      </div>

      <Card>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-bold tracking-tight text-ink">{t("rev.chart")}</h2>
          <div className="inline-flex rounded-full border border-line bg-porcelain p-1 text-[11px] font-bold">
            {(["day", "week", "month", "year"] as Period[]).map((value) => (
              <button
                key={value}
                type="button"
                onClick={() => setPeriod(value)}
                className={
                  period === value
                    ? "rounded-full bg-ink px-3 py-1.5 text-white"
                    : "rounded-full px-3 py-1.5 text-ink-mute transition hover:text-ink"
                }
              >
                {t(`rev.period.${value}`)}
              </button>
            ))}
          </div>
        </div>
        {api.loading && !api.data ? (
          <p className="flex items-center gap-2 py-8 text-sm text-ink-mute">
            <Spinner /> {t("common.loading")}
          </p>
        ) : (
          <Bars
            data={(api.data?.series ?? []).map((bucket) => ({ label: bucket.label, a: bucket.value }))}
            height={210}
          />
        )}
      </Card>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        <Card className="xl:col-span-8">
          <h2 className="mb-4 text-lg font-bold tracking-tight text-ink">{t("rev.ledger")}</h2>
          {ledger.length === 0 ? (
            <p className="rounded-2xl bg-porcelain px-4 py-5 text-sm text-ink-mute">
              {t("rev.ledgerEmpty")}
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[620px] border-separate border-spacing-y-2 text-sm">
                <thead>
                  <tr className="text-[10px] font-bold uppercase tracking-[0.14em] text-ink-mute">
                    <th className="px-3 pb-1 text-start">{t("common.date")}</th>
                    <th className="px-3 pb-1 text-start">{t("common.patient")}</th>
                    <th className="px-3 pb-1 text-start">{t("rev.type")}</th>
                    <th className="px-3 pb-1 text-start">{t("common.note")}</th>
                    <th className="px-3 pb-1 text-end">{t("common.amount")}</th>
                  </tr>
                </thead>
                <tbody>
                  {ledger.map((payment) => (
                    <tr key={payment.id} className="bg-porcelain/70">
                      <td className="rounded-s-2xl px-3 py-3 text-ink-mute">
                        {fmtDate(payment.date, lang)}
                      </td>
                      <td className="px-3 py-3 font-semibold text-ink">
                        {payment.patient_name ?? "—"}
                      </td>
                      <td className="px-3 py-3">
                        <Pill tone="neutral">{payment.type}</Pill>
                      </td>
                      <td className="max-w-[220px] truncate px-3 py-3 text-ink-mute">
                        {payment.note || "—"}
                      </td>
                      <td className="rounded-e-2xl px-3 py-3 text-end font-extrabold text-mint-deep">
                        +{fmtNumber(payment.amount)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>

        <Card className="xl:col-span-4">
          <h2 className="mb-4 text-lg font-bold tracking-tight text-ink">{t("rev.debts")}</h2>
          {debts.length === 0 ? (
            <p className="rounded-2xl bg-mint-tint px-4 py-5 text-sm font-semibold text-mint-deep">
              {t("rev.debtsEmpty")}
            </p>
          ) : (
            <ul className="space-y-2.5">
              {debts.map((debt) => (
                <li
                  key={debt.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-porcelain px-4 py-3"
                >
                  <span className="min-w-0">
                    <span className="block truncate text-[13px] font-bold text-ink">
                      {debt.full_name}
                    </span>
                    <span className="block text-[11px] text-ink-mute">{debt.phone}</span>
                  </span>
                  <span className="flex items-center gap-2">
                    <span className="text-[13px] font-extrabold text-coral-deep">
                      {fmtMoney(debt.balance, lang)}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setPayTarget({
                          id: debt.id,
                          full_name: debt.full_name,
                          balance: debt.balance,
                        })
                      }
                      className="rounded-full bg-mint-strong px-3 py-1.5 text-[11px] font-bold text-white transition hover:bg-mint-deep"
                    >
                      {t("rev.collect")}
                    </button>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <Modal
        open={pickerOpen}
        onClose={() => setPickerOpen(false)}
        title={t("pm.title")}
        size="sm"
        footer={
          <div className="flex items-center justify-end gap-3">
            <Btn variant="soft" onClick={() => setPickerOpen(false)}>
              {t("common.cancel")}
            </Btn>
            <Btn
              variant="dark"
              disabled={!pickId}
              onClick={() => {
                const patient = (patientsApi.data?.patients ?? []).find(
                  (item) => item.id === Number(pickId),
                );
                if (!patient) return;
                setPickerOpen(false);
                setPickId("");
                setPayTarget({
                  id: patient.id,
                  full_name: patient.full_name,
                  balance: patient.balance,
                });
              }}
            >
              {t("common.save")}
            </Btn>
          </div>
        }
      >
        <Select value={pickId} onChange={(event) => setPickId(event.target.value)}>
          <option value="">{t("wa.pickPatient")}</option>
          {(patientsApi.data?.patients ?? []).map((patient) => (
            <option key={patient.id} value={String(patient.id)}>
              {patient.full_name} — {patient.phone}
            </option>
          ))}
        </Select>
      </Modal>

      <PaymentModal
        open={payTarget !== null}
        patient={payTarget}
        onClose={() => setPayTarget(null)}
        onSaved={() => api.refresh()}
      />
    </div>
  );
}
