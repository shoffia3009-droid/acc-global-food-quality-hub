-- Incoming originals are insert-only. Heartbeats may update only this service's status row.
-- Existing application collection policies and runtime role attributes stay unchanged.
DO $$ BEGIN
 IF NOT EXISTS(SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='acsa_documents' AND policyname='acsa_mail_insert') THEN
  CREATE POLICY acsa_mail_insert ON acsa_documents FOR INSERT TO acsa_candidate_runtime
   WITH CHECK(owner_uid='service:gmail:calidad@chilefood.com' AND
    (collection_path='mailInbox' OR (collection_path='systemStatus' AND document_id='mailBridge')));
 END IF;
 IF NOT EXISTS(SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='acsa_documents' AND policyname='acsa_mail_status_update') THEN
  CREATE POLICY acsa_mail_status_update ON acsa_documents FOR UPDATE TO acsa_candidate_runtime
   USING(collection_path='systemStatus' AND document_id='mailBridge' AND owner_uid='service:gmail:calidad@chilefood.com')
   WITH CHECK(collection_path='systemStatus' AND document_id='mailBridge' AND owner_uid='service:gmail:calidad@chilefood.com');
 END IF;
END $$;

