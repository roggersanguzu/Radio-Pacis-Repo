import "dotenv/config";
import { SignJWT } from "jose";

const secretValue = process.env.SESSION_SECRET;
if (!secretValue) throw new Error("Set SESSION_SECRET before running the local RBAC smoke test.");
const secret = new TextEncoder().encode(secretValue);
const baseUrl = (process.env.MYSQL_SMOKE_BASE_URL || "http://localhost:3147").replace(/\/$/, "");
const roles = ["super_admin", "station_admin", "content_editor_lead", "media_broadcast_manager", "commercial_ad_manager", "community_engagement_moderator"];
const checks = [
  ["/api/admin/content?limit=5", ["super_admin", "content_editor_lead"]],
  ["/api/admin/users", ["super_admin", "station_admin"]],
  ["/api/admin/settings", ["super_admin"]],
  ["/api/admin/stations", ["super_admin", "station_admin", "media_broadcast_manager"]],
  ["/api/admin/schedule", ["super_admin", "content_editor_lead"]],
  ["/api/admin/announcements", ["super_admin", "content_editor_lead"]],
  ["/api/admin/notifications", ["super_admin", "content_editor_lead"]],
  ["/api/admin/upload", ["super_admin", "content_editor_lead", "media_broadcast_manager"], "POST"],
  ["/api/admin/classifieds", ["super_admin", "commercial_ad_manager"]],
  ["/api/admin/data-requests", ["super_admin", "commercial_ad_manager"]],
  ["/api/admin/monetization-overview", ["super_admin", "commercial_ad_manager"]],
  ["/api/admin/inquiries", ["super_admin", "community_engagement_moderator"]],
  ["/api/admin/reconnections", ["super_admin", "community_engagement_moderator"]],
  ["/api/admin/diaspora", ["super_admin", "community_engagement_moderator"]],
  ["/api/admin/audit-logs", ["super_admin"]],
  ["/api/admin/hero-adverts", roles],
];
const failures = [];
let passed = 0;
const noAuth = await fetch(`${baseUrl}/api/admin/content?limit=1`);
if (noAuth.status === 401) passed++; else failures.push({ path: "/api/admin/content?limit=1", role: "unauthenticated", expected: 401, actual: noAuth.status });
for (const role of roles) {
  const token = await new SignJWT({ id: `smoke-${role}`, name: "RBAC smoke test", email: `${role}@example.invalid`, role })
    .setProtectedHeader({ alg: "HS256" }).setIssuedAt().setExpirationTime("5m").sign(secret);
  for (const [path, allowed, method = "GET"] of checks) {
    const expectedStatus = allowed.includes(role) ? (path === "/api/admin/upload" ? 400 : 200) : 403;
    try {
      const options = { method, headers: { Cookie: `rp_admin_session=${token}` } };
      if (path === "/api/admin/upload") {
        const form = new FormData();
        form.append("file", new Blob([] , { type: "audio/webm" }), "empty.webm");
        options.body = form;
      }
      const response = await fetch(`${baseUrl}${path}`, options);
      if (response.status === expectedStatus) passed++;
      else {
        const body = (await response.text()).slice(0, 240);
        failures.push({ path, role, expected: expectedStatus, actual: response.status, body });
      }
    } catch (error) { failures.push({ path, role, expected: expectedStatus, error: error instanceof Error ? error.message : "request failed" }); }
  }
}
if (failures.length) {
  console.error(JSON.stringify({ passed, failed: failures.length, failures }, null, 2));
  process.exitCode = 1;
} else console.log(JSON.stringify({ baseUrl, roles: roles.length, endpoints: checks.length, unauthenticatedGuard: true, passed, failed: 0 }));
