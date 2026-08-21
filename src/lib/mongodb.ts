import mongoose from "mongoose";

const MONGODB_URI = process.env.MONGODB_URI || "";
const MONGODB_DIRECT_HOSTS = process.env.MONGODB_DIRECT_HOSTS || "";
const MONGODB_REPLICA_SET = process.env.MONGODB_REPLICA_SET || "";

type MongooseCache = {
  connection: typeof mongoose | null;
  promise: Promise<typeof mongoose> | null;
  directUri?: string;
  failureUntil?: number;
  lastFailure?: Error;
};
const globalWithMongoose = global as typeof globalThis & {
  mongooseCache?: MongooseCache;
};
const cache = globalWithMongoose.mongooseCache || {
  connection: null,
  promise: null,
};
globalWithMongoose.mongooseCache = cache;

export function isDatabaseConfigured() {
  return Boolean(
    MONGODB_URI &&
    !MONGODB_URI.includes("<") &&
    !MONGODB_URI.includes("USERNAME"),
  );
}

function directConnectionUri(hosts: string, replicaSet: string) {
  const parsed = new URL(MONGODB_URI);
  const credentials = MONGODB_URI.slice(
    "mongodb+srv://".length,
    MONGODB_URI.indexOf("@"),
  );
  const options = new URLSearchParams(parsed.search);
  options.set("tls", "true");
  options.set("authSource", options.get("authSource") || "admin");
  options.set("replicaSet", replicaSet);
  return `mongodb://${credentials}@${hosts}${parsed.pathname}?${options}`;
}

function configuredConnectionUri() {
  if (
    !MONGODB_URI.startsWith("mongodb+srv://") ||
    !MONGODB_DIRECT_HOSTS ||
    !MONGODB_REPLICA_SET
  )
    return MONGODB_URI;
  return directConnectionUri(MONGODB_DIRECT_HOSTS, MONGODB_REPLICA_SET);
}

type DnsJson = {
  Status?: number;
  Answer?: Array<{ type?: number; data?: string }>;
};

async function dnsOverHttps(name: string, type: "SRV" | "TXT") {
  const query = new URLSearchParams({ name, type });
  const providers = [
    `https://cloudflare-dns.com/dns-query?${query}`,
    `https://dns.google/resolve?${query}`,
  ];
  let lastError: unknown;
  for (const provider of providers) {
    try {
      const response = await fetch(provider, {
        headers: { Accept: "application/dns-json" },
        signal: AbortSignal.timeout(5_000),
        cache: "no-store",
      });
      if (!response.ok) throw new Error(`DNS HTTPS ${response.status}`);
      const result = (await response.json()) as DnsJson;
      if (result.Status !== 0 || !result.Answer?.length)
        throw new Error(
          `DNS HTTPS returned status ${result.Status ?? "unknown"}`,
        );
      return result.Answer;
    } catch (error) {
      lastError = error;
    }
  }
  throw lastError instanceof Error
    ? lastError
    : new Error("Encrypted DNS resolution failed.");
}

async function resolveSrvFallback() {
  const parsed = new URL(MONGODB_URI);
  const clusterHost = parsed.hostname;
  const srvRecords = await dnsOverHttps(`_mongodb._tcp.${clusterHost}`, "SRV");
  const txtRecords = await dnsOverHttps(clusterHost, "TXT");
  const hosts = srvRecords
    .filter((record) => record.type === 33 && record.data)
    .map((record) => {
      const parts = record.data!.trim().split(/\s+/);
      const port = parts[2];
      const host = parts[3]?.replace(/\.$/, "").toLowerCase();
      if (
        !host ||
        !port ||
        !host.endsWith(`.${parsed.hostname.split(".").slice(1).join(".")}`)
      )
        throw new Error("Encrypted DNS returned an invalid MongoDB host.");
      return `${host}:${port}`;
    });
  const txt = txtRecords
    .filter((record) => record.type === 16 && record.data)
    .map((record) => record.data!.replace(/^"|"$/g, ""))
    .join("");
  const replicaSet = new URLSearchParams(txt).get("replicaSet");
  if (!hosts.length || !replicaSet)
    throw new Error(
      "Encrypted DNS did not return a complete MongoDB seed list.",
    );
  return directConnectionUri(hosts.join(","), replicaSet);
}

function isSrvResolutionError(error: unknown) {
  const value = error as { code?: string; syscall?: string; message?: string };
  return (
    value?.syscall === "querySrv" ||
    ["ECONNREFUSED", "ETIMEOUT", "ENOTFOUND", "ESERVFAIL"].includes(
      value?.code || "",
    ) ||
    /querySrv|SRV/i.test(value?.message || "")
  );
}

const mongooseOptions = {
  bufferCommands: false,
  dbName: process.env.MONGODB_DB_NAME || "radio_pacis",
  serverSelectionTimeoutMS: 10_000,
  socketTimeoutMS: 20_000,
  maxPoolSize: 10,
};

async function establishConnection() {
  const preferredUri = cache.directUri || configuredConnectionUri();
  try {
    return await mongoose.connect(preferredUri, mongooseOptions);
  } catch (error) {
    if (
      cache.directUri ||
      MONGODB_DIRECT_HOSTS ||
      !MONGODB_URI.startsWith("mongodb+srv://") ||
      !isSrvResolutionError(error)
    )
      throw error;
    const resolvedUri = await resolveSrvFallback();
    cache.directUri = resolvedUri;
    return mongoose.connect(resolvedUri, mongooseOptions);
  }
}

export async function connectDatabase() {
  if (!isDatabaseConfigured())
    throw new Error(
      "MongoDB is not configured. Add a valid MONGODB_URI to .env.",
    );
  if (cache.connection) return cache.connection;
  if (cache.failureUntil && cache.failureUntil > Date.now())
    throw cache.lastFailure || new Error("MongoDB is temporarily unavailable.");
  if (!cache.promise) cache.promise = establishConnection();
  try {
    cache.connection = await cache.promise;
    cache.failureUntil = 0;
    cache.lastFailure = undefined;
  } catch (error) {
    cache.promise = null;
    cache.lastFailure =
      error instanceof Error ? error : new Error("MongoDB connection failed.");
    cache.failureUntil = Date.now() + 30_000;
    throw cache.lastFailure;
  }
  return cache.connection;
}
