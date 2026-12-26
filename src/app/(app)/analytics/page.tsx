"use client";

import { useApi } from "@/lib/client";
import { useLang } from "@/lib/lang-context";
import type { AnalyticsPayload } from "@/lib/types";
import { fmtNumber } from "@/lib/utils";
import { Bars, Card, Donut, Spinner } from "@/components/ui";

export default function AnalyticsPage() {
  const { t, lang } = useLang();
  const api = useApi<AnalyticsPayload>(`/api/analytics?lang=${lang}`);
  const kpis = api.data?.kpis;

  const kpiCards = [
    { label: t("an.patients"), value: fmtNumber(kpis?.patients ?? 0) },
    { label: t("an.newPatients"), value: fmtNumber(kpis?.new_patients_month ?? 0) },
    { label: t("an.sessionsMonth"), value: fmtNumber(kpis?.sessions_month ?? 0) },
    {
      label: t("an.avgRevenue"),
      value: `${fmtNumber(kpis?.avg_revenue ?? 0)} ${t("common.dzd")}`,
    },
    { label: t("an.stockUsage"), value: `${kpis?.stock_usage ?? 0}%` },
  ];

  if (api.loading && !api.data) {
    return (
      <Card className="flex items-center gap-3 text-sm text-ink-mute">
        <Spinner /> {t("common.loading")}
      </Card>
    );
  }

  const procedures = api.data?.procedures ?? [];
  const topProcedures = api.data?.top_procedures ?? [];
  const topMaterials = api.data?.top_materials ?? [];
  const stockByCategory = api.data?.stock_by_category ?? [];

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-[30px] font-extrabold leading-tight tracking-tight text-ink sm:text-[34px]">
          {t("an.title")}
        </h1>
        <p className="mt-1 text-sm text-ink-mute">{t("an.sub")}</p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
        {kpiCards.map((card, index) => (
          <div
            key={card.label}
            className={
              index === 0
                ? "rounded-3xl bg-gradient-to-br from-mint to-mint-strong p-5 text-white shadow-[0_20px_45px_-24px_rgba(45,212,191,0.95)]"
                : "rounded-3xl border border-line/70 bg-white p-5 card-shadow"
            }
          >
            <p
              className={
                index === 0
                  ? "text-[12px] font-semibold text-white/90"
                  : "text-[12px] font-semibold text-ink-soft"
              }
            >
              {card.label}
            </p>
            <p
              className={
                index === 0
                  ? "mt-4 text-[26px] font-extrabold leading-none tracking-tight text-white"
                  : "mt-4 text-[26px] font-extrabold leading-none tracking-tight text-ink"
              }
            >
              {card.value}
            </p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Card>
          <h2 className="mb-4 text-lg font-bold tracking-tight text-ink">{t("an.revenueTrend")}</h2>
          <Bars
            data={(api.data?.revenue_trend ?? []).map((bucket) => ({
              label: bucket.label,
              a: bucket.value,
            }))}
            height={200}
          />
        </Card>

        <Card>
          <h2 className="mb-4 text-lg font-bold tracking-tight text-ink">{t("an.procedures")}</h2>
          {procedures.length === 0 ? (
            <p className="text-sm text-ink-mute">{t("an.noData")}</p>
          ) : (
            <Donut data={procedures.map((item) => ({ label: item.label, value: item.count }))} />
          )}
        </Card>

        <Card>
          <h2 className="mb-4 text-lg font-bold tracking-tight text-ink">
            {t("an.stockByCategory")}
          </h2>
          {stockByCategory.length === 0 ? (
            <p className="text-sm text-ink-mute">{t("an.noData")}</p>
          ) : (
            <Bars
              data={stockByCategory.map((item) => ({ label: item.label, a: item.value }))}
              height={200}
            />
          )}
        </Card>

        <Card>
          <h2 className="mb-4 text-lg font-bold tracking-tight text-ink">{t("an.sessionsByMonth")}</h2>
          <Bars
            data={(api.data?.sessions_by_month ?? []).map((bucket) => ({
              label: bucket.label,
              a: bucket.value,
            }))}
            height={200}
          />
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Card>
          <h2 className="mb-4 text-lg font-bold tracking-tight text-ink">{t("an.topProcedures")}</h2>
          {topProcedures.length === 0 ? (
            <p className="text-sm text-ink-mute">{t("an.noData")}</p>
          ) : (
            <ul className="space-y-2.5">
              {topProcedures.map((item, index) => (
                <li
                  key={item.label}
                  className="flex items-center gap-3 rounded-2xl bg-porcelain px-4 py-3"
                >
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-white text-[12px] font-extrabold text-mint-deep">
                    {index + 1}
                  </span>
                  <span className="min-w-0 flex-1 truncate text-[13px] font-bold text-ink">
                    {item.label}
                  </span>
                  <span className="text-[13px] font-extrabold text-ink-soft">{item.count}</span>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card>
          <h2 className="mb-4 text-lg font-bold tracking-tight text-ink">{t("an.topMaterials")}</h2>
          {topMaterials.length === 0 ? (
            <p className="text-sm text-ink-mute">{t("an.noData")}</p>
          ) : (
            <ul className="space-y-2.5">
              {topMaterials.map((item, index) => (
                <li
                  key={item.label}
                  className="flex items-center gap-3 rounded-2xl bg-porcelain px-4 py-3"
                >
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-white text-[12px] font-extrabold text-mint-deep">
                    {index + 1}
                  </span>
                  <span className="min-w-0 flex-1 truncate text-[13px] font-bold text-ink">
                    {item.label}
                  </span>
                  <span className="text-[13px] font-extrabold text-ink-soft">{item.value}</span>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </div>
  );
}
