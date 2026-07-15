CREATE OR REPLACE FUNCTION prevent_final_form_response_mutation() RETURNS trigger AS $$
BEGIN
  IF TG_OP = 'DELETE' AND OLD."status" IN ('SIGNED', 'AMENDED', 'SUPERSEDED') THEN
    RAISE EXCEPTION 'Finalized form responses are immutable.';
  END IF;
  IF TG_OP = 'UPDATE' AND OLD."status" IN ('SIGNED', 'AMENDED', 'SUPERSEDED')
    AND (to_jsonb(NEW) - ARRAY['status', 'updatedAt']) IS DISTINCT FROM
        (to_jsonb(OLD) - ARRAY['status', 'updatedAt']) THEN
    RAISE EXCEPTION 'Finalized form content is immutable; create an amendment.';
  END IF;
  IF TG_OP = 'DELETE' THEN RETURN OLD; END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;--> statement-breakpoint

DROP TRIGGER IF EXISTS form_response_final_immutable ON "form_response";--> statement-breakpoint
CREATE TRIGGER form_response_final_immutable BEFORE UPDATE OR DELETE ON "form_response"
FOR EACH ROW EXECUTE FUNCTION prevent_final_form_response_mutation();
