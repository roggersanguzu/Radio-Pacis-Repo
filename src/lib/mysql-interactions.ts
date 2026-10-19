import "server-only";
import { createHash } from "node:crypto";
import type { ExecuteValues, RowDataPacket } from "mysql2/promise";
import { getMysqlPool, mysqlQuery } from "@/lib/mysql";

const todayKampala = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Kampala" }).format(new Date());
const defaultPollOptions = [{ label: "Youth employment", votes: 0 }, { label: "Public health", votes: 0 }, { label: "Education", votes: 0 }, { label: "Roads and transport", votes: 0 }];
function parseJson(value: unknown) { if (typeof value === "string") { try { return JSON.parse(value); } catch { return []; } } return value ?? []; }
function pollDto(row: RowDataPacket) { return { _id: String(row.legacy_id || row.id), question: row.question, options: parseJson(row.options), activeDate: String(row.active_date), active: Boolean(row.active), createdAt: row.created_at, updatedAt: row.updated_at }; }

export async function mysqlCurrentPoll() {
  const date = todayKampala();
  await getMysqlPool().execute("INSERT INTO listener_polls (question, options, active_date, voter_hashes, active) VALUES (?, ?, ?, JSON_ARRAY(), 1) ON DUPLICATE KEY UPDATE active_date = VALUES(active_date)", ["Which community issue should today’s broadcast discuss?", JSON.stringify(defaultPollOptions), date]);
  const rows = await mysqlQuery<RowDataPacket[]>("SELECT * FROM listener_polls WHERE active_date = ? LIMIT 1", [date]);
  return rows[0] ? pollDto(rows[0]) : null;
}
export async function mysqlVotePoll(option: number, voter: string) {
  const date = todayKampala();
  const [result] = await getMysqlPool().execute("UPDATE listener_polls SET options = JSON_SET(options, ?, COALESCE(JSON_EXTRACT(options, ?), 0) + 1), voter_hashes = JSON_ARRAY_APPEND(voter_hashes, '$', ?) WHERE active_date = ? AND active = 1 AND JSON_CONTAINS(voter_hashes, JSON_QUOTE(?), '$') = 0 AND JSON_LENGTH(options) > ?", [`$[${option}].votes`, `$[${option}].votes`, voter, date, voter, option]);
  if (!(result as { affectedRows: number }).affectedRows) return null;
  return mysqlCurrentPoll();
}

export async function mysqlRecordReaction(station: string, reaction: string, sessionId: string, source = "http") {
  const device = createHash("sha256").update(`${sessionId}:${station}`).digest("hex");
  await getMysqlPool().execute("INSERT INTO listener_reactions (station, reaction, session_id, session_id_hash, device_token_hash, source) VALUES (?, ?, ?, UNHEX(SHA2(?, 256)), ?, ?) ON DUPLICATE KEY UPDATE reaction = VALUES(reaction), created_at = UTC_TIMESTAMP(3)", [station, reaction, sessionId.slice(0, 80), sessionId.slice(0, 80), device, source]);
}
export async function mysqlReactionStats(station: string) {
  const [recent, totals, dailyRows] = await Promise.all([
    mysqlQuery<RowDataPacket[]>("SELECT reaction, created_at FROM listener_reactions WHERE station = ? AND created_at >= DATE_SUB(UTC_TIMESTAMP(3), INTERVAL 60 SECOND) ORDER BY created_at", [station]),
    mysqlQuery<RowDataPacket[]>("SELECT reaction, COUNT(*) AS count FROM listener_reactions WHERE station = ? GROUP BY reaction", [station]),
    mysqlQuery<RowDataPacket[]>("SELECT DATE_FORMAT(CONVERT_TZ(created_at, '+00:00', '+03:00'), '%Y-%m-%d') AS day, reaction, COUNT(*) AS count, MIN(created_at) AS first_at, MAX(created_at) AS last_at FROM listener_reactions WHERE station = ? AND created_at >= DATE_SUB(UTC_TIMESTAMP(3), INTERVAL 7 DAY) GROUP BY day, reaction ORDER BY day DESC", [station]),
  ]);
  return { recent, totals, dailyRows };
}

export async function mysqlUpsertSubscriber(email: string) {
  await getMysqlPool().execute("INSERT INTO subscribers (email, status) VALUES (?, 'active') ON DUPLICATE KEY UPDATE status = 'active', updated_at = UTC_TIMESTAMP(3)", [email]);
}

export async function mysqlCreateInquiry(input: { reference: string; name: string; email: string; phone?: string; topic: string; message: string; details?: Record<string, unknown> }) {
  await getMysqlPool().execute("INSERT INTO inquiries (reference, name, email, phone, topic, message, details, status) VALUES (?, ?, ?, ?, ?, ?, ?, 'new')", [input.reference, input.name, input.email, input.phone || null, input.topic, input.message, JSON.stringify(input.details || {})]);
}

export async function mysqlGetSettings() {
  const globalCache = globalThis as typeof globalThis & { radioPacisSettingsCache?: { expiresAt: number; value: Awaited<ReturnType<typeof readMysqlSettings>> }; radioPacisSettingsPending?: Promise<Awaited<ReturnType<typeof readMysqlSettings>>> };
  if (globalCache.radioPacisSettingsCache && globalCache.radioPacisSettingsCache.expiresAt > Date.now()) return globalCache.radioPacisSettingsCache.value;
  if (globalCache.radioPacisSettingsPending) return globalCache.radioPacisSettingsPending;
  globalCache.radioPacisSettingsPending = readMysqlSettings();
  try {
    const value = await globalCache.radioPacisSettingsPending;
    globalCache.radioPacisSettingsCache = { value, expiresAt: Date.now() + 10_000 };
    return value;
  } finally { delete globalCache.radioPacisSettingsPending; }
}

async function readMysqlSettings() {
  const rows = await mysqlQuery<RowDataPacket[]>("SELECT * FROM site_settings WHERE setting_key = 'primary' LIMIT 1");
  const row = rows[0];
  if (!row) return null;
  const json = (value: unknown) => parseJson(value);
  return { key: row.setting_key, heroEyebrow: row.hero_eyebrow, heroLineOne: row.hero_line_one, heroLineTwo: row.hero_line_two, heroDescription: row.hero_description, announcement: row.announcement, primaryColor: row.primary_color, accentColor: row.accent_color, adminPrimaryColor: row.admin_primary_color, adminAccentColor: row.admin_accent_color, adminSidebarColor: row.admin_sidebar_color, adminBackgroundColor: row.admin_background_color, adminCardColor: row.admin_card_color, contactPhone: row.contact_phone, contactEmail: row.contact_email, whatsappNumber: row.whatsapp_number, heroSlides: json(row.hero_slides), socialLinks: json(row.social_links) };
}

const settingsColumnMap: Record<string,string> = { heroEyebrow:"hero_eyebrow", heroLineOne:"hero_line_one", heroLineTwo:"hero_line_two", heroDescription:"hero_description", announcement:"announcement", primaryColor:"primary_color", accentColor:"accent_color", adminPrimaryColor:"admin_primary_color", adminAccentColor:"admin_accent_color", adminSidebarColor:"admin_sidebar_color", adminBackgroundColor:"admin_background_color", adminCardColor:"admin_card_color", contactPhone:"contact_phone", contactEmail:"contact_email", whatsappNumber:"whatsapp_number", heroSlides:"hero_slides", socialLinks:"social_links" };
export async function mysqlSaveSettings(input: Record<string, unknown>) {
  const keys = Object.keys(input).filter((key) => key in settingsColumnMap);
  const values: ExecuteValues[] = keys.map((key) => ["heroSlides", "socialLinks"].includes(key) ? JSON.stringify(input[key] ?? (key === "heroSlides" ? [] : {})) : input[key] as ExecuteValues);
  await getMysqlPool().execute("INSERT INTO site_settings (setting_key, hero_eyebrow, hero_line_one, hero_line_two, hero_description, announcement, primary_color, accent_color, admin_primary_color, admin_accent_color, admin_sidebar_color, admin_background_color, admin_card_color, contact_phone, contact_email, whatsapp_number, hero_slides, social_links) VALUES ('primary', 'Live from the heart of Northern Uganda', 'A voice for peace.', 'A home for everyone.', NULL, 'Broadcasting peace, 24 hours a day', '#b5182b', '#f2a33a', '#b5182b', '#f0ad54', '#0d1728', '#f1f3f7', '#ffffff', '+256 393 273 491', 'info@radiopacis.org', '256777582951', JSON_ARRAY(), JSON_OBJECT()) ON DUPLICATE KEY UPDATE setting_key = VALUES(setting_key)");
  if (keys.length) await getMysqlPool().execute(`UPDATE site_settings SET ${keys.map((key) => `\`${settingsColumnMap[key]}\` = ?`).join(", ")} WHERE setting_key = 'primary'`, values);
  const globalCache = globalThis as typeof globalThis & { radioPacisSettingsCache?: { expiresAt: number; value: unknown } };
  delete globalCache.radioPacisSettingsCache;
  return mysqlGetSettings();
}

export async function mysqlListStations(activeOnly = false) {
  const rows = await mysqlQuery<RowDataPacket[]>(`SELECT * FROM radio_stations ${activeOnly ? "WHERE active = 1" : ""} ORDER BY sort_order`);
  return rows.map((row) => ({ _id: String(row.legacy_id || row.id), frequency: row.frequency, location: row.location, show: row.show_name, tagline: row.tagline, accent: row.accent, stream: row.stream, active: Boolean(row.active), sortOrder: row.sort_order, createdAt: row.created_at, updatedAt: row.updated_at }));
}

export async function mysqlWeeklySchedule(activeOnly = true) {
  const rows = await mysqlQuery<RowDataPacket[]>(`SELECT * FROM schedule_entries ${activeOnly ? "WHERE active = 1" : ""} ORDER BY day, frequency, start_minutes`);
  return rows.map((row) => ({ _id: String(row.legacy_id || row.id), day: row.day, frequency: row.frequency, title: row.title, category: row.category, presenter: row.presenter, presenterImage: row.presenter_image, streamUrl: row.stream_url, start: row.start_time, end: row.end_time, startMinutes: row.start_minutes, endMinutes: row.end_minutes, active: Boolean(row.active), source: row.source, localizations: parseJson(row.localizations) }));
}

export async function mysqlReplaceSchedule(entries: Array<Record<string, unknown>>) {
  const connection = await getMysqlPool().getConnection();
  try {
    await connection.beginTransaction();
    await connection.execute("DELETE FROM schedule_entries");
    for (const entry of entries) {
      const title = String(entry.title || "");
      const minutesHash = createHash("sha256").update(title).digest();
      await connection.execute("INSERT INTO schedule_entries (day, frequency, title, title_hash, category, presenter, presenter_image, stream_url, start_time, end_time, start_minutes, end_minutes, active, source, localizations) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)", [entry.day as ExecuteValues, entry.frequency as ExecuteValues, title, minutesHash, String(entry.category || "Programme"), String(entry.presenter || ""), String(entry.presenterImage || ""), String(entry.streamUrl || ""), String(entry.start as string), String(entry.end as string), Number(entry.startMinutes), Number(entry.endMinutes), entry.active === false ? 0 : 1, "Radio Pacis official schedule", JSON.stringify(entry.localizations || {})]);
    }
    await connection.commit();
  } catch (error) { await connection.rollback(); throw error; }
  finally { connection.release(); }
}

export async function mysqlUpdateStation(id: string, fields: Record<string, unknown>) {
  const columnMap: Record<string,string> = { frequency:"frequency", location:"location", show:"show_name", tagline:"tagline", accent:"accent", stream:"stream", active:"active", sortOrder:"sort_order" };
  const keys = Object.keys(fields).filter((key) => key in columnMap);
  if (!keys.length) return null;
  await getMysqlPool().execute(`UPDATE radio_stations SET ${keys.map((key) => `\`${columnMap[key]}\` = ?`).join(", ")} WHERE legacy_id = ? OR CAST(id AS CHAR) = ?`, [...keys.map((key) => fields[key] as ExecuteValues), id, id]);
  const rows = await mysqlQuery<RowDataPacket[]>("SELECT * FROM radio_stations WHERE legacy_id = ? OR CAST(id AS CHAR) = ? LIMIT 1", [id, id]);
  const row = rows[0];
  return row ? { _id: String(row.legacy_id || row.id), frequency: row.frequency, location: row.location, show: row.show_name, tagline: row.tagline, accent: row.accent, stream: row.stream, active: Boolean(row.active), sortOrder: row.sort_order, createdAt: row.created_at, updatedAt: row.updated_at } : null;
}

export async function mysqlUpsertPush(input: { endpoint: string; p256dh: string; auth: string; locale: string; userAgent: string }) {
  await getMysqlPool().execute("INSERT INTO push_subscriptions (endpoint, endpoint_hash, p256dh, auth, locale, user_agent, active, last_seen_at) VALUES (?, UNHEX(SHA2(?, 256)), ?, ?, ?, ?, 1, UTC_TIMESTAMP(3)) ON DUPLICATE KEY UPDATE p256dh = VALUES(p256dh), auth = VALUES(auth), locale = VALUES(locale), user_agent = VALUES(user_agent), active = 1, last_seen_at = UTC_TIMESTAMP(3)", [input.endpoint, input.endpoint, input.p256dh, input.auth, input.locale, input.userAgent]);
}

export async function mysqlDeactivatePush(endpoint: string) { await getMysqlPool().execute("UPDATE push_subscriptions SET active = 0 WHERE endpoint_hash = UNHEX(SHA2(?, 256))", [endpoint]); }
