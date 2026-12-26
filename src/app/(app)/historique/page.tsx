"use client";

import { useState } from "react";
import { useApi } from "@/lib/client";
import { useLang } from "@/lib/lang-context";
import type { ActivityLog } from "@/lib/types";
import { cn, relativeTime } from "@/lib/utils";
import { Card, Icon, Pill, Spinner } from "@/components/ui";

const FILTERS = ["all", "patients", "sessions", "payments", "stock", "messages"] as const;
type Filter = (typeof FILTERS)[number];

const ICONS: Record<string, string> = {
  patient: "users",
  session: "tooth",
  tooth: "tooth",
  payment: "wallet",
  stock: "box",
  message: "chat",
};

const TONES: Record<string, "neutral" | "mint" | "amber" | "blue"> = {
  patient: "neutral",
  session: "mint",
  tooth: "mint",
  payment: "mint",
  stock: "amber",
  message: "blue",
};

const BADGES: Record<string, string> = {
  patient: "hist.patients",
  session: "hist.sessions",
  tooth: "hist.sessions",
  payment: "hist.payments",
  stock: "hist.stock",
  message: "hist.messages",
};

export default function HistoriquePage() {
  const { t, lang } = useLang();
  const [filter, setFilter] = useState<Filter>("all");
  const api = useApi<{ items: ActivityLog[] }>(`/api/history?type=${filter}&limit=150`);
  const items = api.data?.items ?? [];

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-[30px] font-extrabold leading-tight tracking-tight text-ink sm:text-[34px]">
          {t("hist.title")}
        </h1>
        <p className="mt-1 text-sm text-ink-mute">{t("hist.sub")}</p>
      </div>

      <div className="flex flex-wrap gap-2">
        {FILTERS.map((value) => (
          <button
            key={value}
            type="button"
            onClick={() => setFilter(value)}
            className={cn(
              "rounded-full px-4 py-2 text-[13px] font-semibold transition",
              filter === value ? "bg-ink text-white" : "bg-white text-ink-soft hover:bg-porcelain",
            )}
          >
            {t(`hist.${value}`)}
          </button>
        ))}
      </div>

      <Card>
        {api.loading && !api.data ? (
          <p className="flex items-center gap-2 text-sm text-ink-mute">
            <Spinner /> {t("common.loading")}
          </p>
        ) : items.length === 0 ? (
          <p className="rounded-2xl bg-porcelain px-4 py-6 text-sm text-ink-mute">
            {t("hist.empty")}
          </p>
        ) : (
          <ul className="space-y-2.5">
            {items.map((item) => (
              <li key={item.id} className="flex items-start gap-3 rounded-2xl bg-porcelain px-4 py-3">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-white text-ink-soft">
                  <Icon name={ICONS[item.type] ?? "clock"} className="h-4 w-4" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[13px] font-semibold text-ink">{item.description}</span>
                  <span className="mt-1 block text-[11px] text-ink-mute">
                    {relativeTime(item.created_at, lang)}
                  </span>
                </span>
                <Pill tone={TONES[item.type] ?? "neutral"} className="shrink-0">
                  {t(BADGES[item.type] ?? "hist.all")}
                </Pill>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
