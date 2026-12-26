import { query } from "@/db";
import { PROCEDURES, seedConsumption } from "@/db/schema";
import { fail, logActivity, num, ok, str, withDb } from "@/lib/server";
import { listStockItems } from "@/lib/stock-server";
import type { ConsumptionPayload, ConsumptionRow } from "@/lib/types";
import type { NextRequest } from "next/server";

export const dynamic = "force-dynamic";

async function loadConsumption(): Promise<ConsumptionPayload> {
  const [items, rows] = await Promise.all([
    listStockItems(),
    query<Record<string, unknown>>(
      `SELECT procedure, stock_item_id, quantity FROM treatment_consumption
       ORDER BY procedure ASC, id ASC`,
    ),
  ]);

  const byId = new Map(items.map((item) => [item.id, item]));
  const mapping: Record<string, ConsumptionRow[]> = {};

  for (const row of rows) {
    const procedure = str(row.procedure);
    const itemId = num(row.stock_item_id);
    const item = byId.get(itemId);
    if (!item) continue;
    if (!mapping[procedure]) mapping[procedure] = [];
    mapping[procedure].push({
      stock_item_id: itemId,
      quantity: num(row.quantity),
      name: item.name,
      unit: item.unit,
    });
  }

  const known = new Set<string>(PROCEDURES);
  const extras = Object.keys(mapping)
    .filter((procedure) => !known.has(procedure))
    .sort((a, b) => a.localeCompare(b));

  return { procedures: [...PROCEDURES, ...extras], items, mapping };
}

export async function GET() {
  return withDb(async () => ok(await loadConsumption()));
}

export async function PUT(request: NextRequest) {
  return withDb(async () => {
    const body = (await request.json()) as Record<string, unknown>;

    if (body.reset === true) {
      await query(`DELETE FROM treatment_consumption`);
      await seedConsumption();
      await logActivity("stock", "Consommation par soin réinitialisée aux valeurs par défaut");
      return ok(await loadConsumption());
    }

    const rawMapping = body.mapping;
    if (!rawMapping || typeof rawMapping !== "object") {
      return fail("Mapping invalide.", 422);
    }

    const items = await listStockItems();
    const validIds = new Set(items.map((item) => item.id));
    const entries = Object.entries(rawMapping as Record<string, unknown>);
    let saved = 0;

    for (const [procedure, value] of entries) {
      const name = procedure.trim();
      if (name.length < 2) continue;
      const rows = Array.isArray(value) ? value : [];

      await query(`DELETE FROM treatment_consumption WHERE procedure = $1`, [name]);

      const merged = new Map<number, number>();
      for (const row of rows) {
        const record = row as Record<string, unknown>;
        const itemId = num(record.stock_item_id);
        const quantity = Math.round(num(record.quantity));
        if (!validIds.has(itemId) || quantity <= 0) continue;
        merged.set(itemId, (merged.get(itemId) ?? 0) + quantity);
      }

      for (const [itemId, quantity] of merged) {
        await query(
          `INSERT INTO treatment_consumption (procedure, stock_item_id, quantity)
           VALUES ($1, $2, $3)
           ON CONFLICT (procedure, stock_item_id) DO UPDATE SET quantity = EXCLUDED.quantity`,
          [name, itemId, quantity],
        );
        saved += 1;
      }
    }

    await logActivity(
      "stock",
      `Consommation par soin mise à jour (${entries.length} procédures, ${saved} lignes)`,
    );

    return ok(await loadConsumption());
  });
}
