import "dotenv/config";

const baseUrl = (process.env.RADIO_PACIS_APP_URL || process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, "");
const secret = process.env.CRON_SECRET;
if (!secret) throw new Error("CRON_SECRET is required");
const importAll = process.argv.includes("--all");
const startPageArgument = process.argv.find(argument => argument.startsWith("--start-page="));
const totals = { fetched: 0, created: 0, updated: 0, skipped: 0, failed: 0 };
let page = Math.max(1, Number(startPageArgument?.split("=")[1]) || 1);
let totalPages = 1;

do {
  const url = new URL(`${baseUrl}/api/cron/news-ingestion`);
  url.searchParams.set("page", String(page));
  url.searchParams.set("limit", importAll ? "100" : String(process.env.NEWS_INGEST_LIMIT || 20));
  let result;
  let lastError;
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const response = await fetch(url, { headers: { Authorization: `Bearer ${secret}` }, signal: AbortSignal.timeout(180_000) });
      result = await response.json();
      if (!response.ok) throw new Error(result.error || `News ingestion failed (${response.status})`);
      break;
    } catch (error) {
      lastError = error;
      if (attempt < 3) await new Promise(resolve => setTimeout(resolve, attempt * 2_000));
    }
  }
  if (!result) throw lastError;
  for (const key of Object.keys(totals)) totals[key] += Number(result[key]) || 0;
  totalPages = importAll ? Number(result.totalPages) || 1 : 1;
  console.log(`Imported official news page ${page} of ${totalPages}`);
  page++;
} while (page <= totalPages);

console.log(JSON.stringify({ ok: totals.failed === 0, ...totals, pages: totalPages }, null, 2));
