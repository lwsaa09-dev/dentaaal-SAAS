import { query, queryOne } from "@/db";
import { fail, logActivity, num, ok, str, withDb } from "@/lib/server";
import { getStockItem } from "@/lib/stock-server";
import type { NextRequest } from "next/server";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

export async function PATCH(request: NextRequest, ctx: Ctx) {
  return withDb(async () => {
    const { id } = await ctx.params;
    const itemId = Number(id);
    if (!Number.isFinite(itemId)) return fail("Identifiant invalide.", 400);

    const existing = await getStockItem(itemId);
    if (!existing) return fail("Article introuvable.", 404);

    const body = (await request.json()) as Record<string, unknown>;
    const action = str(body.action, "restock");

    if (action === "restock") {
      const quantity = Math.round(num(body.quantity));
      if (quantity <= 0) return fail("Quantité invalide.", 422);
      await query(`UPDATE stock_items SET quantity = quantity + $1 WHERE id = $2`, [
        quantity,
        itemId,
      ]);
      await query(
        `INSERT INTO stock_movements (stock_item_id, delta, type, reason)
         VALUES ($1, $2, 'in', 'Réapprovisionnement')`,
        [itemId, quantity],
      );
      await logActivity(
        "stock",
        `Réapprovisionnement : +${quantity} ${existing.unit} — ${existing.name}`,
      );
    } else if (action === "adjust") {
      const delta = Math.round(num(body.delta));
      if (delta === 0) return fail("Ajustement nul.", 422);
      await query(
        `UPDATE stock_items SET quantity = GREATEST(quantity + $1, 0) WHERE id = $2`,
        [delta, itemId],
      );
      await query(
        `INSERT INTO stock_movements (stock_item_id, delta, type, reason)
         VALUES ($1, $2, $3, $4)`,
        [itemId, delta, delta > 0 ? "in" : "out", delta > 0 ? "Ajustement manuel" : "Sortie manuelle"],
      );
      await logActivity(
        "stock",
        `Ajustement manuel : ${delta > 0 ? "+" : ""}${delta} ${existing.unit} — ${existing.name}`,
      );
    } else if (action === "update") {
      const name = "name" in body ? str(body.name).trim() : existing.name;
      const category = "category" in body ? str(body.category).trim() : existing.category;
      const unit = "unit" in body ? str(body.unit).trim() || existing.unit : existing.unit;
      const threshold =
        "threshold" in body ? Math.max(0, Math.round(num(body.threshold))) : existing.threshold;
      if (name.length < 2) return fail("Le nom est obligatoire.", 422);
      if (category.length < 2) return fail("La catégorie est obligatoire.", 422);

      const duplicate = await queryOne<{ id: number }>(
        `SELECT id FROM stock_items WHERE lower(name) = lower($1) AND id <> $2`,
        [name, itemId],
      );
      if (duplicate) return fail("Un article porte déjà ce nom.", 409);

      await query(
        `UPDATE stock_items SET name = $1, category = $2, unit = $3, threshold = $4 WHERE id = $5`,
        [name, category, unit, threshold, itemId],
      );
      await logActivity("stock", `Article modifié : ${name}`);
    } else {
      return fail("Action inconnue.", 400);
    }

    return ok({ item: await getStockItem(itemId) });
  });
}

export async function DELETE(_request: NextRequest, ctx: Ctx) {
  return withDb(async () => {
    const { id } = await ctx.params;
    const itemId = Number(id);
    if (!Number.isFinite(itemId)) return fail("Identifiant invalide.", 400);

    const existing = await getStockItem(itemId);
    if (!existing) return fail("Article introuvable.", 404);

    await query(`DELETE FROM stock_items WHERE id = $1`, [itemId]);
    await logActivity("stock", `Article supprimé du stock : ${existing.name}`);
    return ok({ deleted: itemId });
  });
}
