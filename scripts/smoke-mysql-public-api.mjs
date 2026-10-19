const baseUrl = (process.env.MYSQL_SMOKE_BASE_URL || "http://localhost:3147").replace(/\/$/, "");
const paths = ["/api/stations", "/api/search?q=Radio", "/api/syndication/catalog", "/api/schedule/on-air", "/api/polls"];
const failures = [];
for (const path of paths) {
  try {
    const response = await fetch(`${baseUrl}${path}`);
    const body = await response.text();
    let validJson = true;
    try { JSON.parse(body); } catch { validJson = false; }
    console.log(JSON.stringify({ path, status: response.status, json: validJson }));
    if (!response.ok || !validJson) failures.push({ path, status: response.status, json: validJson });
  } catch (error) { failures.push({ path, error: error instanceof Error ? error.message : "request failed" }); }
}
if (failures.length) {
  console.error(JSON.stringify({ failed: failures }, null, 2));
  process.exitCode = 1;
} else console.log(JSON.stringify({ publicMysqlBackedReadsPassed: paths.length, failed: 0 }));
