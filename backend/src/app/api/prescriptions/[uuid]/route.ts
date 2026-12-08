import type { NextRequest } from "next/server";
import { pool } from "@/lib/db";
import {
  isUuid,
  notFound,
  PRESCRIPTION_COLUMNS,
  type Prescription,
} from "@/lib/prescriptions";

// Lit une ordonnance.
export async function GET(
  _request: NextRequest,
  ctx: RouteContext<"/api/prescriptions/[uuid]">,
) {
  const { uuid } = await ctx.params;
  if (!isUuid(uuid)) return notFound();

  const { rows } = await pool.query<Prescription>(
    `SELECT ${PRESCRIPTION_COLUMNS} FROM prescriptions WHERE uuid = $1`,
    [uuid],
  );
  return rows[0] ? Response.json(rows[0]) : notFound();
}
