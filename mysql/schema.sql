-- Radio Pacis MySQL staging schema.
-- Applied to the confirmed target database:
-- dn1y2w44_dn1y2w44_radiopacis2k26 (MySQL 5.7.44-cll-lve).
-- This DDL creates tables only; data migration is handled by the separate script.
-- JSON columns retain flexible MongoDB metadata; legacy_id supports staged import.
-- Compatibility target: MySQL 5.7.44 (verified connection version); test before production use.
SET NAMES utf8mb4;
SET time_zone = '+00:00';

CREATE TABLE IF NOT EXISTS users (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  legacy_id VARCHAR(64) NULL UNIQUE,
  name VARCHAR(255) NOT NULL,
  email VARCHAR(191) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  role VARCHAR(64) NOT NULL DEFAULT 'content_editor_lead',
  status VARCHAR(24) NOT NULL DEFAULT 'active',
  avatar TEXT NULL,
  protected_account BOOLEAN NOT NULL DEFAULT FALSE,
  last_login DATETIME(3) NULL,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  INDEX idx_users_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS contents (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  legacy_id VARCHAR(64) NULL UNIQUE,
  type VARCHAR(32) NOT NULL,
  title TEXT NOT NULL,
  slug VARCHAR(191) NOT NULL UNIQUE,
  excerpt TEXT NOT NULL,
  body LONGTEXT NOT NULL,
  image TEXT NOT NULL,
  category VARCHAR(255) NOT NULL,
  location VARCHAR(255) NULL,
  closing_date DATETIME(3) NULL,
  status VARCHAR(24) NOT NULL DEFAULT 'draft',
  featured BOOLEAN NOT NULL DEFAULT FALSE,
  display_placement VARCHAR(32) NOT NULL DEFAULT 'none',
  starts_at DATETIME(3) NULL,
  ends_at DATETIME(3) NULL,
  presenter VARCHAR(255) NOT NULL,
  stream_url TEXT NOT NULL,
  published_at DATETIME(3) NULL,
  author_legacy_id VARCHAR(64) NULL,
  metadata JSON NOT NULL,
  localizations JSON NOT NULL,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  INDEX idx_contents_feed (type, status, published_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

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

CREATE TABLE IF NOT EXISTS announcements (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY, legacy_id VARCHAR(64) NULL UNIQUE,
  tracking_code VARCHAR(64) NOT NULL UNIQUE, submitter_name VARCHAR(140) NOT NULL, phone VARCHAR(30) NOT NULL,
  email VARCHAR(191) NULL, category VARCHAR(64) NOT NULL, stations JSON NOT NULL,
  delivery_mode VARCHAR(32) NOT NULL, script_text TEXT NOT NULL, audio_url TEXT NOT NULL,
  preferred_date DATETIME(3) NOT NULL, preferred_slot VARCHAR(64) NOT NULL,
  estimated_price_ugx DECIMAL(14,2) NOT NULL, status VARCHAR(32) NOT NULL,
  scheduled_at DATETIME(3) NULL, aired_at DATETIME(3) NULL, editorial_notes TEXT NOT NULL,
  reviewed_by JSON NULL, created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  INDEX idx_announcements_queue (status, created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS audio_archive_assets (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY, legacy_id VARCHAR(64) NULL UNIQUE,
  title VARCHAR(220) NOT NULL, description VARCHAR(1200) NOT NULL, language VARCHAR(32) NOT NULL,
  topic VARCHAR(64) NOT NULL, broadcast_date DATETIME(3) NOT NULL, duration_seconds INT UNSIGNED NOT NULL,
  preview_url TEXT NOT NULL, preview_duration_seconds INT UNSIGNED NOT NULL DEFAULT 30,
  master_storage_key TEXT NOT NULL, licensable BOOLEAN NOT NULL DEFAULT FALSE, rights_notes TEXT NOT NULL,
  created_by JSON NULL, created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  INDEX idx_archive_catalog (licensable, broadcast_date), INDEX idx_archive_filters (language, topic)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS audit_logs (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY, legacy_id VARCHAR(64) NULL UNIQUE,
  actor_id VARCHAR(64) NOT NULL, actor_name VARCHAR(255) NOT NULL, actor_email VARCHAR(191) NOT NULL,
  actor_role VARCHAR(64) NOT NULL, action VARCHAR(120) NOT NULL, target_type VARCHAR(120) NOT NULL,
  target_id VARCHAR(64) NOT NULL, summary VARCHAR(500) NOT NULL, metadata JSON NOT NULL,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3), updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  INDEX idx_audit_created (created_at), INDEX idx_audit_actor (actor_id), INDEX idx_audit_email (actor_email), INDEX idx_audit_target (target_type, action)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS classified_submissions (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY, legacy_id VARCHAR(64) NULL UNIQUE,
  tracking_code VARCHAR(64) NOT NULL UNIQUE, advertiser_name VARCHAR(120) NOT NULL, phone VARCHAR(30) NOT NULL,
  stations JSON NOT NULL, category VARCHAR(64) NOT NULL, script_text TEXT NOT NULL, audio_url TEXT NOT NULL,
  requested_dates JSON NOT NULL, status VARCHAR(32) NOT NULL, editorial_notes TEXT NOT NULL,
  scheduled_at DATETIME(3) NULL, aired_at DATETIME(3) NULL, reviewed_by JSON NULL,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3), updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  INDEX idx_classified_queue (status, created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS corporate_campaign_requests (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY, legacy_id VARCHAR(64) NULL UNIQUE,
  reference_code VARCHAR(64) NOT NULL UNIQUE, company_name VARCHAR(180) NOT NULL, contact_name VARCHAR(140) NOT NULL,
  email VARCHAR(191) NOT NULL, phone VARCHAR(30) NOT NULL, industry VARCHAR(120) NOT NULL,
  channels JSON NOT NULL, districts JSON NOT NULL, estimated_reach BIGINT UNSIGNED NOT NULL,
  budget_range VARCHAR(100) NOT NULL, start_date DATETIME(3) NOT NULL, campaign_brief VARCHAR(3000) NOT NULL,
  status VARCHAR(32) NOT NULL, proposal_amount DECIMAL(14,2) NULL, proposal_currency VARCHAR(3) NOT NULL DEFAULT 'UGX',
  proposal_url TEXT NOT NULL, admin_notes TEXT NOT NULL, reviewed_by JSON NULL,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3), updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  INDEX idx_corporate_queue (status, created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS data_licensing_requests (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY, legacy_id VARCHAR(64) NULL UNIQUE,
  tracking_code VARCHAR(64) NOT NULL UNIQUE, organization_name VARCHAR(180) NOT NULL, organization_type VARCHAR(40) NOT NULL,
  contact_person VARCHAR(140) NOT NULL, professional_email VARCHAR(191) NOT NULL, languages JSON NOT NULL,
  formats JSON NOT NULL, domain VARCHAR(40) NOT NULL, volume VARCHAR(100) NOT NULL, intended_purposes JSON NOT NULL,
  use_case VARCHAR(3000) NOT NULL, ethics_agreed BOOLEAN NOT NULL, ethics_version VARCHAR(32) NOT NULL,
  status VARCHAR(32) NOT NULL, quote_amount DECIMAL(14,2) NULL, quote_currency VARCHAR(3) NOT NULL,
  quote_notes TEXT NOT NULL, contract_url TEXT NOT NULL, dataset_package_url TEXT NOT NULL, delivery_notes TEXT NOT NULL,
  receipt_email_status VARCHAR(24) NOT NULL, receipt_email_id VARCHAR(255) NOT NULL, receipt_email_error VARCHAR(500) NOT NULL,
  reviewed_by JSON NULL, created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3), updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  INDEX idx_data_requests_queue (status, created_at), INDEX idx_data_requests_email (professional_email), INDEX idx_data_requests_org (organization_name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS diaspora_sponsorships (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY, legacy_id VARCHAR(64) NULL UNIQUE,
  reference_code VARCHAR(64) NOT NULL UNIQUE, supporter_name VARCHAR(140) NOT NULL, email VARCHAR(191) NOT NULL,
  country VARCHAR(100) NOT NULL, tier VARCHAR(64) NOT NULL, target VARCHAR(64) NOT NULL, amount_usd DECIMAL(14,2) NOT NULL,
  frequency VARCHAR(16) NOT NULL, anonymous BOOLEAN NOT NULL DEFAULT FALSE, public_message VARCHAR(300) NOT NULL,
  status VARCHAR(24) NOT NULL, verified_for_impact_wall BOOLEAN NOT NULL DEFAULT FALSE, payment_reference VARCHAR(200) NOT NULL,
  admin_notes TEXT NOT NULL, reviewed_by JSON NULL, created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  INDEX idx_sponsor_wall (verified_for_impact_wall, status, created_at), INDEX idx_sponsor_target (target), INDEX idx_sponsor_email (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS hero_adverts (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY, legacy_id VARCHAR(64) NULL UNIQUE,
  slide_id VARCHAR(80) NOT NULL UNIQUE, kind VARCHAR(24) NOT NULL, label VARCHAR(255) NOT NULL,
  headline VARCHAR(500) NOT NULL, image TEXT NOT NULL, link TEXT NOT NULL, status VARCHAR(16) NOT NULL,
  impressions BIGINT UNSIGNED NOT NULL DEFAULT 0, clicks BIGINT UNSIGNED NOT NULL DEFAULT 0,
  uploaded_by_legacy_id VARCHAR(64) NULL, first_published_at DATETIME(3) NOT NULL, last_published_at DATETIME(3) NOT NULL,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3), updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  INDEX idx_hero_status (status, created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS inquiries (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY, legacy_id VARCHAR(64) NULL UNIQUE,
  reference VARCHAR(64) NOT NULL UNIQUE, name VARCHAR(255) NOT NULL, email VARCHAR(191) NOT NULL, phone VARCHAR(40) NULL,
  topic VARCHAR(120) NOT NULL, message TEXT NOT NULL, details JSON NOT NULL, status VARCHAR(24) NOT NULL,
  notes TEXT NULL, assigned_to_legacy_id VARCHAR(64) NULL, created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3), INDEX idx_inquiry_queue (status, topic, created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS listener_polls (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY, legacy_id VARCHAR(64) NULL UNIQUE,
  question TEXT NOT NULL, options JSON NOT NULL, active_date DATE NOT NULL UNIQUE, voter_hashes JSON NOT NULL,
  active BOOLEAN NOT NULL DEFAULT TRUE, created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3), INDEX idx_poll_active (active, active_date)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS listener_reactions (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY, legacy_id VARCHAR(64) NULL UNIQUE,
  station VARCHAR(64) NOT NULL, reaction VARCHAR(16) NOT NULL, session_id VARCHAR(80) NOT NULL,
  session_id_hash BINARY(32) NOT NULL, device_token_hash CHAR(64) CHARACTER SET ascii NOT NULL,
  source VARCHAR(16) NOT NULL DEFAULT 'http',
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  UNIQUE KEY uq_reaction_session_device (station, session_id_hash, device_token_hash),
  INDEX idx_reaction_station_date (station, created_at), INDEX idx_reaction_station_device (station, device_token_hash, created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS media_assets (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY, legacy_id VARCHAR(64) NULL UNIQUE,
  source_url TEXT NOT NULL, source_url_hash BINARY(32) NOT NULL UNIQUE, media_url TEXT NOT NULL,
  public_id VARCHAR(512) NOT NULL, resource_type VARCHAR(24) NOT NULL, format VARCHAR(24) NULL,
  width INT UNSIGNED NULL, height INT UNSIGNED NULL, bytes BIGINT UNSIGNED NULL, contexts JSON NOT NULL,
  storage_backend VARCHAR(16) NOT NULL DEFAULT 'external', original_filename VARCHAR(255) NOT NULL DEFAULT '',
  mime_type VARCHAR(127) NOT NULL DEFAULT 'application/octet-stream', content_sha256 CHAR(64) NULL, file_data LONGBLOB NULL,
  migrated_at DATETIME(3) NOT NULL, created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3), INDEX idx_media_public_id (public_id(191))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS media_upload_sessions (
  upload_id CHAR(36) NOT NULL PRIMARY KEY, owner_legacy_id VARCHAR(64) NOT NULL,
  original_filename VARCHAR(255) NOT NULL, mime_type VARCHAR(127) NOT NULL,
  resource_type VARCHAR(24) NOT NULL, expected_bytes BIGINT UNSIGNED NOT NULL,
  chunk_size INT UNSIGNED NOT NULL, total_chunks INT UNSIGNED NOT NULL,
  completed_media_id BIGINT UNSIGNED NULL, expires_at DATETIME(3) NOT NULL,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3), INDEX idx_media_upload_expiry (expires_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS media_upload_chunks (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY, upload_id CHAR(36) NOT NULL,
  media_id BIGINT UNSIGNED NULL, chunk_index INT UNSIGNED NOT NULL, byte_length INT UNSIGNED NOT NULL,
  chunk_data MEDIUMBLOB NOT NULL, created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  UNIQUE KEY uq_media_upload_chunk (upload_id, chunk_index), INDEX idx_media_chunk_read (media_id, chunk_index),
  CONSTRAINT fk_media_upload_chunks_session FOREIGN KEY (upload_id) REFERENCES media_upload_sessions(upload_id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS news_articles (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY, legacy_id VARCHAR(64) NULL UNIQUE,
  source_url TEXT NOT NULL, source_url_hash BINARY(32) NOT NULL UNIQUE, source_guid VARCHAR(512) NULL,
  source_id VARCHAR(255) NULL, source_modified_at DATETIME(3) NULL, title TEXT NOT NULL, slug VARCHAR(512) NOT NULL,
  excerpt TEXT NOT NULL, body LONGTEXT NOT NULL, category VARCHAR(255) NOT NULL, published_at DATETIME(3) NOT NULL,
  source_image TEXT NOT NULL, cloudinary_image TEXT NOT NULL, localizations JSON NOT NULL,
  ingestion_method VARCHAR(24) NOT NULL, created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  INDEX idx_news_published (published_at), INDEX idx_news_slug (slug(191)), INDEX idx_news_source_guid (source_guid(191))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS notification_campaigns (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY, legacy_id VARCHAR(64) NULL UNIQUE,
  title TEXT NOT NULL, body TEXT NOT NULL, url TEXT NOT NULL, icon TEXT NULL, sponsored BOOLEAN NOT NULL DEFAULT FALSE,
  sent_by JSON NOT NULL, sent INT UNSIGNED NULL, failed INT UNSIGNED NULL,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3), updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3), INDEX idx_campaign_created (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS push_subscriptions (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY, legacy_id VARCHAR(64) NULL UNIQUE,
  endpoint TEXT NOT NULL, endpoint_hash BINARY(32) NOT NULL UNIQUE, p256dh VARCHAR(255) NOT NULL, auth VARCHAR(255) NOT NULL,
  locale VARCHAR(8) NOT NULL DEFAULT 'en', user_agent VARCHAR(500) NOT NULL, active BOOLEAN NOT NULL DEFAULT TRUE,
  last_seen_at DATETIME(3) NOT NULL, created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3), INDEX idx_push_active (active)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS radio_stations (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY, legacy_id VARCHAR(64) NULL UNIQUE,
  frequency VARCHAR(64) NOT NULL UNIQUE, location VARCHAR(255) NOT NULL, show_name VARCHAR(255) NOT NULL,
  tagline TEXT NULL, accent VARCHAR(16) NOT NULL, stream TEXT NOT NULL, active BOOLEAN NOT NULL DEFAULT TRUE,
  sort_order INT NOT NULL DEFAULT 0, created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3), INDEX idx_station_active_sort (active, sort_order)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS reconnection_requests (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY, legacy_id VARCHAR(64) NULL UNIQUE,
  tracking_code VARCHAR(64) NOT NULL UNIQUE, requester_name VARCHAR(120) NOT NULL, requester_phone VARCHAR(30) NOT NULL,
  email VARCHAR(254) NOT NULL, station VARCHAR(32) NOT NULL, recipient_name VARCHAR(120) NOT NULL,
  recipient_phone VARCHAR(30) NOT NULL, relationship_type VARCHAR(32) NOT NULL, story_summary VARCHAR(5000) NOT NULL,
  host_message VARCHAR(2000) NOT NULL, consent_mode VARCHAR(32) NOT NULL, payment_provider VARCHAR(24) NOT NULL,
  payment_phone VARCHAR(30) NOT NULL, payment_reference VARCHAR(100) NOT NULL, payment_status VARCHAR(32) NOT NULL,
  status VARCHAR(32) NOT NULL, scheduled_at DATETIME(3) NULL, aired_at DATETIME(3) NULL, producer_notes VARCHAR(2500) NOT NULL,
  reviewed_by JSON NULL, created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3), updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  INDEX idx_reconnection_queue (status, created_at), INDEX idx_reconnection_payment (payment_status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS schedule_entries (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY, legacy_id VARCHAR(64) NULL UNIQUE,
  day VARCHAR(12) NOT NULL, frequency VARCHAR(64) NOT NULL, title VARCHAR(255) NOT NULL,
  title_hash BINARY(32) NOT NULL, category VARCHAR(255) NOT NULL,
  presenter VARCHAR(255) NOT NULL, presenter_image TEXT NOT NULL, stream_url TEXT NOT NULL, start_time VARCHAR(16) NOT NULL,
  end_time VARCHAR(16) NOT NULL, start_minutes SMALLINT UNSIGNED NOT NULL, end_minutes SMALLINT UNSIGNED NOT NULL,
  active BOOLEAN NOT NULL DEFAULT TRUE, source VARCHAR(255) NOT NULL, localizations JSON NOT NULL,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3), updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  UNIQUE KEY uq_schedule_entry (day, frequency, start_time, title_hash), INDEX idx_schedule_lookup (day, frequency, start_minutes), INDEX idx_schedule_active (active)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS site_settings (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY, legacy_id VARCHAR(64) NULL UNIQUE,
  setting_key VARCHAR(80) NOT NULL UNIQUE, hero_eyebrow TEXT NOT NULL, hero_line_one TEXT NOT NULL,
  hero_line_two TEXT NOT NULL, hero_description TEXT NULL, announcement TEXT NOT NULL,
  primary_color VARCHAR(16) NOT NULL, accent_color VARCHAR(16) NOT NULL, admin_primary_color VARCHAR(16) NOT NULL,
  admin_accent_color VARCHAR(16) NOT NULL, admin_sidebar_color VARCHAR(16) NOT NULL, admin_background_color VARCHAR(16) NOT NULL,
  admin_card_color VARCHAR(16) NOT NULL, contact_phone VARCHAR(80) NOT NULL, contact_email VARCHAR(254) NOT NULL,
  whatsapp_number VARCHAR(32) NOT NULL, hero_slides JSON NOT NULL, social_links JSON NOT NULL,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3), updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS subscribers (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY, legacy_id VARCHAR(64) NULL UNIQUE,
  email VARCHAR(191) NOT NULL UNIQUE, status VARCHAR(24) NOT NULL DEFAULT 'active',
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3), updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3), INDEX idx_subscriber_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS syndication_licenses (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY, legacy_id VARCHAR(64) NULL UNIQUE,
  reference_code VARCHAR(64) NOT NULL UNIQUE, organization_name VARCHAR(180) NOT NULL, organization_type VARCHAR(100) NOT NULL,
  contact_name VARCHAR(140) NOT NULL, email VARCHAR(191) NOT NULL, asset_ids JSON NOT NULL, rights_type VARCHAR(32) NOT NULL,
  territory VARCHAR(180) NOT NULL, license_term VARCHAR(100) NOT NULL, intended_use VARCHAR(2500) NOT NULL,
  status VARCHAR(32) NOT NULL, quote_amount DECIMAL(14,2) NULL, quote_currency VARCHAR(3) NOT NULL,
  contract_url TEXT NOT NULL, master_delivery_url TEXT NOT NULL, admin_notes TEXT NOT NULL, reviewed_by JSON NULL,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3), updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  INDEX idx_syndication_queue (status, created_at), INDEX idx_syndication_email (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
