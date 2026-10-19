import "server-only";
import mysql, {
  type ExecuteValues,
  type Pool,
  type PoolOptions,
  type RowDataPacket,
} from "mysql2/promise";

type MysqlGlobal = typeof globalThis & { radioPacisMysqlPool?: Pool };

function required(name: string) {
  const aliases: Record<string, string> = {
    DB_HOST: "MYSQL_HOST",
    DB_PORT: "MYSQL_PORT",
    DB_USER: "MYSQL_USER",
    DB_PASSWORD: "MYSQL_PASSWORD",
    DB_NAME: "MYSQL_DATABASE",
    DB_SSL: "MYSQL_SSL",
  };
  const value = (process.env[name] || process.env[aliases[name] || ""])?.trim();
  if (!value) throw new Error(`${name} is required for MySQL connections.`);
  return value;
}

export function getMysqlPool() {
  const globalWithPool = globalThis as MysqlGlobal;
  if (globalWithPool.radioPacisMysqlPool)
    return globalWithPool.radioPacisMysqlPool;

  const port = Number(process.env.DB_PORT || process.env.MYSQL_PORT || 3306);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error("DB_PORT must be a valid TCP port.");
  }
  const sslSetting = (process.env.DB_SSL || process.env.MYSQL_SSL || "false").toLowerCase();
  if (!["true", "false"].includes(sslSetting)) {
    throw new Error("DB_SSL must be either true or false.");
  }
  const connectionLimit = Number(process.env.DB_CONNECTION_LIMIT || 5);
  if (
    !Number.isInteger(connectionLimit) ||
    connectionLimit < 1 ||
    connectionLimit > 20
  ) {
    throw new Error("DB_CONNECTION_LIMIT must be an integer from 1 to 20.");
  }

  const options: PoolOptions = {
    host: required("DB_HOST"),
    port,
    user: required("DB_USER"),
    password: required("DB_PASSWORD"),
    database: required("DB_NAME"),
    waitForConnections: true,
    connectionLimit,
    maxIdle: Math.min(2, connectionLimit),
    idleTimeout: 60_000,
    queueLimit: 20,
    connectTimeout: 10_000,
    enableKeepAlive: true,
    disableEval: true,
    decimalNumbers: true,
    charset: "utf8mb4",
    ...(sslSetting === "true" ? { ssl: { rejectUnauthorized: true } } : {}),
  };
  globalWithPool.radioPacisMysqlPool = mysql.createPool(options);
  return globalWithPool.radioPacisMysqlPool;
}

export async function mysqlQuery<T extends RowDataPacket[]>(
  sql: string,
  values: ExecuteValues[] = [],
) {
  const [rows] = await getMysqlPool().execute<T>(sql, values);
  return rows;
}

export async function verifyMysqlConnection() {
  const rows = await mysqlQuery<
    Array<RowDataPacket & { database_name: string; server_version: string }>
  >("SELECT DATABASE() AS database_name, VERSION() AS server_version");
  const result = rows[0];
  if (!result)
    throw new Error("MySQL connection returned no server information.");
  return result;
}

export async function closeMysqlPool() {
  const globalWithPool = globalThis as MysqlGlobal;
  const pool = globalWithPool.radioPacisMysqlPool;
  if (!pool) return;
  delete globalWithPool.radioPacisMysqlPool;
  await pool.end();
}
