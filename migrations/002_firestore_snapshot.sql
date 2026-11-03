-- Isolated migration archive. Does not switch application reads or overwrite source.
CREATE TABLE IF NOT EXISTS acsa_migration_snapshots (
 snapshot_sha256 text PRIMARY KEY CHECK (snapshot_sha256 ~ '^[0-9a-f]{64}$'),
 source_project text NOT NULL,
 source_database text NOT NULL,
 read_time timestamptz NOT NULL,
 document_count integer NOT NULL CHECK(document_count >= 0),
 source_bytes bigint NOT NULL CHECK(source_bytes >= 0),
 verified_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS acsa_source_documents (
 snapshot_sha256 text NOT NULL REFERENCES acsa_migration_snapshots(snapshot_sha256),
 document_path text NOT NULL,
 raw_document text NOT NULL,
 document_sha256 text NOT NULL CHECK(document_sha256 ~ '^[0-9a-f]{64}$'),
 PRIMARY KEY(snapshot_sha256,document_path)
);
