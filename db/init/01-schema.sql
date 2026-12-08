CREATE TABLE IF NOT EXISTS prescriptions (
  uuid             UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
  consumed         BOOLEAN      NOT NULL DEFAULT false,
  doctor           VARCHAR(255) NOT NULL,
  patient          VARCHAR(255) NOT NULL,
  code             CHAR(12)     NOT NULL UNIQUE CHECK (code ~ '^[A-HJ-NP-Z2-9]{12}$'),
  content          TEXT         NOT NULL,
  creation_date    TIMESTAMPTZ  NOT NULL DEFAULT now(),
  validation_date  TIMESTAMPTZ  NOT NULL DEFAULT now() + INTERVAL '1 month'
);
