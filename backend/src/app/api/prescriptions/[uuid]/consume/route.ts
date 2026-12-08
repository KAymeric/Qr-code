import type { NextRequest } from "next/server";
import { pool } from "@/lib/db";
import {
  isUuid,
  notFound,
  PRESCRIPTION_COLUMNS,
  type Prescription,
} from "@/lib/prescriptions";

// Consomme une ordonnance (consumed = true). Refuse si elle l'est déjà
// ou si sa date de validité est dépassée.
export async function POST(
  _request: NextRequest,
  ctx: RouteContext<"/api/prescriptions/[uuid]/consume">,
) {
  const { uuid } = await ctx.params;
  if (!isUuid(uuid)) return notFound();

  const { rows } = await pool.query<Prescription>(
    `UPDATE prescriptions SET consumed = true
     WHERE uuid = $1 AND consumed = false AND validation_date > now()
     RETURNING ${PRESCRIPTION_COLUMNS}`,
    [uuid],
  );
  if (rows[0]) return Response.json(rows[0]);

  const { rows: found } = await pool.query<{ consumed: boolean; expired: boolean }>(
    `SELECT consumed, validation_date <= now() AS expired
     FROM prescriptions WHERE uuid = $1`,
    [uuid],
  );
  if (!found[0]) return notFound();
  if (found[0].consumed)
    return Response.json({ error: "Ordonnance déjà consommée" }, { status: 409 });
  return Response.json({ error: "Ordonnance expirée" }, { status: 410 });
}
