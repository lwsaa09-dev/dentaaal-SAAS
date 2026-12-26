import { query } from "@/db";
import { ensureSchema } from "@/db/schema";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await query("SELECT 1 AS ok");
    await ensureSchema();
    return Response.json({ ok: true, service: "denta3d-dz" });
  } catch (error) {
    const message = error instanceof Error ? error.message : "unknown error";
    return Response.json({ ok: false, error: message }, { status: 500 });
  }
}
