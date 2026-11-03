CREATE TABLE IF NOT EXISTS acsa_documents (
 collection_path text NOT NULL, document_id text NOT NULL, data jsonb NOT NULL,
 owner_uid text, version bigint NOT NULL DEFAULT 1 CHECK(version>0),
 source_snapshot text, source_document_sha256 text,source_updated_at timestamptz,
 created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY(collection_path,document_id)
);
CREATE INDEX IF NOT EXISTS acsa_documents_owner_idx ON acsa_documents(collection_path,owner_uid,document_id);
CREATE TABLE IF NOT EXISTS acsa_binary_chunks (
 sha256 text PRIMARY KEY CHECK(sha256 ~ '^[0-9a-f]{64}$'), bytes bytea NOT NULL,
 byte_length integer NOT NULL CHECK(byte_length>=0)
);
CREATE TABLE IF NOT EXISTS acsa_data_commits (
 actor_uid text NOT NULL,request_sha256 text NOT NULL,response jsonb NOT NULL,
 created_at timestamptz NOT NULL DEFAULT now(),PRIMARY KEY(actor_uid,request_sha256)
);
CREATE TABLE IF NOT EXISTS acsa_files (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),parent_collection text NOT NULL,parent_id text NOT NULL,
 owner_uid text NOT NULL,filename text NOT NULL,content_type text NOT NULL,storage_path text NOT NULL,
 byte_length integer NOT NULL CHECK(byte_length>0 AND byte_length<=20971520),
 sha256 text NOT NULL CHECK(sha256 ~ '^[0-9a-f]{64}$'),chunk_count integer NOT NULL,
 status text NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','complete')),
 created_at timestamptz NOT NULL DEFAULT now(),completed_at timestamptz,
 UNIQUE(owner_uid,storage_path,sha256),
 FOREIGN KEY(parent_collection,parent_id) REFERENCES acsa_documents(collection_path,document_id)
);
CREATE TABLE IF NOT EXISTS acsa_file_parts (
 file_id uuid NOT NULL REFERENCES acsa_files(id),part_index integer NOT NULL CHECK(part_index>=0),
 sha256 text NOT NULL REFERENCES acsa_binary_chunks(sha256),PRIMARY KEY(file_id,part_index)
);
CREATE TABLE IF NOT EXISTS acsa_file_events (
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,file_id uuid NOT NULL REFERENCES acsa_files(id),
 actor_uid text NOT NULL,action text NOT NULL,sha256 text NOT NULL,occurred_at timestamptz NOT NULL DEFAULT now(),
 UNIQUE(file_id,action)
);
CREATE TABLE IF NOT EXISTS acsa_file_recoveries (
 source_file_id text PRIMARY KEY,candidate_file_id text NOT NULL,sha256 text NOT NULL,
 method text NOT NULL,source_snapshot text NOT NULL,created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS acsa_document_events (
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 collection_path text NOT NULL,document_id text NOT NULL,version bigint NOT NULL,
 actor_uid text NOT NULL,actor_email text NOT NULL,actor_role text NOT NULL,
 action text NOT NULL,before_data jsonb,after_data jsonb,
 occurred_at timestamptz NOT NULL DEFAULT now(),
 UNIQUE(collection_path,document_id,version)
);
