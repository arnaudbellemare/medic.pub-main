CREATE OR REPLACE FUNCTION prevent_history_mutation()
RETURNS trigger AS $$
BEGIN
  RAISE EXCEPTION 'history is append-only';
END;
$$ LANGUAGE plpgsql;--> statement-breakpoint

DROP TRIGGER IF EXISTS "history_prevent_update" ON "history";--> statement-breakpoint
CREATE TRIGGER "history_prevent_update"
BEFORE UPDATE ON "history"
FOR EACH ROW
EXECUTE FUNCTION prevent_history_mutation();--> statement-breakpoint

DROP TRIGGER IF EXISTS "history_prevent_delete" ON "history";--> statement-breakpoint
CREATE TRIGGER "history_prevent_delete"
BEFORE DELETE ON "history"
FOR EACH ROW
EXECUTE FUNCTION prevent_history_mutation();
