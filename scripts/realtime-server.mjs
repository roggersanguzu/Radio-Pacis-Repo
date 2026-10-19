import { createHash, randomUUID } from "node:crypto";
import { createServer } from "node:http";
import { Server } from "socket.io";
import mysql from "mysql2/promise";
import mongoose from "mongoose";

try { process.loadEnvFile(".env"); } catch {}
try { process.loadEnvFile(".env.local"); } catch {}

const port = Number(process.env.REALTIME_PORT || 3101);
const useMysql = process.env.CONTENT_STORAGE === "mysql";
const allowed = (process.env.REALTIME_ALLOWED_ORIGINS || process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").split(",").map(value => value.trim());
let mysqlPool;
let Reaction;

if (useMysql) {
  const host = process.env.DB_HOST || process.env.MYSQL_HOST;
  const user = process.env.DB_USER || process.env.MYSQL_USER;
  const password = process.env.DB_PASSWORD || process.env.MYSQL_PASSWORD;
  const database = process.env.DB_NAME || process.env.MYSQL_DATABASE;
  if (!host || !user || !password || !database) throw new Error("DB_HOST, DB_USER, DB_PASSWORD and DB_NAME are required for MySQL realtime storage.");
  const ssl = String(process.env.DB_SSL || process.env.MYSQL_SSL || "false").toLowerCase();
  if (!["true", "false"].includes(ssl)) throw new Error("DB_SSL must be true or false.");
  mysqlPool = mysql.createPool({ host, user, password, database, port: Number(process.env.DB_PORT || process.env.MYSQL_PORT || 3306), connectionLimit: 2, waitForConnections: true, queueLimit: 20, connectTimeout: 10000, charset: "utf8mb4", ...(ssl === "true" ? { ssl: { rejectUnauthorized: true } } : {}) });
  await mysqlPool.query("SELECT 1");
  await mysqlPool.execute("DELETE FROM listener_reactions WHERE created_at < DATE_SUB(UTC_TIMESTAMP(3), INTERVAL 7 DAY)");
  const cleanup = setInterval(() => mysqlPool.execute("DELETE FROM listener_reactions WHERE created_at < DATE_SUB(UTC_TIMESTAMP(3), INTERVAL 7 DAY)").catch(error => console.error("Reaction retention cleanup failed", error.message)), 24 * 60 * 60 * 1000);
  cleanup.unref();
} else {
  await mongoose.connect(process.env.MONGODB_URI, { dbName: process.env.MONGODB_DB_NAME || "radio_pacis" });
  Reaction = mongoose.models.ListenerReaction || mongoose.model("ListenerReaction", new mongoose.Schema({ station: String, reaction: { type: String, enum: ["agree", "clap", "sad", "fire"] }, sessionId: String, source: String, createdAt: { type: Date, default: Date.now, expires: 604800 } }, { strict: true }));
}

async function saveReaction(station, reaction, sessionId) {
  if (!useMysql) return Reaction.create({ station, reaction, sessionId, source: "socket" });
  const deviceHash = createHash("sha256").update(`${sessionId}:${station}`).digest("hex");
  await mysqlPool.execute("INSERT INTO listener_reactions (legacy_id, station, reaction, session_id, session_id_hash, device_token_hash, source) VALUES (?, ?, ?, ?, UNHEX(SHA2(?, 256)), ?, 'socket') ON DUPLICATE KEY UPDATE reaction=VALUES(reaction), created_at=UTC_TIMESTAMP(3)", [`mysql-${randomUUID()}`, station, reaction, sessionId.slice(0, 80), sessionId.slice(0, 80), deviceHash]);
  return { createdAt: new Date() };
}

const server = createServer((_, response) => { response.writeHead(200, { "Content-Type": "application/json" }); response.end(JSON.stringify({ ok: true, service: "radio-pacis-realtime", storage: useMysql ? "mysql" : "mongodb" })); });
const io = new Server(server, { cors: { origin: allowed, methods: ["GET", "POST"] }, transports: ["websocket", "polling"] });

io.on("connection", socket => {
  let count = 0;
  let reset = Date.now() + 60_000;
  socket.on("station:join", station => {
    if (typeof station !== "string") return;
    for (const room of socket.rooms) if (room !== socket.id) socket.leave(room);
    socket.join(`station:${station.slice(0, 40)}`);
  });
  socket.on("reaction:send", async (payload, ack) => {
    try {
      if (Date.now() > reset) { count = 0; reset = Date.now() + 60_000; }
      if (++count > 30) throw new Error("Rate limit exceeded");
      const station = String(payload?.station || "").slice(0, 40);
      const reaction = String(payload?.reaction || "");
      if (!station || !["agree", "clap", "sad", "fire"].includes(reaction)) throw new Error("Invalid reaction");
      const sessionId = String(payload?.sessionId || socket.id).slice(0, 80);
      const item = await saveReaction(station, reaction, sessionId);
      io.to(`station:${station}`).emit("reaction:update", { station, reaction, createdAt: item.createdAt });
      ack?.({ ok: true });
    } catch (error) { ack?.({ ok: false, error: error instanceof Error ? error.message : "Reaction could not be saved." }); }
  });
});

server.listen(port, () => console.log(`Radio Pacis realtime server listening on :${port} using ${useMysql ? "MySQL" : "MongoDB"}`));

async function shutdown() {
  io.close();
  if (mysqlPool) await mysqlPool.end();
  if (mongoose.connection.readyState) await mongoose.disconnect();
  process.exit(0);
}
process.once("SIGINT", shutdown);
process.once("SIGTERM", shutdown);
