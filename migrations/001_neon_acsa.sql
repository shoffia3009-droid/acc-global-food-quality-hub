-- ACSA Quality Hub: migration 001. Apply in Neon after backend validation.
CREATE TABLE IF NOT EXISTS acsa_records (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 module text NOT NULL CHECK (module IN ('recepciones','despachos','retail','piscinas','registros','aql','vida_util')),
 form_code text, lot text, record_date date,
 payload jsonb NOT NULL DEFAULT '{}'::jsonb,
 status text NOT NULL DEFAULT 'borrador',
 created_by_uid text NOT NULL, updated_by_uid text NOT NULL,
 created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(),
 deleted_at timestamptz, version integer NOT NULL DEFAULT 1
);
CREATE INDEX IF NOT EXISTS acsa_records_module_date_idx ON acsa_records(module,record_date DESC) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS acsa_records_lot_idx ON acsa_records(lot) WHERE deleted_at IS NULL;
CREATE TABLE IF NOT EXISTS acsa_audit_events (
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 record_id uuid REFERENCES acsa_records(id), actor_uid text NOT NULL,
 action text NOT NULL, before_data jsonb, after_data jsonb,
 occurred_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS acsa_attachments (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 record_id uuid NOT NULL REFERENCES acsa_records(id),
 filename text NOT NULL, content_type text NOT NULL,
 storage_key text NOT NULL, sha256 text,
 created_by_uid text NOT NULL, created_at timestamptz NOT NULL DEFAULT now()
);
