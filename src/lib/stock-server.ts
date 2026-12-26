import { query, queryOne } from "@/db";
import { isoDateTime, num, str } from "./server";
import type { StockItem, StockMovement, StockPayload } from "./types";

export function mapStockItem(row: Record<string, unknown>): StockItem {
  return {
    id: num(row.id),
    name: str(row.name),
    category: str(row.category, "Divers"),
    unit: str(row.unit, "unités"),
    quantity: num(row.quantity),
    threshold: num(row.threshold),
    is_custom: Boolean(row.is_custom),
  };
}

export function mapMovement(row: Record<string, unknown>): StockMovement {
  const type = str(row.type, "in");
  return {
    id: num(row.id),
    stock_item_id: num(row.stock_item_id),
    item_name: str(row.item_name),
    unit: str(row.unit, "unités"),
    delta: num(row.delta),
    type: type === "out" || type === "auto" ? type : "in",
    reason: str(row.reason),
    created_at: isoDateTime(row.created_at),
  };
}

export async function listStockItems(): Promise<StockItem[]> {
  const rows = await query<Record<string, unknown>>(
    `SELECT id, name, category, unit, quantity, threshold, is_custom
     FROM stock_items ORDER BY category ASC, name ASC`,
  );
  return rows.map(mapStockItem);
}

export async function listMovements(limit = 40): Promise<StockMovement[]> {
  const rows = await query<Record<string, unknown>>(
    `SELECT m.id, m.stock_item_id, m.delta, m.type, m.reason, m.created_at,
            si.name AS item_name, si.unit
     FROM stock_movements m
     JOIN stock_items si ON si.id = m.stock_item_id
     ORDER BY m.created_at DESC, m.id DESC
     LIMIT $1`,
    [Math.max(1, Math.min(limit, 300))],
  );
  return rows.map(mapMovement);
}

export async function loadStock(): Promise<StockPayload> {
  const items = await listStockItems();
  const categories = Array.from(new Set(items.map((item) => item.category)));
  const lowStock = items.filter((item) => item.quantity <= item.threshold);
  const ok = items.length - lowStock.length;

  const [movementRows, recentCount, movements] = await Promise.all([
    listMovements(12),
    queryOne<{ count: number }>(
      `SELECT COUNT(*)::int AS count FROM stock_movements
       WHERE created_at > now() - interval '30 days'`,
    ),
    listMovements(12),
  ]);

  return {
    items,
    categories,
    kpis: {
      items: items.length,
      categories: categories.length,
      ok,
      low: lowStock.length,
      movements: num(recentCount?.count),
    },
    lowStock,
    movements: movementRows.length > 0 ? movementRows : movements,
  };
}

export async function getStockItem(id: number): Promise<StockItem | null> {
  const row = await queryOne<Record<string, unknown>>(
    `SELECT id, name, category, unit, quantity, threshold, is_custom FROM stock_items WHERE id = $1`,
    [id],
  );
  return row ? mapStockItem(row) : null;
}
