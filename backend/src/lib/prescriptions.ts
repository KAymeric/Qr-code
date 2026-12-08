export type Prescription = {
  uuid: string;
  consumed: boolean;
  doctor: string;
  patient: string;
  code: string;
  content: string;
  creation_date: string;
  validation_date: string;
};

export const PRESCRIPTION_COLUMNS =
  "uuid, consumed, doctor, patient, code, content, creation_date, validation_date";

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isUuid(value: string): boolean {
  return UUID_RE.test(value);
}

export function notFound() {
  return Response.json({ error: "Ordonnance introuvable" }, { status: 404 });
}
