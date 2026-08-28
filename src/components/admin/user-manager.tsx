"use client";
import { FormEvent, useCallback, useEffect, useState } from "react";
import { adminRoles, roleLabels } from "@/lib/rbac";
type AdminUser = {
  _id: string;
  name: string;
  email: string;
  role: string;
  status: string;
  lastLogin?: string;
  protectedAccount?: boolean;
};
const RoleOptions = () =>
  adminRoles.map((role) => (
    <option value={role} key={role}>
      {roleLabels[role]}
    </option>
  ));
export function UserManager() {
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [open, setOpen] = useState(false);
  const [resetUser, setResetUser] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const [showResetPassword, setShowResetPassword] = useState(false);
  const load = useCallback(async () => {
    const response = await fetch("/api/admin/users");
    const data = await response.json();
    if (response.ok) setUsers(data);
    else setMessage(data.error);
  }, []);
  useEffect(() => {
    const task = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(task);
  }, [load]);
  async function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const response = await fetch("/api/admin/users", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(Object.fromEntries(new FormData(form))),
    });
    const data = await response.json();
    if (response.ok) {
      form.reset();
      setOpen(false);
      void load();
    } else setMessage(data.error);
  }
  async function update(id: string, data: Record<string, string>) {
    if (!window.confirm("Apply this account access change?")) return;
    const response = await fetch(`/api/admin/users/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    const result = await response.json();
    if (response.ok) void load();
    else setMessage(result.error);
  }
  async function resetPassword(event: FormEvent<HTMLFormElement>, id: string) {
    event.preventDefault();
    const form = event.currentTarget;
    const password = String(new FormData(form).get("password") || "");
    if (!window.confirm("Save this new temporary password?")) return;
    const response = await fetch(`/api/admin/users/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ password }) });
    const result = await response.json();
    setMessage(result.error || result.message);
    if (response.ok) { form.reset(); setResetUser(null); }
  }
  return (
    <>
      <div className="admin-page-heading">
        <div>
          <span>Super administrator tools</span>
          <h1>Team &amp; access</h1>
          <p>Assign focused operational roles using least-privilege access.</p>
        </div>
        <button className="admin-primary" onClick={() => setOpen(!open)}>
          + Add team member
        </button>
      </div>
      {open && (
        <form className="admin-editor compact" onSubmit={create}>
          <div className="admin-form-grid">
            <label>
              Name
              <input name="name" required />
            </label>
            <label>
              Email
              <input name="email" type="email" required />
            </label>
            <label>
              Temporary password
              <input name="password" type="password" minLength={10} required />
            </label>
            <label>
              Role
              <select name="role" defaultValue="content_editor_lead">
                <RoleOptions />
              </select>
            </label>
          </div>
          <button className="admin-primary">Create account</button>
        </form>
      )}
      <p className="admin-flash">{message}</p>
      <div className="admin-table users-table">
        <div className="admin-table-head">
          <span>Team member</span>
          <span>Role</span>
          <span>Status</span>
          <span>Last login</span>
          <span>Access</span>
        </div>
        {users.map((user) => (
          <div className="admin-table-row" key={user._id}>
            <span>
              <strong>{user.name}</strong>
              <small>{user.email}</small>
            </span>
            <span>
              <select
                value={user.role}
                disabled={user.protectedAccount}
                onChange={(event) =>
                  update(user._id, {
                    role: event.target.value,
                    status: user.status,
                  })
                }
              >
                <RoleOptions />
              </select>
            </span>
            <span className={`status-${user.status}`}>{user.status}</span>
            <span>
              {user.lastLogin
                ? new Date(user.lastLogin).toLocaleDateString()
                : "Never"}
            </span>
            <span>
              <div className="user-access-actions">
              <button
                className="user-suspension-toggle"
                disabled={user.protectedAccount}
                onClick={() =>
                  update(user._id, {
                    role: user.role,
                    status: user.status === "active" ? "suspended" : "active",
                  })
                }
              >
                {user.protectedAccount
                  ? "Protected"
                  : user.status === "active"
                    ? "Suspend"
                    : "Activate"}
              </button>
              {!user.protectedAccount && <button className="user-password-reset-toggle" type="button" onClick={() => setResetUser(resetUser === user._id ? null : user._id)}>Reset password</button>}
              </div>
              {resetUser === user._id && <form className="user-password-reset" onSubmit={event => resetPassword(event, user._id)}><label><span>New temporary password</span><span className="admin-password-field"><input name="password" type={showResetPassword ? "text" : "password"} minLength={12} autoComplete="new-password" required /><button className="admin-password-toggle" type="button" onClick={() => setShowResetPassword(value => !value)} aria-label={showResetPassword ? "Hide password" : "Show password"}>{showResetPassword ? "Hide" : "View"}</button></span></label><div><button type="button" onClick={() => setResetUser(null)}>Cancel</button><button type="submit">Save password</button></div></form>}
            </span>
          </div>
        ))}
      </div>
    </>
  );
}
