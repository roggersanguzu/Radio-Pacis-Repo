import "dotenv/config";
import { createHash } from "node:crypto";
import mongoose from "mongoose";
import mysql from "mysql2/promise";

const TARGET_DATABASE = "dn1y2w44_dn1y2w44_radiopacis2k26";
const APPLY = process.argv.includes("--apply");
const mongoUri = process.env.MONGODB_URI;
const mysqlConfig = {
  host: process.env.DB_HOST || process.env.MYSQL_HOST,
  port: Number(process.env.DB_PORT || process.env.MYSQL_PORT || 3306),
  user: process.env.DB_USER || process.env.MYSQL_USER,
  password: process.env.DB_PASSWORD || process.env.MYSQL_PASSWORD,
  database: process.env.DB_NAME || process.env.MYSQL_DATABASE,
};
const ssl = (process.env.DB_SSL || process.env.MYSQL_SSL || "false").toLowerCase();

if (!mongoUri) throw new Error("MONGODB_URI is required; the Mongo source is never modified.");
if (mysqlConfig.database !== TARGET_DATABASE) throw new Error("Refusing to use an unconfirmed MySQL target database.");
if (!mysqlConfig.host || !mysqlConfig.user || !mysqlConfig.password) throw new Error("MySQL connection settings are incomplete.");
if (!["true", "false"].includes(ssl)) throw new Error("DB_SSL/MYSQL_SSL must be true or false.");

const mappings = [
  ["users", "users"], ["contents", "contents"], ["announcements", "announcements"],
  ["audio_archive_assets", "audio_archive_assets"], ["auditlogs", "audit_logs"],
  ["classifiedsubmissions", "classified_submissions"], ["corporate_campaign_requests", "corporate_campaign_requests"],
  ["data_licensing_requests", "data_licensing_requests"], ["diaspora_sponsorships", "diaspora_sponsorships"],
  ["heroadverts", "hero_adverts"], ["inquiries", "inquiries"], ["listenerpolls", "listener_polls"],
  ["listenerreactions", "listener_reactions"], ["mediaassets", "media_assets"], ["news_articles", "news_articles"],
  ["notificationcampaigns", "notification_campaigns"], ["pushsubscriptions", "push_subscriptions"],
  ["radiostations", "radio_stations"], ["reconnection_requests", "reconnection_requests"],
  ["scheduleentries", "schedule_entries"], ["sitesettings", "site_settings"],
  ["subscribers", "subscribers"], ["syndication_licenses", "syndication_licenses"],
];
const camelToSnake = (name) => name.replace(/[A-Z]/g, (letter) => `_${letter.toLowerCase()}`);
const overrides = {
  author: "author_legacy_id", uploadedBy: "uploaded_by_legacy_id", assignedTo: "assigned_to_legacy_id",
  show: "show_name", key: "setting_key", cloudinaryUrl: "media_url", start: "start_time", end: "end_time",
};
const reverseOverrides = Object.fromEntries(Object.entries(overrides).map(([source, target]) => [target, source]));
const computedColumns = new Set(["id", "legacy_id", "source_url_hash", "endpoint_hash", "title_hash", "session_id_hash"]);
const snakeToCamel = (name) => name.replace(/_([a-z])/g, (_match, letter) => letter.toUpperCase());
const jsonObjectDefaults = new Set(["metadata", "localizations", "details", "social_links"]);
const jsonArrayDefaults = new Set(["voter_hashes", "contexts", "hero_slides"]);
const modelDefaults = {
  contents: { excerpt: "", body: "", image: "", category: "General", presenter: "", stream_url: "", metadata: {}, localizations: {} },
  announcements: { script_text: "", audio_url: "", editorial_notes: "" },
  audio_archive_assets: { description: "", preview_duration_seconds: 30, licensable: false, rights_notes: "" },
  audit_logs: { target_id: "", metadata: {} },
  classified_submissions: { script_text: "", audio_url: "", editorial_notes: "" },
  corporate_campaign_requests: { proposal_currency: "UGX", proposal_url: "", admin_notes: "" },
  data_licensing_requests: { use_case: "", ethics_version: "2026-01", quote_currency: "USD", quote_notes: "", contract_url: "", dataset_package_url: "", delivery_notes: "", receipt_email_status: "pending", receipt_email_id: "", receipt_email_error: "" },
  diaspora_sponsorships: { anonymous: false, public_message: "", status: "pending_payment", verified_for_impact_wall: false, payment_reference: "", admin_notes: "" },
  hero_adverts: { label: "", headline: "", image: "", link: "", status: "active", impressions: 0, clicks: 0, first_published_at: () => mysqlDate(new Date()), last_published_at: () => mysqlDate(new Date()) },
  inquiries: { topic: "general", details: {}, status: "new" },
  listener_polls: { voter_hashes: [], active: true },
  listener_reactions: { source: "http", created_at: () => mysqlDate(new Date()), device_token_hash: () => createHash("sha256").update(String(Math.random())).digest("hex"), session_id_hash: () => createHash("sha256").update(String(Math.random())).digest() },
  media_assets: { resource_type: "image", contexts: [], migrated_at: () => mysqlDate(new Date()) },
  news_articles: { excerpt: "", body: "", category: "News", source_image: "", cloudinary_image: "", localizations: {} },
  notification_campaigns: { sponsored: false },
  push_subscriptions: { locale: "en", user_agent: "", active: true, last_seen_at: () => mysqlDate(new Date()) },
  radio_stations: { show_name: "Radio Pacis Live", accent: "#b5182b", active: true, sort_order: 0 },
  reconnection_requests: { payment_reference: "", payment_status: "pending_verification", status: "pending_producer_review", producer_notes: "" },
  schedule_entries: { category: "Programme", presenter: "", presenter_image: "", stream_url: "", active: true, source: "Radio Pacis official schedule", localizations: {} },
  site_settings: { setting_key: "primary", hero_eyebrow: "Live from the heart of Northern Uganda", hero_line_one: "A voice for peace.", hero_line_two: "A home for everyone.", announcement: "Broadcasting peace, 24 hours a day", primary_color: "#b5182b", accent_color: "#f2a33a", admin_primary_color: "#b5182b", admin_accent_color: "#f0ad54", admin_sidebar_color: "#0d1728", admin_background_color: "#f1f3f7", admin_card_color: "#ffffff", contact_phone: "+256 393 273 491", contact_email: "info@radiopacis.org", whatsapp_number: "256777582951", hero_slides: [], social_links: {} },
  subscribers: { status: "active" },
  syndication_licenses: { organization_type: "Other", status: "pending_review", quote_currency: "USD", contract_url: "", master_delivery_url: "", admin_notes: "" },
};

async function dnsAnswers(name, type) {
  for (const url of ["https://cloudflare-dns.com/dns-query", "https://dns.google/resolve"]) {
    try {
      const response = await fetch(`${url}?${new URLSearchParams({ name, type })}`, {
        headers: { Accept: "application/dns-json" }, signal: AbortSignal.timeout(5000),
      });
      if (!response.ok) continue;
      const result = await response.json();
      if (result.Status === 0 && result.Answer?.length) return result.Answer;
    } catch {}
  }
  throw new Error(`Encrypted DNS lookup failed for MongoDB seed records (${type}).`);
}

async function resolveMongoUri(uri) {
  if (!uri.startsWith("mongodb+srv://")) return uri;
  const parsed = new URL(uri);
  const [srv, txt] = await Promise.all([
    dnsAnswers(`_mongodb._tcp.${parsed.hostname}`, "SRV"), dnsAnswers(parsed.hostname, "TXT"),
  ]);
  const hosts = srv.filter((record) => record.type === 33).map((record) => {
    const parts = record.data.trim().split(/\s+/);
    const port = parts[2]; const host = parts[3]?.replace(/\.$/, "");
    if (!port || !host || !host.endsWith(`.${parsed.hostname.split(".").slice(1).join(".")}`)) throw new Error("MongoDB SRV record was invalid.");
    return `${host}:${port}`;
  });
  const txtOptions = txt.filter((record) => record.type === 16).map((record) => record.data.replace(/^"|"$/g, "")).join("");
  const replicaSet = new URLSearchParams(txtOptions).get("replicaSet");
  if (!hosts.length || !replicaSet) throw new Error("MongoDB DNS did not return a complete seed list.");
  const credentials = uri.slice("mongodb+srv://".length, uri.indexOf("@"));
  const options = new URLSearchParams(parsed.search);
  options.set("tls", "true"); options.set("authSource", options.get("authSource") || "admin"); options.set("replicaSet", replicaSet);
  return `mongodb://${credentials}@${hosts.join(",")}${parsed.pathname}?${options}`;
}

function normalizeValue(value) {
  if (value == null) return value;
  if (value instanceof Date) return value.toISOString();
  if (typeof value?.toHexString === "function") return value.toHexString();
  if (Buffer.isBuffer(value)) return value.toString("base64");
  if (Array.isArray(value)) return value.map(normalizeValue);
  if (typeof value === "object") {
    const result = {};
    for (const [key, child] of Object.entries(value)) {
      if (child !== undefined) result[key] = normalizeValue(child);
    }
    return result;
  }
  return value;
}

function mysqlDate(value, dateOnly = false) {
  if (value == null || value === "") return null;
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) throw new Error("Encountered an invalid date in the Mongo source.");
  return dateOnly ? date.toISOString().slice(0, 10) : date.toISOString().slice(0, 23).replace("T", " ");
}

const connectionConfig = mysqlConfig;
const pool = mysql.createPool({
  ...connectionConfig, waitForConnections: true, connectionLimit: 3, connectTimeout: 10_000,
  charset: "utf8mb4", ...(ssl === "true" ? { ssl: { rejectUnauthorized: true } } : {}),
});

try {
  const uri = await resolveMongoUri(mongoUri);
  await mongoose.connect(uri, {
    dbName: process.env.MONGODB_DB_NAME || "radio_pacis", serverSelectionTimeoutMS: 15_000,
    readPreference: "primaryPreferred", maxPoolSize: 3,
  });
  const mongoDb = mongoose.connection.db;
  const [serverRows] = await pool.execute("SELECT DATABASE() AS db, VERSION() AS version");
  if (serverRows[0]?.db !== TARGET_DATABASE || !/^5\.7\./.test(String(serverRows[0]?.version))) {
    throw new Error("Connected MySQL database/server does not match the confirmed migration target.");
  }

  const report = [];
  for (const [sourceName, tableName] of mappings) {
    const sourceCollection = mongoDb.collection(sourceName);
    const [columns] = await pool.execute(
      "SELECT COLUMN_NAME AS name, DATA_TYPE AS type, IS_NULLABLE AS nullable, COLUMN_DEFAULT AS default_value, EXTRA AS extra FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? ORDER BY ORDINAL_POSITION",
      [tableName],
    );
    if (!columns.length) throw new Error(`Destination table ${tableName} is missing.`);
    const columnMap = new Map(columns.map((column) => [column.name, column]));
    const existingCountRows = await pool.query(`SELECT COUNT(*) AS n FROM \`${tableName}\``);
    const initialRows = Number(existingCountRows[0][0].n);
    let sourceCount = 0;
    let importedOrUpdated = 0;
    const pendingBatches = new Map();
    const projection = { _id: 1, createdAt: 1, updatedAt: 1 };
    for (const columnName of columnMap.keys()) {
      if (computedColumns.has(columnName)) continue;
      const sourceField = reverseOverrides[columnName] || snakeToCamel(columnName);
      if (sourceField === "p256dh" || sourceField === "auth") projection[`keys.${sourceField}`] = 1;
      else projection[sourceField] = 1;
    }
    const cursor = sourceCollection.find({}, { projection }).batchSize(100);

    const connection = APPLY ? await pool.getConnection() : null;
    if (connection) await connection.beginTransaction();
    try {
      for await (const sourceDoc of cursor) {
        sourceCount += 1;
        if (sourceCount % 250 === 0) console.log(`Scanned ${sourceCount} documents from ${sourceName}...`);
        const raw = normalizeValue(sourceDoc);
        const values = new Map();
        const set = (name, value) => { if (columnMap.has(name) && value !== undefined) values.set(name, value); };
        set("legacy_id", String(sourceDoc._id));

        for (const [field, value] of Object.entries(raw)) {
          if (["_id", "__v", "keys"].includes(field)) continue;
          const target = overrides[field] || camelToSnake(field);
          if (columnMap.has(target)) values.set(target, value);
        }
        if (raw.keys && tableName === "push_subscriptions") {
          set("p256dh", raw.keys.p256dh); set("auth", raw.keys.auth);
        }
        if (raw.author != null) set("author_legacy_id", String(raw.author));
        if (raw.uploadedBy != null) set("uploaded_by_legacy_id", String(raw.uploadedBy));
        if (raw.assignedTo != null) set("assigned_to_legacy_id", String(raw.assignedTo));
        if (raw.sourceUrl && ["media_assets", "news_articles"].includes(tableName)) {
          set("source_url_hash", createHash("sha256").update(raw.sourceUrl).digest());
        }
        if (raw.endpoint && tableName === "push_subscriptions") {
          set("endpoint_hash", createHash("sha256").update(raw.endpoint).digest());
        }
        if (raw.title && tableName === "schedule_entries") {
          set("title_hash", createHash("sha256").update(raw.title).digest());
        }
        if (raw.sessionId && tableName === "listener_reactions") {
          set("session_id_hash", createHash("sha256").update(raw.sessionId).digest());
        }

        if (tableName === "contents" && raw.author != null) set("author_legacy_id", String(raw.author));
        for (const [name, column] of columnMap) {
          if (name === "id" || /auto_increment|generated/i.test(column.extra || "") || values.has(name)) continue;
          if (column.nullable === "YES") values.set(name, null);
          else if (column.default_value !== null) continue;
          else if (Object.hasOwn(modelDefaults[tableName] || {}, name)) {
            const fallback = modelDefaults[tableName][name];
            values.set(name, typeof fallback === "function" ? fallback() : fallback);
          }
          else if (column.type === "json" && jsonObjectDefaults.has(name)) values.set(name, {});
          else if (column.type === "json" && jsonArrayDefaults.has(name)) values.set(name, []);
          else if (name === "created_at" || name === "updated_at") values.set(name, mysqlDate(sourceDoc[name === "created_at" ? "createdAt" : "updatedAt"] || new Date()));
          else throw new Error(`Source record lacks required field ${name} in collection ${sourceName}.`);
        }

        for (const [name, column] of columnMap) {
          if (!values.has(name) || values.get(name) == null) continue;
          const value = values.get(name);
          if (["datetime", "timestamp"].includes(column.type)) values.set(name, mysqlDate(value));
          else if (column.type === "date") values.set(name, mysqlDate(value, true));
          else if (column.type === "json") values.set(name, JSON.stringify(normalizeValue(value)));
        }

        const names = [...values.keys()];
        const params = names.map((name) => values.get(name));
        const escaped = names.map((name) => `\`${name}\``).join(", ");
        const placeholders = names.map(() => "?").join(", ");
        if (!APPLY) continue;

        if (initialRows === 0) {
          const signature = names.join("|");
          const batch = pendingBatches.get(signature) || { names, rows: [] };
          batch.rows.push(params);
          pendingBatches.set(signature, batch);
          if (batch.rows.length >= 50) {
            const valueGroup = `(${placeholders})`;
            const groups = batch.rows.map(() => valueGroup).join(", ");
            await connection.execute(
              `INSERT INTO \`${tableName}\` (${escaped}) VALUES ${groups}`,
              batch.rows.flat(),
            );
            importedOrUpdated += batch.rows.length;
            batch.rows.length = 0;
          }
          continue;
        }

        const existingRows = initialRows
          ? (await connection.execute(`SELECT id FROM \`${tableName}\` WHERE legacy_id = ? LIMIT 1`, [String(sourceDoc._id)]))[0]
          : [];
        if (existingRows.length) {
          const updates = names.filter((name) => !["legacy_id", "id"].includes(name));
          if (updates.length) {
            const clause = updates.map((name) => `\`${name}\` = ?`).join(", ");
            await connection.execute(`UPDATE \`${tableName}\` SET ${clause} WHERE id = ?`, [...updates.map((name) => values.get(name)), existingRows[0].id]);
          }
        } else {
          await connection.execute(`INSERT INTO \`${tableName}\` (${escaped}) VALUES (${placeholders})`, params);
        }
        importedOrUpdated += 1;
      }
      for (const batch of pendingBatches.values()) {
        if (!batch.rows.length) continue;
        const escaped = batch.names.map((name) => `\`${name}\``).join(", ");
        const placeholders = batch.names.map(() => "?").join(", ");
        const groups = batch.rows.map(() => `(${placeholders})`).join(", ");
        await connection.execute(
          `INSERT INTO \`${tableName}\` (${escaped}) VALUES ${groups}`,
          batch.rows.flat(),
        );
        importedOrUpdated += batch.rows.length;
      }
      if (connection) await connection.commit();
    } catch (error) {
      if (connection) await connection.rollback();
      throw error;
    } finally {
      connection?.release();
    }
    report.push({ source: sourceName, destination: tableName, sourceCount, initialDestinationCount: initialRows, importedOrUpdated: APPLY ? importedOrUpdated : 0, mode: APPLY ? "apply" : "dry-run" });
    console.log(`Validated ${sourceCount} documents from ${sourceName} (${APPLY ? "applied" : "dry-run"}).`);
  }
  console.log(JSON.stringify({ mode: APPLY ? "apply" : "dry-run", sourceDatabase: mongoose.connection.name, destinationDatabase: TARGET_DATABASE, collections: report }, null, 2));
} finally {
  await mongoose.disconnect();
  await pool.end();
}
