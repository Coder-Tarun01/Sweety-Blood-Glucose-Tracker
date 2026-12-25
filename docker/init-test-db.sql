-- Creates a dedicated test database inside the local Postgres container
-- so automated integration tests never touch development data.
SELECT 'CREATE DATABASE sweety_test_db'
WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname = 'sweety_test_db')\gexec
