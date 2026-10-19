import "dotenv/config";
import { randomUUID } from "node:crypto";
import mysql from "mysql2/promise";
import { SignJWT } from "jose";

const database = process.env.DB_NAME || process.env.MYSQL_DATABASE;
const expectedDatabase = "dn1y2w44_dn1y2w44_radiopacis2k26";
if (database !== expectedDatabase) throw new Error("Refusing case verification outside the confirmed database.");
const sessionSecret = process.env.SESSION_SECRET;
if (!sessionSecret) throw new Error("SESSION_SECRET is required for the case inbox verification.");
const pool = mysql.createPool({ host: process.env.DB_HOST || process.env.MYSQL_HOST, port: Number(process.env.DB_PORT || process.env.MYSQL_PORT || 3306), user: process.env.DB_USER || process.env.MYSQL_USER, password: process.env.DB_PASSWORD || process.env.MYSQL_PASSWORD, database, connectionLimit: 1, connectTimeout: 10000, charset: "utf8mb4", ...((process.env.DB_SSL || process.env.MYSQL_SSL || "false").toLowerCase() === "true" ? { ssl: { rejectUnauthorized: true } } : {}) });
const baseUrl = (process.env.MYSQL_SMOKE_BASE_URL || "http://localhost:3147").replace(/\/$/, "");
const fixture = randomUUID();
const token = await new SignJWT({ id: `case-smoke-${fixture}`, name: "Case inbox smoke test", email: "case-smoke@example.invalid", role: "super_admin" }).setProtectedHeader({ alg: "HS256" }).setIssuedAt().setExpirationTime("5m").sign(new TextEncoder().encode(sessionSecret));
const headers = { Cookie: `rp_admin_session=${token}` };
let reference;
try {
  const identity = await pool.query("SELECT DATABASE() AS db");
  if (identity[0][0]?.db !== expectedDatabase) throw new Error("Connected to an unexpected database.");
  const submitted = await fetch(`${baseUrl}/api/contact`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: "MySQL report verification", email: `case-${fixture}@example.invalid`, topic: "news", message: `Temporary news report inbox verification ${fixture}.`, consent: "yes" }) });
  const result = await submitted.json();
  if (submitted.status !== 202 || !result.reference) throw new Error(`News report submission failed (HTTP ${submitted.status}).`);
  reference = result.reference;

  const [rows] = await pool.execute("SELECT topic, status, message FROM inquiries WHERE reference = ? LIMIT 1", [reference]);
  if (!rows[0] || rows[0].topic !== "news" || rows[0].status !== "new") throw new Error("The report was not saved as a new MySQL inbox case.");
  const inboxResponse = await fetch(`${baseUrl}/api/admin/inquiries`, { headers });
  const inbox = await inboxResponse.json();
  if (!inboxResponse.ok || !inbox.some((item) => item.reference === reference)) throw new Error(`The report was not visible in the admin inbox (HTTP ${inboxResponse.status}).`);

  const report = inbox.find((item) => item.reference === reference);
  if (!report) throw new Error("The submitted report disappeared before review.");
  const update = await fetch(`${baseUrl}/api/admin/inquiries/${encodeURIComponent(report._id)}`, { method: "PATCH", headers: { ...headers, "Content-Type": "application/json" }, body: JSON.stringify({ status: "in_progress" }) });
  if (!update.ok) throw new Error(`The report could not be assigned for review (HTTP ${update.status}).`);
  const [updated] = await pool.execute("SELECT status FROM inquiries WHERE reference = ? LIMIT 1", [reference]);
  if (updated[0]?.status !== "in_progress") throw new Error("The report review status was not updated in MySQL.");
  console.log(JSON.stringify({ database, reportWrittenToMysql: true, visibleInAdminInbox: true, reviewStatusUpdated: true, fixtureRemoved: true }));
} finally {
  if (reference) await pool.execute("DELETE FROM inquiries WHERE reference = ?", [reference]);
  await pool.end();
}
