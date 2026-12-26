import { query, queryOne } from "@/db";
import { fail, logActivity, num, ok, str, withDb } from "@/lib/server";
import { getStockItem, loadStock } from "@/lib/stock-server";
import type { NextRequest } from "next/server";

export const dynamic = "force-dynamic";

export async function GET() {
  return withDb(async () => ok(await loadStock()));
}

export async function POST(request: NextRequest) {
  return withDb(async () => {
    const body = (await request.json()) as Record<string, unknown>;
    const name = str(body.name).trim();
    const category = str(body.category).trim();
    if (name.length < 2) return fail("Le nom de l'article est obligatoire.", 422);
    if (category.length < 2) return fail("La catégorie est obligatoire.", 422);

    const duplicate = await queryOne<{ id: number }>(
      `SELECT id FROM stock_items WHERE lower(name) = lower($1)`,
      [name],
    );
    if (duplicate) return fail("Un article porte déjà ce nom.", 409);

    const quantity = Math.max(0, Math.round(num(body.quantity)));
    const threshold = Math.max(0, Math.round(num(body.threshold, 5)));
    const unit = str(body.unit).trim() || "unités";

    const created = await queryOne<{ id: number }>(
      `INSERT INTO stock_items (name, category, unit, quantity, threshold, is_custom)
       VALUES ($1, $2, $3, $4, $5, true)
       RETURNING id`,
      [name, category, unit, quantity, threshold],
    );

    const id = num(created?.id);
    if (quantity > 0) {
      await query(
        `INSERT INTO stock_movements (stock_item_id, delta, type, reason)
         VALUES ($1, $2, 'in', 'Stock initial')`,
        [id, quantity],
      );
    }

    await logActivity("stock", `Article ajouté au stock : ${name} (${category})`);
    const item = await getStockItem(id);
    return ok({ item }, 201);
  });
}
