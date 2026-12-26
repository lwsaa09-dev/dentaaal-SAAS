"use client";

import { useMemo, useState } from "react";
import { apiSend, useApi } from "@/lib/client";
import { useLang } from "@/lib/lang-context";
import type { StockItem, StockPayload } from "@/lib/types";
import { cn, fmtNumber, relativeTime } from "@/lib/utils";
import { Btn, Card, Icon, Pill, Progress, Spinner } from "@/components/ui";
import { ConsumptionModal, StockItemModal } from "@/components/StockModals";

const ALL = "__all__";

export default function StockPage() {
  const { t, lang } = useLang();
  const api = useApi<StockPayload>("/api/stock");
  const [category, setCategory] = useState<string>(ALL);
  const [receipts, setReceipts] = useState<Record<number, string>>({});
  const [busyId, setBusyId] = useState<number | null>(null);
  const [itemModal, setItemModal] = useState<{ open: boolean; item: StockItem | null }>({
    open: false,
    item: null,
  });
  const [consumptionOpen, setConsumptionOpen] = useState(false);

  const items = api.data?.items ?? [];
  const categories = api.data?.categories ?? [];
  const lowStock = api.data?.lowStock ?? [];
  const movements = api.data?.movements ?? [];
  const kpis = api.data?.kpis;

  const visible = useMemo(() => {
    const all = api.data?.items ?? [];
    return category === ALL ? all : all.filter((item) => item.category === category);
  }, [api.data, category]);

  const act = async (item: StockItem, body: Record<string, unknown>) => {
    setBusyId(item.id);
    try {
      await apiSend(`/api/stock/${item.id}`, "PATCH", body);
      api.refresh();
    } finally {
      setBusyId(null);
    }
  };

  const restock = (item: StockItem, quantity: number) =>
    act(item, { action: "restock", quantity });

  const adjust = (item: StockItem, delta: number) => act(item, { action: "adjust", delta });

  const remove = async (item: StockItem) => {
    if (typeof window !== "undefined" && !window.confirm(t("stock.deleteConfirm"))) return;
    setBusyId(item.id);
    try {
      await apiSend(`/api/stock/${item.id}`, "DELETE");
      api.refresh();
    } finally {
      setBusyId(null);
    }
  };

  const kpiCards = [
    {
      label: t("stock.kpi.items"),
      value: kpis?.items ?? 0,
      sub: t("stock.kpi.categories", { n: kpis?.categories ?? 0 }),
      tone: "mint" as const,
    },
    {
      label: t("stock.kpi.ok"),
      value: kpis?.ok ?? 0,
      sub: t("stock.kpi.okSub"),
      tone: "dark" as const,
    },
    {
      label: t("stock.kpi.low"),
      value: kpis?.low ?? 0,
      sub: t("stock.kpi.lowSub"),
      tone: "coral" as const,
    },
    {
      label: t("stock.kpi.moves"),
      value: kpis?.movements ?? 0,
      sub: t("stock.kpi.movesSub"),
      tone: "dark" as const,
    },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[30px] font-extrabold leading-tight tracking-tight text-ink sm:text-[34px]">
            {t("stock.title")}
          </h1>
          <p className="mt-1 text-sm text-ink-mute">{t("stock.sub")}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Btn
            variant="outline"
            className="px-4 py-2.5 text-[13px]"
            onClick={() => setConsumptionOpen(true)}
          >
            <Icon name="sparkles" className="h-4 w-4 text-mint-deep" />
            {t("stock.consumption")}
          </Btn>
          <Btn variant="dark" onClick={() => setItemModal({ open: true, item: null })}>
            {t("stock.addItem")}
          </Btn>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpiCards.map((card) => {
          const mint = card.tone === "mint";
          return (
            <div
              key={card.label}
              className={cn(
                "rounded-3xl p-5 sm:p-6",
                mint
                  ? "bg-gradient-to-br from-mint to-mint-strong text-white shadow-[0_20px_45px_-24px_rgba(45,212,191,0.95)]"
                  : "border border-line/70 bg-white card-shadow",
              )}
            >
              <p
                className={cn(
                  "text-[13px] font-semibold",
                  mint ? "text-white/90" : "text-ink-soft",
                )}
              >
                {card.label}
              </p>
              <p
                className={cn(
                  "mt-4 text-[34px] font-extrabold leading-none tracking-tight",
                  mint ? "text-white" : card.tone === "coral" ? "text-coral" : "text-ink",
                )}
              >
                {card.value}
              </p>
              <p
                className={cn(
                  "mt-2 text-[11px] font-semibold",
                  mint ? "text-white/80" : "text-ink-mute",
                )}
              >
                {card.sub}
              </p>
            </div>
          );
        })}
      </div>

      {lowStock.length > 0 ? (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-3xl bg-coral-tint px-5 py-4">
          <span className="inline-flex items-center gap-2 text-[13px] font-extrabold text-coral-deep">
            <Icon name="warning" className="h-4 w-4" />
            {t("stock.order")}
          </span>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            {lowStock.map((item) => (
              <span key={item.id} className="text-[13px] font-bold text-coral-deep">
                {item.name} · {item.quantity} {item.unit}
              </span>
            ))}
          </div>
        </div>
      ) : null}

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setCategory(ALL)}
          className={cn(
            "rounded-full px-4 py-2 text-[13px] font-semibold transition",
            category === ALL ? "bg-ink text-white" : "bg-white text-ink-soft hover:bg-porcelain",
          )}
        >
          {t("stock.all")}
        </button>
        {categories.map((value) => (
          <button
            key={value}
            type="button"
            onClick={() => setCategory(value)}
            className={cn(
              "rounded-full px-4 py-2 text-[13px] font-semibold transition",
              category === value ? "bg-ink text-white" : "bg-white text-ink-soft hover:bg-porcelain",
            )}
          >
            {value}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        <div className="xl:col-span-8">
          {api.loading && !api.data ? (
            <Card className="flex items-center gap-3 text-sm text-ink-mute">
              <Spinner /> {t("common.loading")}
            </Card>
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {visible.map((item) => {
                const low = item.quantity <= item.threshold;
                const capacity = Math.max(item.threshold * 3, item.quantity, 1);
                const percent = Math.min(100, (item.quantity / capacity) * 100);
                const busy = busyId === item.id;
                return (
                  <div
                    key={item.id}
                    className="rounded-3xl border border-line/70 bg-white p-5 card-shadow"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-ink-mute">
                        {item.category}
                      </p>
                      <Pill tone={low ? "coral" : "mint"}>
                        {low ? `⚠ ${t("stock.low")}` : `✓ ${t("stock.ok")}`}
                      </Pill>
                    </div>

                    <h3 className="mt-1 text-[15px] font-bold text-ink">{item.name}</h3>

                    <div className="mt-4 flex items-end justify-between gap-3">
                      <p className="flex items-end gap-2 text-[34px] font-extrabold leading-none tracking-tight text-ink">
                        {item.quantity}
                        <span className="pb-0.5 text-xs font-semibold text-ink-mute">{item.unit}</span>
                      </p>
                      <p className="pb-1 text-[11px] font-semibold text-ink-mute">
                        {t("stock.threshold", { n: item.threshold })}
                      </p>
                    </div>

                    <Progress value={percent} tone={low ? "coral" : "mint"} className="mt-3" />

                    <div className="mt-4 flex flex-wrap items-center gap-2">
                      {[20, 40, 80].map((step) => (
                        <button
                          key={step}
                          type="button"
                          disabled={busy}
                          onClick={() => restock(item, step)}
                          className="rounded-full bg-mint-tint px-3 py-1.5 text-[11px] font-bold text-mint-deep transition hover:bg-mint/30 disabled:opacity-50"
                        >
                          +{step}
                        </button>
                      ))}
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => adjust(item, -1)}
                        title={t("stock.kpi.movesSub")}
                        className="rounded-full bg-porcelain px-3 py-1.5 text-[11px] font-bold text-ink-mute transition hover:bg-sand-deep disabled:opacity-50"
                      >
                        —
                      </button>
                      <span className="ms-auto flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => setItemModal({ open: true, item })}
                          className="grid h-8 w-8 place-items-center rounded-full bg-porcelain text-ink-soft transition hover:bg-sand-deep"
                          title={t("common.edit")}
                        >
                          <Icon name="pencil" className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => remove(item)}
                          className="grid h-8 w-8 place-items-center rounded-full bg-porcelain text-coral-deep transition hover:bg-coral-tint"
                          title={t("common.delete")}
                        >
                          <Icon name="trash" className="h-3.5 w-3.5" />
                        </button>
                      </span>
                    </div>

                    <div className="mt-4 flex items-center gap-2">
                      <input
                        value={receipts[item.id] ?? ""}
                        onChange={(event) =>
                          setReceipts((previous) => ({
                            ...previous,
                            [item.id]: event.target.value.replace(/[^\d]/g, ""),
                          }))
                        }
                        placeholder={t("stock.received")}
                        inputMode="numeric"
                        className="min-w-0 flex-1 rounded-full border border-line bg-porcelain px-4 py-2.5 text-[13px] text-ink outline-none transition focus:border-mint-strong focus:bg-white focus:ring-2 focus:ring-mint/25"
                      />
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => {
                          const value = Number(receipts[item.id] ?? "0");
                          if (!value) return;
                          void restock(item, value).then(() =>
                            setReceipts((previous) => ({ ...previous, [item.id]: "" })),
                          );
                        }}
                        className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-ink px-4 py-2.5 text-[13px] font-bold text-white transition hover:bg-ink/90 disabled:opacity-50"
                      >
                        <Icon name="box" className="h-4 w-4" />
                        {t("stock.add")}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="xl:col-span-4">
          <Card>
            <h2 className="mb-4 text-lg font-bold tracking-tight text-ink">
              {t("stock.moves.title")}
            </h2>
            {movements.length === 0 ? (
              <p className="rounded-2xl bg-porcelain px-4 py-5 text-sm text-ink-mute">
                {t("stock.moves.empty")}
              </p>
            ) : (
              <ul className="space-y-3">
                {movements.slice(0, 10).map((movement) => {
                  const positive = movement.delta > 0;
                  return (
                    <li key={movement.id} className="flex items-start gap-3">
                      <span
                        className={cn(
                          "grid h-9 w-9 shrink-0 place-items-center rounded-full",
                          positive ? "bg-mint-tint text-mint-deep" : "bg-coral-tint text-coral-deep",
                        )}
                      >
                        <Icon
                          name={positive ? "arrowUp" : "arrowDown"}
                          className="h-4 w-4"
                          strokeWidth={2}
                        />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[13px] font-bold text-ink">
                          {movement.item_name}
                        </span>
                        <span className="block truncate text-[11px] text-ink-mute">
                          {movement.reason} · {relativeTime(movement.created_at, lang)}
                        </span>
                      </span>
                      <span
                        className={cn(
                          "shrink-0 text-[13px] font-extrabold",
                          positive ? "text-mint-deep" : "text-coral-deep",
                        )}
                      >
                        {positive ? "+" : ""}
                        {movement.delta}
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}
          </Card>
        </div>
      </div>

      <StockItemModal
        open={itemModal.open}
        item={itemModal.item}
        categories={categories}
        onClose={() => setItemModal({ open: false, item: null })}
        onSaved={() => api.refresh()}
      />

      <ConsumptionModal
        open={consumptionOpen}
        onClose={() => setConsumptionOpen(false)}
        onSaved={() => api.refresh()}
      />
    </div>
  );
}
