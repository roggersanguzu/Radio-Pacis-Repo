import "dotenv/config";
import mysql from "mysql2/promise";

const env = {
  host: process.env.DB_HOST || process.env.MYSQL_HOST,
  port: Number(process.env.DB_PORT || process.env.MYSQL_PORT || 3306),
  user: process.env.DB_USER || process.env.MYSQL_USER,
  password: process.env.DB_PASSWORD || process.env.MYSQL_PASSWORD,
  database: process.env.DB_NAME || process.env.MYSQL_DATABASE,
  ssl: process.env.DB_SSL || process.env.MYSQL_SSL || "false",
};
const sslSetting = env.ssl.toLowerCase();
if (!["true", "false"].includes(sslSetting)) throw new Error("DB_SSL must be either true or false.");
const pool = mysql.createPool({
  host: env.host,
  port: env.port,
  user: env.user,
  password: env.password,
  database: env.database,
  waitForConnections: true,
  connectionLimit: 1,
  connectTimeout: 10_000,
  charset: "utf8mb4",
  ...(sslSetting === "true" ? { ssl: { rejectUnauthorized: true } } : {}),
});

try {
  for (const key of ["host", "user", "password", "database"]) {
    if (!env[key]?.trim()) throw new Error(`MySQL ${key} is required (DB_* or MYSQL_* setting).`);
  }
  const [rows] = await pool.execute("SELECT DATABASE() AS database_name, VERSION() AS server_version");
  const result = rows[0];
  const expected = env.database;
  if (result.database_name !== expected) {
    throw new Error(`Connected to an unexpected database (${result.database_name || "none"}).`);
  }
  const [tables] = await pool.execute(
    "SELECT TABLE_NAME AS table_name FROM information_schema.TABLES WHERE TABLE_SCHEMA = DATABASE() AND TABLE_TYPE = 'BASE TABLE' ORDER BY TABLE_NAME",
  );
  const counts = {};
  for (const { table_name: tableName } of tables) {
    const escaped = `\`${String(tableName).replaceAll("`", "``")}\``;
    const [countRows] = await pool.query(`SELECT COUNT(*) AS row_count FROM ${escaped}`);
    counts[tableName] = Number(countRows[0].row_count);
  }
  console.log(JSON.stringify({ connected: true, database: result.database_name, serverVersion: result.server_version, existingTableCount: tables.length, rowCounts: counts }));
  if (process.env.CONTENT_STORAGE === "mysql") {
    const requiredTables = [
      "announcements", "audio_archive_assets", "audit_logs", "classified_submissions",
      "contents", "content_comments", "corporate_campaign_requests", "data_licensing_requests",
      "diaspora_sponsorships", "hero_adverts", "inquiries", "listener_polls",
      "listener_reactions", "media_assets", "news_articles", "notification_campaigns",
      "push_subscriptions", "radio_stations", "reconnection_requests", "schedule_entries",
      "site_settings", "subscribers", "syndication_licenses", "users",
    ];
    const present = new Set(tables.map(({ table_name }) => String(table_name)));
    const missing = requiredTables.filter((tableName) => !present.has(tableName));
    if (missing.length) throw new Error(`CONTENT_STORAGE=mysql but required tables are missing: ${missing.join(", ")}. Run the reviewed schema migrations first.`);
    console.log(JSON.stringify({ contentStorage: "mysql", requiredTables: "present", counts: Object.fromEntries(requiredTables.map((tableName) => [tableName, counts[tableName]])) }));
  }
} catch (error) {
  const failure = error && typeof error === "object" ? error : undefined;
  const code = failure && "code" in failure ? String(failure.code) : "";
  const message = error instanceof Error ? error.message : String(error);
  if (code === "ECONNREFUSED") {
    console.error(
      `MySQL refused the connection at ${env.host}:${env.port}. Check that MYSQL_HOST/DB_HOST is the database server hostname (not localhost unless the app runs on that same server), that the port is correct, and that Remote MySQL allows this client IP.`,
    );
  } else if (["ENOTFOUND", "ETIMEDOUT", "EHOSTUNREACH"].includes(code)) {
    console.error(
      `Cannot reach the MySQL server at ${env.host}:${env.port} (${code}). Confirm the hostname, port, Remote MySQL access, and IP allow-list with your host.`,
    );
  } else if (["ER_ACCESS_DENIED_ERROR", "ER_DBACCESS_DENIED_ERROR"].includes(code)) {
    console.error(
      `MySQL rejected the configured user or database access (${code}). Verify MYSQL_USER, MYSQL_PASSWORD, and that the user is assigned privileges for MYSQL_DATABASE.`,
    );
  } else {
    console.error(code ? `MySQL connection failed (${code}).` : message || "MySQL connection verification failed.");
  }
  process.exitCode = 1;
} finally {
  await pool.end();
}
