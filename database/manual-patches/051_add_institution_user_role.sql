-- Manual MySQL 8 patch for existing Lucky databases.
-- Take a backup and run during a maintenance window.
-- This is intentionally separate from the current migration runner because
-- the historical migration set contains PostgreSQL-specific SQL.
ALTER TABLE users
  MODIFY COLUMN role ENUM('admin','expert','learner','institution')
  NOT NULL DEFAULT 'learner';
