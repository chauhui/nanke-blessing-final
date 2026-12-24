CREATE TABLE IF NOT EXISTS nk_books3.archive33(
 doc int NOT NULL, part int NOT NULL, pieces int NOT NULL,
 payload bytea NOT NULL, PRIMARY KEY(doc,part));
REVOKE ALL ON nk_books3.archive33 FROM PUBLIC;
CREATE OR REPLACE FUNCTION nk_books3.freeze33() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN RAISE EXCEPTION 'Read-only archive'; END $$;
DO $$ BEGIN
IF NOT EXISTS (SELECT FROM pg_trigger WHERE tgname='locked33' AND tgrelid='nk_books3.archive33'::regclass) THEN
CREATE TRIGGER locked33 BEFORE UPDATE OR DELETE OR TRUNCATE ON nk_books3.archive33 FOR EACH STATEMENT EXECUTE FUNCTION nk_books3.freeze33();
END IF; END $$;
CREATE TABLE IF NOT EXISTS nk_books3.vault_checks(doc int primary key, path text not null, verified timestamptz not null);
REVOKE ALL ON nk_books3.vault_checks FROM PUBLIC;
