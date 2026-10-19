-- Enables podcast uploads up to 40 MiB without exceeding Vercel's per-request limit.
-- Run scripts/migrate-mysql-large-media.mjs against the target database.
CREATE TABLE IF NOT EXISTS media_upload_sessions (
  upload_id CHAR(36) NOT NULL PRIMARY KEY,
  owner_legacy_id VARCHAR(64) NOT NULL,
  original_filename VARCHAR(255) NOT NULL,
  mime_type VARCHAR(127) NOT NULL,
  resource_type VARCHAR(24) NOT NULL,
  expected_bytes BIGINT UNSIGNED NOT NULL,
  chunk_size INT UNSIGNED NOT NULL,
  total_chunks INT UNSIGNED NOT NULL,
  completed_media_id BIGINT UNSIGNED NULL,
  expires_at DATETIME(3) NOT NULL,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  INDEX idx_media_upload_expiry (expires_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS media_upload_chunks (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  upload_id CHAR(36) NOT NULL,
  media_id BIGINT UNSIGNED NULL,
  chunk_index INT UNSIGNED NOT NULL,
  byte_length INT UNSIGNED NOT NULL,
  chunk_data MEDIUMBLOB NOT NULL,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  UNIQUE KEY uq_media_upload_chunk (upload_id, chunk_index),
  INDEX idx_media_chunk_read (media_id, chunk_index),
  CONSTRAINT fk_media_upload_chunks_session FOREIGN KEY (upload_id) REFERENCES media_upload_sessions(upload_id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
