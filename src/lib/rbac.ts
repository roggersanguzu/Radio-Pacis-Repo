export const adminRoles = [
  "super_admin",
  "station_admin",
  "content_editor_lead",
  "media_broadcast_manager",
  "commercial_ad_manager",
  "community_engagement_moderator",
] as const;
export type AdminRole = (typeof adminRoles)[number];
export type Permission =
  | "system.manage"
  | "users.manage"
  | "licenses.manage"
  | "stations.manage"
  | "content.manage"
  | "media.manage"
  | "commercial.manage"
  | "community.manage"
  | "inquiries.manage";

export const roleLabels: Record<AdminRole | "admin" | "editor", string> = {
  super_admin: "Super Admin",
  station_admin: "Station Administrator",
  content_editor_lead: "Content / Editor Lead",
  media_broadcast_manager: "Media & Broadcast Manager",
  commercial_ad_manager: "Commercial / Ad Manager",
  community_engagement_moderator: "Community & Engagement Mod",
  admin: "Station Administrator",
  editor: "Content / Editor Lead",
};

const rolePermissions: Record<AdminRole, readonly Permission[]> = {
  super_admin: [
    "system.manage",
    "users.manage",
    "licenses.manage",
    "stations.manage",
    "content.manage",
    "media.manage",
    "commercial.manage",
    "community.manage",
    "inquiries.manage",
  ],
  station_admin: ["stations.manage", "users.manage", "inquiries.manage"],
  content_editor_lead: ["content.manage", "media.manage", "inquiries.manage"],
  media_broadcast_manager: ["media.manage", "stations.manage", "inquiries.manage"],
  commercial_ad_manager: ["commercial.manage", "licenses.manage", "inquiries.manage"],
  community_engagement_moderator: ["community.manage", "inquiries.manage"],
};

export function normalizeAdminRole(value: unknown): AdminRole | null {
  const role = String(value ?? "")
    .trim()
    .toLowerCase()
    .replace(/[\s-]+/g, "_");
  if (role === "admin") return "station_admin";
  if (role === "editor") return "content_editor_lead";
  return adminRoles.includes(role as AdminRole) ? (role as AdminRole) : null;
}
export function hasPermission(
  value: AdminRole | "admin" | "editor",
  permission: Permission,
) {
  const role = normalizeAdminRole(value);
  return Boolean(
    role &&
    (role === "super_admin" || rolePermissions[role].includes(permission)),
  );
}
export function hasAnyPermission(
  role: AdminRole | "admin" | "editor",
  permissions: readonly Permission[],
) {
  return permissions.some((permission) => hasPermission(role, permission));
}
