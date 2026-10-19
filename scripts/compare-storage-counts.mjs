import "dotenv/config";
import mongoose from "mongoose";
import mysql from "mysql2/promise";

const target = "dn1y2w44_dn1y2w44_radiopacis2k26";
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
const spotChecks = [
  ["users", "users", { name: "name", email: "email", role: "role", status: "status" }],
  ["contents", "contents", { title: "title", slug: "slug", type: "type", status: "status", body: "body", image: "image" }],
  ["mediaassets", "media_assets", { sourceUrl: "source_url", cloudinaryUrl: "media_url", publicId: "public_id", resourceType: "resource_type" }],
  ["news_articles", "news_articles", { sourceUrl: "source_url", title: "title", slug: "slug", body: "body", ingestionMethod: "ingestion_method" }],
  ["radiostations", "radio_stations", { frequency: "frequency", location: "location", show: "show_name", stream: "stream" }],
  ["scheduleentries", "schedule_entries", { day: "day", frequency: "frequency", title: "title", start: "start_time", end: "end_time" }],
];
const mysqlConfig = {
  host: process.env.DB_HOST || process.env.MYSQL_HOST,
  port: Number(process.env.DB_PORT || process.env.MYSQL_PORT || 3306),
  user: process.env.DB_USER || process.env.MYSQL_USER,
  password: process.env.DB_PASSWORD || process.env.MYSQL_PASSWORD,
  database: process.env.DB_NAME || process.env.MYSQL_DATABASE,
  ssl: (process.env.DB_SSL || process.env.MYSQL_SSL || "false").toLowerCase(),
};
if (mysqlConfig.database !== target) throw new Error("Refusing to inspect an unexpected MySQL database.");
if (!process.env.MONGODB_URI) throw new Error("MONGODB_URI is required to inspect the source database.");

const { ssl, ...connectionConfig } = mysqlConfig;
const pool = mysql.createPool({
  ...connectionConfig,
  waitForConnections: true,
  connectionLimit: 1,
  connectTimeout: 10_000,
  charset: "utf8mb4",
  ...(ssl === "true" ? { ssl: { rejectUnauthorized: true } } : {}),
});

async function dnsAnswers(name, type) {
  for (const url of ["https://cloudflare-dns.com/dns-query", "https://dns.google/resolve"]) {
    try {
      const response = await fetch(`${url}?${new URLSearchParams({ name, type })}`, {
        headers: { Accept: "application/dns-json" },
        signal: AbortSignal.timeout(5000),
      });
      if (!response.ok) continue;
      const result = await response.json();
      if (result.Status === 0 && result.Answer?.length) return result.Answer;
    } catch {}
  }
  throw new Error(`Encrypted DNS lookup failed for MongoDB seed records (${type}).`);
}

async function mongoUriWithSrvFallback(uri) {
  if (!uri.startsWith("mongodb+srv://")) return uri;
  const parsed = new URL(uri);
  const [srv, txt] = await Promise.all([
    dnsAnswers(`_mongodb._tcp.${parsed.hostname}`, "SRV"),
    dnsAnswers(parsed.hostname, "TXT"),
  ]);
  const hosts = srv.filter((record) => record.type === 33).map((record) => {
    const [priority, weight, port, host] = record.data.trim().split(/\s+/);
    if (!priority || !weight || !port || !host) throw new Error("MongoDB SRV record was incomplete.");
    return `${host.replace(/\.$/, "")}:${port}`;
  });
  const txtOptions = txt.filter((record) => record.type === 16).map((record) => record.data.replace(/^"|"$/g, "")).join("");
  const replicaSet = new URLSearchParams(txtOptions).get("replicaSet");
  if (!hosts.length || !replicaSet) throw new Error("MongoDB DNS did not return a complete seed list.");
  const credentials = uri.slice("mongodb+srv://".length, uri.indexOf("@"));
  const options = new URLSearchParams(parsed.search);
  options.set("tls", "true");
  options.set("authSource", options.get("authSource") || "admin");
  options.set("replicaSet", replicaSet);
  return `mongodb://${credentials}@${hosts.join(",")}${parsed.pathname}?${options}`;
}

try {
  const mongoUri = await mongoUriWithSrvFallback(process.env.MONGODB_URI);
  await mongoose.connect(mongoUri, {
    dbName: process.env.MONGODB_DB_NAME || "radio_pacis",
    serverSelectionTimeoutMS: 10_000,
    readPreference: "primaryPreferred",
    maxPoolSize: 2,
  });
  const sourceDb = mongoose.connection.db;
  const collections = await sourceDb.listCollections({}, { nameOnly: true }).toArray();
  const collectionNames = new Set(collections.map((collection) => collection.name));
  const parity = [];
  for (const [sourceName, tableName] of mappings) {
    if (!collectionNames.has(sourceName)) throw new Error(`Mongo collection ${sourceName} is missing.`);
    const sourceIds = (await sourceDb.collection(sourceName).distinct("_id")).map(String);
    const safeName = `\`${String(tableName).replaceAll("`", "``")}\``;
    const [rows] = await pool.query(`SELECT legacy_id FROM ${safeName}`);
    const destinationIds = rows.map((row) => String(row.legacy_id));
    const destinationSet = new Set(destinationIds);
    const sourceSet = new Set(sourceIds);
    parity.push({
      source: sourceName,
      destination: tableName,
      sourceCount: sourceIds.length,
      destinationCount: destinationIds.length,
      missingInMysql: sourceIds.filter((id) => !destinationSet.has(id)).length,
      extraInMysql: destinationIds.filter((id) => !sourceSet.has(id)).length,
    });
  }
  const matches = parity.every((item) => item.sourceCount === item.destinationCount && item.missingInMysql === 0 && item.extraInMysql === 0);
  const fieldChecks = [];
  for (const [sourceName, tableName, fields] of spotChecks) {
    const documents = await sourceDb.collection(sourceName).find({}, {
      projection: { _id: 1, ...Object.fromEntries(Object.keys(fields).map((field) => [field, 1])) },
    }).limit(3).toArray();
    const table = `\`${tableName}\``;
    const columnNames = Object.values(fields).map((name) => `\`${name}\``).join(", ");
    let checked = 0;
    let mismatches = 0;
    for (const document of documents) {
      const [rows] = await pool.execute(`SELECT ${columnNames} FROM ${table} WHERE legacy_id = ? LIMIT 1`, [String(document._id)]);
      if (!rows.length) { mismatches += 1; continue; }
      checked += 1;
      for (const [sourceField, mysqlField] of Object.entries(fields)) {
        const sourceValue = document[sourceField] == null ? null : String(document[sourceField]);
        const mysqlValue = rows[0][mysqlField] == null ? null : String(rows[0][mysqlField]);
        if (sourceValue !== mysqlValue) mismatches += 1;
      }
    }
    fieldChecks.push({ source: sourceName, sampleDocuments: checked, fieldMismatches: mismatches });
  }
  const fieldsMatch = fieldChecks.every((check) => check.fieldMismatches === 0);
  console.log(JSON.stringify({
    sourceDatabase: mongoose.connection.name,
    sourceCollectionCount: collections.length,
    destinationDatabase: target,
    parity,
    identityParity: matches,
    representativeFieldChecks: fieldChecks,
    representativeFieldsMatch: fieldsMatch,
  }, null, 2));
  if (!matches || !fieldsMatch) process.exitCode = 2;
} finally {
  await mongoose.disconnect();
  await pool.end();
}
