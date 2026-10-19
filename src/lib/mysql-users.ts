import "server-only";
import type { RowDataPacket } from "mysql2/promise";
import { getMysqlPool, mysqlQuery } from "@/lib/mysql";

type UserRow = RowDataPacket & { id: number; legacy_id: string | null; name: string; email: string; password_hash: string; role: string; status: string; avatar: string | null; protected_account: number; last_login: Date | null; created_at: Date; updated_at: Date };
export type MysqlUser = { _id: string; name: string; email: string; passwordHash: string; role: string; status: string; avatar?: string; protectedAccount: boolean; lastLogin?: Date; createdAt: Date; updatedAt: Date };

function map(row: UserRow): MysqlUser {
  return { _id: String(row.legacy_id || row.id), name: row.name, email: row.email, passwordHash: row.password_hash, role: row.role, status: row.status, avatar: row.avatar || undefined, protectedAccount: Boolean(row.protected_account), lastLogin: row.last_login || undefined, createdAt: row.created_at, updatedAt: row.updated_at };
}
export async function mysqlUserByEmail(email: string) {
  const rows = await mysqlQuery<UserRow[]>("SELECT * FROM users WHERE email = ? LIMIT 1", [email]);
  return rows[0] ? map(rows[0]) : null;
}
export async function mysqlUserById(id: string) {
  const rows = await mysqlQuery<UserRow[]>("SELECT * FROM users WHERE legacy_id = ? OR CAST(id AS CHAR) = ? LIMIT 1", [id, id]);
  return rows[0] ? map(rows[0]) : null;
}
export async function mysqlListUsers() {
  const rows = await mysqlQuery<UserRow[]>("SELECT * FROM users ORDER BY created_at DESC");
  return rows.map(map);
}
export async function mysqlCreateUser(user: { name: string; email: string; passwordHash: string; role: string; status?: string }) {
  const [result] = await getMysqlPool().execute("INSERT INTO users (name, email, password_hash, role, status, protected_account) VALUES (?, ?, ?, ?, ?, 0)", [user.name.trim(), user.email.trim().toLowerCase(), user.passwordHash, user.role, user.status || "active"]);
  return mysqlUserById(String((result as { insertId: number }).insertId));
}
export async function mysqlUpdateUser(id: string, fields: Partial<{ name: string; role: string; status: string; passwordHash: string; lastLogin: Date }>) {
  const columns: Record<string,string> = { name:"name", role:"role", status:"status", passwordHash:"password_hash", lastLogin:"last_login" };
  const keys = Object.keys(fields).filter((key) => key in columns);
  if (!keys.length) return mysqlUserById(id);
  await getMysqlPool().execute(`UPDATE users SET ${keys.map((key) => `\`${columns[key]}\` = ?`).join(", ")} WHERE legacy_id = ? OR CAST(id AS CHAR) = ?`, [...keys.map((key) => fields[key as keyof typeof fields] ?? null), id, id]);
  return mysqlUserById(id);
}
export async function mysqlDeleteUser(id: string) {
  const [result] = await getMysqlPool().execute("DELETE FROM users WHERE legacy_id = ? OR CAST(id AS CHAR) = ?", [id, id]);
  return Number((result as { affectedRows: number }).affectedRows) > 0;
}
