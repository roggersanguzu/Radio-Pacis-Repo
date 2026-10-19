-- Additive media BLOB support for MySQL-backed uploads.
-- Use scripts/migrate-mysql-media-blobs.mjs on MySQL 5.7; it checks columns first.
ALTER TABLE media_assets
  ADD COLUMN storage_backend VARCHAR(16) NOT NULL DEFAULT 'external',
  ADD COLUMN original_filename VARCHAR(255) NOT NULL DEFAULT '',
  ADD COLUMN mime_type VARCHAR(127) NOT NULL DEFAULT 'application/octet-stream',
  ADD COLUMN content_sha256 CHAR(64) NULL,
  ADD COLUMN file_data LONGBLOB NULL;
