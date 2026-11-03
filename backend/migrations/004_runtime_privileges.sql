-- Apply after creating a normal, NOINHERIT, NOCREATEDB, NOCREATEROLE,
-- NOBYPASSRLS login named acsa_preview_runtime on the isolated test branch.
-- The app must never use the schema/archive owner's connection string.
GRANT USAGE ON SCHEMA public TO acsa_preview_runtime;
GRANT SELECT,INSERT,UPDATE ON acsa_documents,acsa_files,acsa_records TO acsa_preview_runtime;
GRANT SELECT,INSERT ON acsa_data_commits,acsa_binary_chunks,acsa_file_parts TO acsa_preview_runtime;
GRANT INSERT ON acsa_document_events,acsa_file_events,acsa_audit_events TO acsa_preview_runtime;
GRANT SELECT ON acsa_file_recoveries TO acsa_preview_runtime;
GRANT USAGE,SELECT ON ALL SEQUENCES IN SCHEMA public TO acsa_preview_runtime;
ALTER TABLE acsa_documents ENABLE ROW LEVEL SECURITY;
DO $$ BEGIN
IF NOT EXISTS(SELECT 1 FROM pg_policies WHERE tablename='acsa_documents' AND policyname='acsa_runtime_read') THEN
 CREATE POLICY acsa_runtime_read ON acsa_documents FOR SELECT TO acsa_preview_runtime USING(true);
 CREATE POLICY acsa_runtime_insert ON acsa_documents FOR INSERT TO acsa_preview_runtime WITH CHECK(collection_path=ANY(ARRAY['qualityRecords','qualityRequirements','vidaUtilReportes','vidaUtilLevantamientos','documentosGenerados','aqlInspections','qualityEvidence','piscinasEventos','borradoresUsuarios','receptionAnalyses','receptionImports','receptionOriginals','qualityAudit']));
 CREATE POLICY acsa_runtime_update ON acsa_documents FOR UPDATE TO acsa_preview_runtime USING(collection_path=ANY(ARRAY['qualityRecords','qualityRequirements','vidaUtilReportes','vidaUtilLevantamientos','documentosGenerados','qualityEvidence','borradoresUsuarios','receptionAnalyses'])) WITH CHECK(collection_path=ANY(ARRAY['qualityRecords','qualityRequirements','vidaUtilReportes','vidaUtilLevantamientos','documentosGenerados','qualityEvidence','borradoresUsuarios','receptionAnalyses']));
END IF;
END $$;
