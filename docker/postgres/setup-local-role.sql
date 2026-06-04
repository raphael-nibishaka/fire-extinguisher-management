-- Optional: run once on a local PostgreSQL install (as superuser, e.g. postgres).
-- Replace the password to match POSTGRES_PASSWORD in your .env.

DO $$
BEGIN
  IF NOT EXISTS (SELECT FROM pg_catalog.pg_roles WHERE rolname = 'fems') THEN
    CREATE ROLE fems WITH LOGIN PASSWORD 'fems_dev_password';
  END IF;
END
$$;

ALTER ROLE fems WITH LOGIN PASSWORD 'fems_dev_password';
