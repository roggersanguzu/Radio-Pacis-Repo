CREATE TABLE IF NOT EXISTS content_comments (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  content_legacy_id VARCHAR(64) NOT NULL,
  author_name VARCHAR(100) NOT NULL,
  author_email VARCHAR(191) NOT NULL,
  comment_text TEXT NOT NULL,
  status VARCHAR(16) NOT NULL DEFAULT 'pending',
  moderation_note VARCHAR(500) NOT NULL DEFAULT '',
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  INDEX idx_comments_content_status (content_legacy_id, status, created_at),
  INDEX idx_comments_status_created (status, created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
