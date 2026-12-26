"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useApi } from "@/lib/client";
import { useLang } from "@/lib/lang-context";
import type { DashboardPayload } from "@/lib/types";
import { fmtDate, fmtNumber, relativeTime } from "@/lib/utils";
import { Bars, Btn, Card, EmptyState, Icon, Pill, Progress, Spinner } from "@/components/ui";
import PatientFormModal from "@/components/PatientFormModal";

type Period = "day" | "week" | "month";

export default function DashboardPage() {
  const { t, lang } = useLang();
  const router = useRouter();
  const [period, setPeriod] = useState<Period>("month");
  const [mounted, setMounted] = useState(false);
  const [formOpen, setFormOpen] = useState(false);
  const { data, loading, refresh } = useApi<DashboardPayload>(
    `/api/dashboard?period=${period}&lang=${lang}`,
  );

  useEffect(() => setMounted(true), []);

  const kpis = data?.kpis;
  const todayLabel = mounted ? fmtDate(new Date().toISOString(), lang) : "";

  const statusMeta: Record<string, { label: string; tone: "mint" | "amber" | "blue" }> = {
    done: { label: t("dash.statusDone"), tone: "mint" },
    pending: { label: t("dash.statusPending"), tone: "amber" },
    partial: { label: t("dash.statusPartial"), tone: "blue" },
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[30px] font-extrabold leading-tight tracking-tight text-ink sm:text-[36px]">
            {t("dash.greeting")}
          </h1>
          <p className="mt-1 text-sm text-ink-mute">
            {t("dash.subtitle")}
            {todayLabel ? ` · ${todayLabel}` : ""}
          </p>
        </div>
        <div className="inline-flex rounded-full border border-line bg-white p-1 text-xs font-bold card-shadow">
          {(["day", "week", "month"] as Period[]).map((value) => (
            <button
              key={value}
              type="button"
              onClick={() => setPeriod(value)}
              className={
                period === value
                  ? "rounded-full bg-ink px-4 py-2 text-white"
                  : "rounded-full px-4 py-2 text-ink-mute transition hover:text-ink"
              }
            >
              {t(`dash.period.${value}`)}
            </button>
          ))}
        </div>
      </div>

      {loading && !data ? (
        <Card className="flex items-center gap-3 text-sm text-ink-mute">
          <Spinner /> {t("common.loading")}
        </Card>
      ) : null}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* ---------------------------- reste à encaisser --------------------------- */}
        <Card className="flex flex-col lg:col-span-4 lg:row-span-2">
          <div className="flex items-center gap-2 text-sm font-semibold text-ink-soft">
            <Icon name="wallet" className="h-4.5 w-4.5 text-ink-mute" />
            {t("dash.outstanding")}
          </div>
          <p className="mt-4 flex items-end gap-2">
            <span className="text-[42px] font-extrabold leading-none tracking-tight text-ink">
              {fmtNumber(kpis?.outstanding ?? 0)}
            </span>
            <span className="pb-1 text-sm font-bold text-ink-mute">{t("common.dzd")}</span>
          </p>
          <span className="mt-3 inline-flex w-fit rounded-full bg-amber-tint px-3 py-1.5 text-[11px] font-bold text-amber-deep">
            {t("dash.recordsCount", { n: kpis?.records ?? 0 })}
          </span>

          <div className="mt-8">
            <div className="flex items-center justify-between text-[13px] font-semibold text-ink-soft">
              <span>{t("dash.recovery")}</span>
              <span>{kpis?.recovery ?? 0}%</span>
            </div>
            <Progress className="mt-2" value={kpis?.recovery ?? 0} />
            <div className="mt-2 flex items-center justify-between text-[11px] font-semibold text-ink-mute">
              <span>{t("dash.collected", { x: fmtNumber(kpis?.collected ?? 0) })}</span>
              <span>{t("dash.billed", { y: fmtNumber(kpis?.billed ?? 0) })}</span>
            </div>
          </div>

          <div className="mt-auto space-y-2.5 pt-8">
            <Btn variant="dark" className="w-full" onClick={() => setFormOpen(true)}>
              {t("dash.newPatient")}
            </Btn>
            <Btn variant="outline" className="w-full" onClick={() => router.push("/whatsapp")}>
              {t("dash.viewReminders")}
            </Btn>
          </div>
        </Card>

        {/* ------------------------------- revenus -------------------------------- */}
        <div className="rounded-3xl bg-gradient-to-br from-mint to-mint-strong p-5 text-white shadow-[0_20px_45px_-24px_rgba(45,212,191,0.95)] sm:p-6 lg:col-span-2">
          <div className="flex items-start justify-between gap-2">
            <p className="text-[13px] font-semibold leading-tight">{t("dash.revenue")}</p>
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-white/20">
              <Icon name="arrowUp" className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-5 text-[32px] font-extrabold leading-none tracking-tight">
            {fmtNumber(kpis?.collected_30d ?? 0)}
          </p>
          <p className="mt-1 text-[13px] font-bold text-white/80">{t("common.dzd")}</p>
          <span className="mt-4 inline-flex rounded-full bg-white/20 px-3 py-1.5 text-[11px] font-bold">
            {t("dash.last30")}
          </span>
        </div>

        {/* ---------------------------- patients actifs ---------------------------- */}
        <Card className="lg:col-span-2">
          <div className="flex items-start justify-between gap-2">
            <p className="text-[13px] font-semibold leading-tight text-ink-soft">
              {t("dash.activePatients")}
            </p>
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-porcelain text-ink-soft">
              <Icon name="users" className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-5 text-[32px] font-extrabold leading-none tracking-tight text-ink">
            {kpis?.active_patients ?? 0}
          </p>
          <span className="mt-4 inline-flex rounded-full bg-porcelain px-3 py-1.5 text-[11px] font-bold text-ink-mute">
            {t("dash.patientsSub")}
          </span>
        </Card>

        {/* --------------------------------- chart --------------------------------- */}
        <Card className="lg:col-span-4 lg:row-span-2">
          <h2 className="text-lg font-bold tracking-tight text-ink">{t("dash.chartTitle")}</h2>
          <p className="mt-1 text-[13px] text-ink-mute">{t("dash.chartSub")}</p>
          <div className="mt-5">
            <Bars
              data={(data?.series ?? []).map((bucket) => ({
                label: bucket.label,
                a: bucket.collected,
                b: bucket.profit,
              }))}
              height={230}
              legend={{ a: t("dash.legendCollected"), b: t("dash.legendProfit") }}
            />
          </div>
        </Card>

        {/* ------------------------------- rappels --------------------------------- */}
        <Card className="lg:col-span-2">
          <div className="flex items-start justify-between gap-2">
            <p className="text-[13px] font-semibold leading-tight text-ink-soft">
              {t("dash.pendingReminders")}
            </p>
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-porcelain text-ink-soft">
              <Icon name="chat" className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-5 text-[32px] font-extrabold leading-none tracking-tight text-ink">
            {kpis?.pending_reminders ?? 0}
          </p>
          <span className="mt-4 inline-flex rounded-full bg-porcelain px-3 py-1.5 text-[11px] font-bold text-ink-mute">
            {t("dash.messagesToSend")}
          </span>
        </Card>

        {/* ------------------------------ alertes stock ---------------------------- */}
        <Card className="lg:col-span-2">
          <div className="flex items-start justify-between gap-2">
            <p className="text-[13px] font-semibold leading-tight text-ink-soft">
              {t("dash.lowStock")}
            </p>
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-porcelain text-ink-soft">
              <Icon name="box" className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-5 text-[32px] font-extrabold leading-none tracking-tight text-ink">
            {kpis?.low_stock ?? 0}
          </p>
          <span
            className={
              (kpis?.low_stock ?? 0) > 0
                ? "mt-4 inline-flex rounded-full bg-coral-tint px-3 py-1.5 text-[11px] font-bold text-coral-deep"
                : "mt-4 inline-flex rounded-full bg-mint-tint px-3 py-1.5 text-[11px] font-bold text-mint-deep"
            }
          >
            {(kpis?.low_stock ?? 0) > 0 ? t("stock.kpi.lowSub") : t("dash.stockOk")}
          </span>
        </Card>
      </div>

      {/* ---------------------------- activités récentes --------------------------- */}
      <Card>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-bold tracking-tight text-ink">{t("dash.recent")}</h2>
          <Btn variant="ghost" className="px-3 py-1.5 text-xs" onClick={() => router.push("/historique")}>
            {t("hist.title")}
          </Btn>
        </div>

        {(data?.recent ?? []).length === 0 ? (
          <EmptyState title={t("dash.recentEmpty")} icon="clock" />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[540px] border-separate border-spacing-y-2 text-start text-sm">
              <thead>
                <tr className="text-[10px] font-bold uppercase tracking-[0.14em] text-ink-mute">
                  <th className="px-3 pb-1 text-start">{t("dash.colActivity")}</th>
                  <th className="px-3 pb-1 text-start">{t("dash.colDate")}</th>
                  <th className="px-3 pb-1 text-end">{t("dash.colStatus")}</th>
                </tr>
              </thead>
              <tbody>
                {(data?.recent ?? []).map((item) => {
                  const meta = statusMeta[item.status] ?? statusMeta.done;
                  return (
                    <tr key={item.id} className="bg-porcelain/70">
                      <td className="rounded-s-2xl px-3 py-3 font-semibold text-ink">
                        {item.description}
                      </td>
                      <td className="px-3 py-3 text-ink-mute">
                        {relativeTime(item.created_at, lang)}
                      </td>
                      <td className="rounded-e-2xl px-3 py-3 text-end">
                        <Pill tone={meta.tone}>{meta.label}</Pill>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <PatientFormModal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        onSaved={() => refresh()}
      />
    </div>
  );
}
