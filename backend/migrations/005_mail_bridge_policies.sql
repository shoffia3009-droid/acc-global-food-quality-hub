-- 10-11-2026 · Puente de correo: permite al usuario de la app (runtime) escribir SOLO los registros del puente.
-- Idempotente. Ejecutar con el usuario dueño de la base (Neon → SQL Editor) únicamente si la primera
-- sincronización real responde "new row violates row-level security policy" en mailInbox/mailProcessing/systemStatus.
-- No toca datos ni amplía lectura: la lectura de mailInbox sigue limitada por el servidor a Calidad/Administrador.
DO $$ BEGIN
IF EXISTS(SELECT 1 FROM pg_policies WHERE tablename='acsa_documents' AND policyname='acsa_runtime_insert') THEN
 ALTER POLICY acsa_runtime_insert ON acsa_documents WITH CHECK(collection_path=ANY(ARRAY['qualityRecords','qualityRequirements','vidaUtilReportes','vidaUtilLevantamientos','documentosGenerados','aqlInspections','qualityEvidence','piscinasEventos','borradoresUsuarios','receptionAnalyses','receptionImports','receptionOriginals','qualityAudit','mailInbox','mailProcessing','systemStatus']));
END IF;
IF EXISTS(SELECT 1 FROM pg_policies WHERE tablename='acsa_documents' AND policyname='acsa_runtime_update') THEN
 ALTER POLICY acsa_runtime_update ON acsa_documents
  USING(collection_path=ANY(ARRAY['qualityRecords','qualityRequirements','vidaUtilReportes','vidaUtilLevantamientos','documentosGenerados','qualityEvidence','borradoresUsuarios','receptionAnalyses','mailInbox','mailProcessing','systemStatus']))
  WITH CHECK(collection_path=ANY(ARRAY['qualityRecords','qualityRequirements','vidaUtilReportes','vidaUtilLevantamientos','documentosGenerados','qualityEvidence','borradoresUsuarios','receptionAnalyses','mailInbox','mailProcessing','systemStatus']));
END IF;
END $$;
