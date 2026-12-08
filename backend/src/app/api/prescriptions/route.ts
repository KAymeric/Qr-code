import { randomInt } from "node:crypto";
import type { NextRequest } from "next/server";
import { DatabaseError } from "pg";
import { pool } from "@/lib/db";
import { PRESCRIPTION_COLUMNS, type Prescription } from "@/lib/prescriptions";

const MAX_CODE_ATTEMPTS = 5;

// Code aléatoire de 8 chiffres ("00000000" à "99999999", zéros de tête conservés),
// tiré avec un générateur cryptographique pour qu'il ne soit pas prévisible.
function generateCode(): string {
  return String(randomInt(0, 100_000_000)).padStart(8, "0");
}

// Liste les ordonnances non consommées, les plus récentes d'abord.
export async function GET() {
  const { rows } = await pool.query<Prescription>(
    `SELECT ${PRESCRIPTION_COLUMNS} FROM prescriptions
     WHERE consumed = false
     ORDER BY creation_date DESC`,
  );
  return Response.json(rows);
}

// Crée une ordonnance. uuid, consumed, creation_date et validation_date
// (creation_date + 1 mois) sont remplis par les valeurs par défaut de la table ;
// le code est généré ici et retiré en cas de collision avec un code existant.
export async function POST(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Corps JSON invalide" }, { status: 400 });
  }

  const { doctor, patient, content } = (body ?? {}) as Record<string, unknown>;
  const errors: string[] = [];
  if (typeof doctor !== "string" || !doctor.trim() || doctor.length > 255)
    errors.push("doctor : chaîne non vide de 255 caractères maximum");
  if (typeof patient !== "string" || !patient.trim() || patient.length > 255)
    errors.push("patient : chaîne non vide de 255 caractères maximum");
  if (typeof content !== "string" || !content.trim())
    errors.push("content : chaîne non vide");
  if (errors.length) return Response.json({ errors }, { status: 400 });

  for (let attempt = 0; attempt < MAX_CODE_ATTEMPTS; attempt++) {
    try {
      const { rows } = await pool.query<Prescription>(
        `INSERT INTO prescriptions (doctor, patient, code, content)
         VALUES ($1, $2, $3, $4)
         RETURNING ${PRESCRIPTION_COLUMNS}`,
        [(doctor as string).trim(), (patient as string).trim(), generateCode(), content],
      );
      return Response.json(rows[0], { status: 201 });
    } catch (error) {
      const codeTaken =
        error instanceof DatabaseError &&
        error.code === "23505" &&
        error.constraint === "prescriptions_code_key";
      if (!codeTaken) throw error;
    }
  }

  return Response.json(
    { error: "Impossible de générer un code unique, réessayez" },
    { status: 503 },
  );
}
