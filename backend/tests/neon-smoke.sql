-- Run ONLY on little-butterfly-93755451 / br-green-glitter-b5qv2nyq / neondb.
-- This block creates only synthetic data and rolls back its subtransaction.
-- Audit identity sequences may advance even after rollback.
DO $audit$
DECLARE
  initial_row acsa_records%ROWTYPE;
  changed_row acsa_records%ROWTYPE;
  synthetic_id uuid;
  affected integer;
BEGIN
  BEGIN
    INSERT INTO acsa_records(module,payload,status,created_by_uid,updated_by_uid)
      VALUES ('recepciones','{"fixture":"acsa-audit-20261101"}','borrador','synthetic-audit-20261101','synthetic-audit-20261101')
      RETURNING * INTO initial_row;
    synthetic_id := initial_row.id;
    IF initial_row.version <> 1 THEN RAISE EXCEPTION 'Initial version mismatch'; END IF;
    INSERT INTO acsa_audit_events(record_id,actor_uid,action,after_data)
      VALUES (synthetic_id,'synthetic-audit-20261101','create',to_jsonb(initial_row));
    PERFORM 1 FROM acsa_records WHERE id=synthetic_id AND deleted_at IS NULL FOR UPDATE;
    UPDATE acsa_records SET payload='{"fixture":"acsa-audit-20261101","edited":true}',
      updated_by_uid='synthetic-audit-20261101',updated_at=now(),version=version+1
      WHERE id=synthetic_id AND version=1 RETURNING * INTO changed_row;
    IF changed_row.version <> 2 THEN RAISE EXCEPTION 'Updated version mismatch'; END IF;
    INSERT INTO acsa_audit_events(record_id,actor_uid,action,before_data,after_data)
      VALUES (synthetic_id,'synthetic-audit-20261101','update',to_jsonb(initial_row),to_jsonb(changed_row));
    UPDATE acsa_records SET version=version+1 WHERE id=synthetic_id AND version=1;
    GET DIAGNOSTICS affected = ROW_COUNT;
    IF affected <> 0 THEN RAISE EXCEPTION 'Stale version accepted'; END IF;
    IF (SELECT count(*) FROM acsa_audit_events WHERE record_id=synthetic_id) <> 2
      THEN RAISE EXCEPTION 'Missing audit events'; END IF;
    IF NOT EXISTS (SELECT 1 FROM acsa_audit_events WHERE record_id=synthetic_id AND action='update'
      AND before_data->>'version'='1' AND after_data->>'version'='2'
      AND after_data->'payload'->>'edited'='true')
      THEN RAISE EXCEPTION 'Audit snapshot mismatch'; END IF;
    RAISE EXCEPTION USING ERRCODE='ZX001',MESSAGE='Synthetic test rollback';
  EXCEPTION WHEN SQLSTATE 'ZX001' THEN NULL;
  END;
  IF EXISTS (SELECT 1 FROM acsa_records WHERE id=synthetic_id)
    OR EXISTS (SELECT 1 FROM acsa_audit_events WHERE record_id=synthetic_id)
    THEN RAISE EXCEPTION 'Synthetic data remained after rollback'; END IF;
END
$audit$;
