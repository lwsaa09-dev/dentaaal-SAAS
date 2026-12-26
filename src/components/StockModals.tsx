"use client";

import { useEffect, useMemo, useState } from "react";
import { apiSend, useApi } from "@/lib/client";
import { useLang } from "@/lib/lang-context";
import type { ConsumptionPayload, StockItem } from "@/lib/types";
import { Btn, Field, Icon, Input, Modal, Select, Spinner } from "@/components/ui";

const NEW_CATEGORY = "__new__";

export function StockItemModal({
  open,
  item,
  categories,
  onClose,
  onSaved,
}: {
  open: boolean;
  item: StockItem | null;
  categories: string[];
  onClose: () => void;
  onSaved: () => void;
}) {
  const { t } = useLang();
  const [name, setName] = useState("");
  const [category, setCategory] = useState(NEW_CATEGORY);
  const [newCategory, setNewCategory] = useState("");
  const [unit, setUnit] = useState("unités");
  const [quantity, setQuantity] = useState("");
  const [threshold, setThreshold] = useState("5");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (item) {
      setName(item.name);
      setCategory(item.category);
      setNewCategory("");
      setUnit(item.unit);
      setQuantity(String(item.quantity));
      setThreshold(String(item.threshold));
    } else {
      setName("");
      setCategory(categories[0] ?? NEW_CATEGORY);
      setNewCategory("");
      setUnit("unités");
      setQuantity("");
      setThreshold("5");
    }
    setError(null);
    setBusy(false);
  }, [open, item, categories]);

  const submit = async () => {
    const finalCategory = category === NEW_CATEGORY ? newCategory.trim() : category;
    if (name.trim().length < 2 || finalCategory.length < 2) {
      setError(t("stock.itemModal.error"));
      return;
    }
    setBusy(true);
    setError(null);
    try {
      if (item) {
        await apiSend(`/api/stock/${item.id}`, "PATCH", {
          action: "update",
          name: name.trim(),
          category: finalCategory,
          unit: unit.trim() || "unités",
          threshold: Number(threshold) || 0,
        });
      } else {
        await apiSend("/api/stock", "POST", {
          name: name.trim(),
          category: finalCategory,
          unit: unit.trim() || "unités",
          quantity: Number(quantity) || 0,
          threshold: Number(threshold) || 0,
        });
      }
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
      title={item ? t("stock.itemModal.editTitle") : t("stock.itemModal.title")}
      size="sm"
      footer={
        <div className="flex items-center justify-end gap-3">
          <Btn variant="soft" onClick={onClose}>
            {t("common.cancel")}
          </Btn>
          <Btn variant="dark" onClick={submit} disabled={busy}>
            {busy ? <Spinner /> : null}
            {item ? t("common.save") : t("stock.itemModal.create")}
          </Btn>
        </div>
      }
    >
      <div className="space-y-4">
        <Field label={t("stock.itemModal.name")}>
          <Input value={name} onChange={(event) => setName(event.target.value)} placeholder="Composite A2" />
        </Field>

        <Field label={t("stock.itemModal.category")}>
          <Select value={category} onChange={(event) => setCategory(event.target.value)}>
            {categories.map((value) => (
              <option key={value} value={value}>
                {value}
              </option>
            ))}
            <option value={NEW_CATEGORY}>{t("stock.itemModal.newCategory")}</option>
          </Select>
        </Field>

        {category === NEW_CATEGORY ? (
          <Field label={t("stock.itemModal.newCategory")}>
            <Input
              value={newCategory}
              onChange={(event) => setNewCategory(event.target.value)}
              placeholder={t("stock.itemModal.newCategoryPh")}
            />
          </Field>
        ) : null}

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={t("stock.itemModal.unit")}>
            <Input value={unit} onChange={(event) => setUnit(event.target.value)} placeholder="unités" />
          </Field>
          <Field label={t("stock.itemModal.threshold")}>
            <Input
              value={threshold}
              onChange={(event) => setThreshold(event.target.value.replace(/[^\d]/g, ""))}
              inputMode="numeric"
            />
          </Field>
        </div>

        {!item ? (
          <Field label={t("stock.itemModal.initial")}>
            <Input
              value={quantity}
              onChange={(event) => setQuantity(event.target.value.replace(/[^\d]/g, ""))}
              inputMode="numeric"
              placeholder="0"
            />
          </Field>
        ) : null}

        {error ? (
          <p className="rounded-2xl bg-coral-tint px-4 py-3 text-sm font-semibold text-coral-deep">
            {error}
          </p>
        ) : null}
      </div>
    </Modal>
  );
}

type MappingDraft = Record<string, { stock_item_id: number; quantity: number }[]>;

export function ConsumptionModal({
  open,
  onClose,
  onSaved,
}: {
  open: boolean;
  onClose: () => void;
  onSaved: () => void;
}) {
  const { t } = useLang();
  const api = useApi<ConsumptionPayload>(open ? "/api/consumption" : null);
  const [draft, setDraft] = useState<MappingDraft>({});
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open || !api.data) return;
    const next: MappingDraft = {};
    for (const procedure of api.data.procedures) {
      next[procedure] = (api.data.mapping[procedure] ?? []).map((row) => ({
        stock_item_id: row.stock_item_id,
        quantity: row.quantity,
      }));
    }
    setDraft(next);
    setMessage(null);
    setError(null);
  }, [open, api.data]);

  const items = useMemo(() => api.data?.items ?? [], [api.data]);

  const updateRow = (
    procedure: string,
    index: number,
    patch: Partial<{ stock_item_id: number; quantity: number }>,
  ) => {
    setDraft((previous) => {
      const rows = [...(previous[procedure] ?? [])];
      const current = rows[index];
      if (!current) return previous;
      rows[index] = { ...current, ...patch };
      return { ...previous, [procedure]: rows };
    });
  };

  const addRow = (procedure: string) => {
    const fallback = items[0]?.id ?? 0;
    setDraft((previous) => ({
      ...previous,
      [procedure]: [...(previous[procedure] ?? []), { stock_item_id: fallback, quantity: 1 }],
    }));
  };

  const removeRow = (procedure: string, index: number) => {
    setDraft((previous) => ({
      ...previous,
      [procedure]: (previous[procedure] ?? []).filter((_, position) => position !== index),
    }));
  };

  const save = async (reset = false) => {
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      await apiSend<ConsumptionPayload>("/api/consumption", "PUT", reset ? { reset: true } : { mapping: draft });
      setMessage(t("consumption.saved"));
      api.refresh();
      onSaved();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : t("common.error"));
    } finally {
      setBusy(false);
    }
  };

  const procedures = api.data?.procedures ?? [];

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={t("consumption.title")}
      subtitle={t("consumption.sub")}
      size="lg"
      footer={
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Btn variant="ghost" className="px-4 py-2 text-xs" onClick={() => save(true)} disabled={busy}>
            {t("consumption.reset")}
          </Btn>
          <div className="flex items-center gap-3">
            <span className="text-[12px] font-semibold text-mint-deep">{message ?? ""}</span>
            <Btn variant="dark" onClick={() => save(false)} disabled={busy}>
              {busy ? <Spinner /> : null}
              {t("consumption.save")}
            </Btn>
          </div>
        </div>
      }
    >
      {api.loading && !api.data ? (
        <p className="flex items-center gap-2 text-sm text-ink-mute">
          <Spinner /> {t("common.loading")}
        </p>
      ) : (
        <div className="space-y-4">
          {procedures.map((procedure) => {
            const rows = draft[procedure] ?? [];
            return (
              <div key={procedure} className="rounded-3xl bg-porcelain p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-[14px] font-extrabold text-ink">{procedure}</p>
                  <Btn
                    variant="outline"
                    className="px-3 py-1.5 text-[11px]"
                    onClick={() => addRow(procedure)}
                  >
                    {t("consumption.addRow")}
                  </Btn>
                </div>

                {rows.length === 0 ? (
                  <p className="mt-2 text-[12px] text-ink-mute">{t("consumption.empty")}</p>
                ) : (
                  <div className="mt-3 space-y-2">
                    {rows.map((row, index) => (
                      <div key={`${procedure}-${index}`} className="flex flex-wrap items-center gap-2">
                        <Select
                          value={String(row.stock_item_id)}
                          onChange={(event) =>
                            updateRow(procedure, index, { stock_item_id: Number(event.target.value) })
                          }
                          className="min-w-0 flex-1 py-2.5 text-[13px]"
                        >
                          {items.map((item) => (
                            <option key={item.id} value={item.id}>
                              {item.name} ({item.unit})
                            </option>
                          ))}
                        </Select>
                        <Input
                          value={String(row.quantity)}
                          onChange={(event) =>
                            updateRow(procedure, index, {
                              quantity: Math.max(0, Number(event.target.value.replace(/[^\d]/g, "")) || 0),
                            })
                          }
                          inputMode="numeric"
                          className="w-20 py-2.5 text-center text-[13px]"
                          aria-label={t("consumption.qty")}
                        />
                        <button
                          type="button"
                          onClick={() => removeRow(procedure, index)}
                          className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-white text-coral-deep transition hover:bg-coral-tint"
                          aria-label={t("common.delete")}
                        >
                          <Icon name="close" className="h-4 w-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}

          {error ? (
            <p className="rounded-2xl bg-coral-tint px-4 py-3 text-sm font-semibold text-coral-deep">
              {error}
            </p>
          ) : null}
        </div>
      )}
    </Modal>
  );
}
