import "dotenv/config";
import { randomUUID } from "node:crypto";
import mysql from "mysql2/promise";

const dbName = process.env.DB_NAME || process.env.MYSQL_DATABASE;
const expected = "dn1y2w44_dn1y2w44_radiopacis2k26";
const ssl = (process.env.DB_SSL || process.env.MYSQL_SSL || "false").toLowerCase();
if (dbName !== expected) throw new Error("Refusing data-licensing write verification outside the confirmed database.");
const pool = mysql.createPool({ host: process.env.DB_HOST || process.env.MYSQL_HOST, port: Number(process.env.DB_PORT || process.env.MYSQL_PORT || 3306), user: process.env.DB_USER || process.env.MYSQL_USER, password: process.env.DB_PASSWORD || process.env.MYSQL_PASSWORD, database: dbName, connectionLimit: 1, connectTimeout: 10000, charset: "utf8mb4", ...(ssl === "true" ? { ssl: { rejectUnauthorized: true } } : {}) });
const conn = await pool.getConnection();
const trackingCode = `RP-DATA-2099-${randomUUID().slice(0, 3).toUpperCase()}`;
try {
  await conn.beginTransaction();
  await conn.execute("INSERT INTO data_licensing_requests (legacy_id, tracking_code, organization_name, organization_type, contact_person, professional_email, languages, formats, domain, volume, intended_purposes, use_case, ethics_agreed, ethics_version, status, quote_currency, quote_notes, contract_url, dataset_package_url, delivery_notes, receipt_email_status, receipt_email_id, receipt_email_error) VALUES (?, ?, ?, 'university', ?, ?, JSON_ARRAY('English'), JSON_ARRAY('clean_audio'), 'agriculture', 'verification', JSON_ARRAY('asr'), '', 1, '2026-01', 'pending_review', 'USD', '', '', '', '', 'sent', 'verify-only', '')", [`mysql-test-${randomUUID()}`, trackingCode, "Rollback verification", "Test user", "verify@example.invalid"]);
  const [rows] = await conn.execute("SELECT tracking_code, status, receipt_email_status FROM data_licensing_requests WHERE tracking_code = ?", [trackingCode]);
  if (rows.length !== 1 || rows[0].tracking_code !== trackingCode) throw new Error("Data request insert/readback failed.");
  await conn.execute("UPDATE data_licensing_requests SET receipt_email_status = 'failed', receipt_email_error = 'verification' WHERE tracking_code = ?", [trackingCode]);
  const [updated] = await conn.execute("SELECT receipt_email_status FROM data_licensing_requests WHERE tracking_code = ?", [trackingCode]);
  if (updated[0]?.receipt_email_status !== "failed") throw new Error("Receipt status update failed.");
  await conn.rollback();
  console.log(JSON.stringify({ database: dbName, insertReadback: true, receiptStatusUpdate: true, transactionRolledBack: true }));
} catch (error) { try { await conn.rollback(); } catch {} throw error; }
finally { conn.release(); await pool.end(); }
