import { NextResponse } from "next/server";
import { pool } from "@/lib/db";

export async function GET() {
  try {
    const { rows } = await pool.query("SELECT now() AS now");
    return NextResponse.json({ status: "ok", db: "up", time: rows[0].now });
  } catch (error) {
    return NextResponse.json(
      { status: "error", db: "down", message: (error as Error).message },
      { status: 503 },
    );
  }
}
