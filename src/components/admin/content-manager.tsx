"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";

type Item = {
  _id: string;
  title: string;
  type: string;
  category?: string;
  excerpt?: string;
  body?: string;
  image?: string;
  location?: string;
  closingDate?: string;
  status: string;
  updatedAt: string;
};

const contentTypes = [
  ["news", "News story"],
  ["career", "Career or bid"],
  ["programme", "Programme"],
  ["announcement", "Announcement"],
  ["page", "Page content"],
  ["staff", "Staff profile"],
  ["schedule", "Programme schedule"],
  ["station", "Station content"],
] as const;

export function ContentManager() {
  const [items, setItems] = useState<Item[]>([]);
  const [loading, setLoading] = useState(true);
  const [editorOpen, setEditorOpen] = useState(false);
  const [editing, setEditing] = useState<Item | null>(null);
  const [message, setMessage] = useState("");
  const [query, setQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState("");
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [total, setTotal] = useState(0);

  const load = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams({ page: String(page), limit: "40" });
    if (query) params.set("search", query);
    if (typeFilter) params.set("type", typeFilter);
    const response = await fetch(`/api/admin/content?${params}`);
    const data = await response.json();
    if (response.ok) {
      setItems(data.items);
      setPages(data.pagination.pages);
      setTotal(data.pagination.total);
    } else setMessage(data.error);
    setLoading(false);
  }, [page, query, typeFilter]);

  useEffect(() => {
    const task = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(task);
  }, [load]);

  function closeEditor() {
    setEditorOpen(false);
    setEditing(null);
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const body = Object.fromEntries(new FormData(form));
    const response = await fetch(editing ? `/api/admin/content/${editing._id}` : "/api/admin/content", {
      method: editing ? "PATCH" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = await response.json();
    if (response.ok) {
      form.reset();
      closeEditor();
      setMessage(editing ? "Content updated successfully." : "Content created successfully.");
      void load();
    } else setMessage(data.error);
  }

  async function update(id: string, changes: Record<string, unknown>) {
    const response = await fetch(`/api/admin/content/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(changes),
    });
    if (response.ok) void load();
  }

  async function remove(id: string) {
    if (!confirm("Delete this content permanently?")) return;
    await fetch(`/api/admin/content/${id}`, { method: "DELETE" });
    void load();
  }

  return <>
    <div className="admin-page-heading">
      <div><span>Editorial CMS</span><h1>Content studio</h1><p>News, careers, programmes, pages and announcements in one publishing workflow.</p></div>
      <button className="admin-primary" onClick={() => { setEditing(null); setEditorOpen(true); }}>+ New content</button>
    </div>
    {editorOpen && <form className="admin-editor" onSubmit={save} key={editing?._id || "new"}>
      <h2>{editing ? `Edit: ${editing.title}` : "Create new content"}</h2>
      <div className="admin-form-grid">
        <label>Content type<select name="type" defaultValue={editing?.type || "news"} required>{contentTypes.map(([value, label]) => <option value={value} key={value}>{label}</option>)}</select></label>
        <label>Status<select name="status" defaultValue={editing?.status || "draft"}><option value="draft">Draft</option><option value="published">Publish now</option><option value="archived">Archived</option></select></label>
        <label className="wide">Title<input name="title" defaultValue={editing?.title} required /></label>
        <label>Category<input name="category" defaultValue={editing?.category} placeholder="Community, Faith, News…" /></label>
        <label>Location<input name="location" defaultValue={editing?.location} placeholder="Arua, Gulu, Moyo…" /></label>
        <label>Closing date<input name="closingDate" type="date" defaultValue={editing?.closingDate?.slice(0, 10)} /></label>
        <label>Image URL<input name="image" defaultValue={editing?.image} type="url" placeholder="Cloudinary URL" /></label>
        <label className="wide">Summary<textarea name="excerpt" rows={2} defaultValue={editing?.excerpt} /></label>
        <label className="wide">Full content<textarea name="body" rows={7} defaultValue={editing?.body} /></label>
      </div>
      <div><button className="admin-primary" type="submit">{editing ? "Save changes" : "Create content"}</button><button className="admin-secondary" type="button" onClick={closeEditor}>Cancel</button></div>
    </form>}
    <p className="admin-flash">{message}</p>
    <div className="admin-content-tools">
      <label><span className="sr-only">Search content</span><input type="search" value={query} onChange={event => { setQuery(event.target.value); setPage(1); }} placeholder="Search all imported and new content…" /></label>
      <select value={typeFilter} onChange={event => { setTypeFilter(event.target.value); setPage(1); }}><option value="">All content types</option>{contentTypes.map(([value, label]) => <option value={value} key={value}>{label}</option>)}</select>
      <span>{total.toLocaleString()} records</span>
    </div>
    <div className="admin-table">
      <div className="admin-table-head"><span>Title</span><span>Type</span><span>Status</span><span>Updated</span><span>Actions</span></div>
      {loading ? <div className="admin-empty">Loading content…</div> : items.length === 0 ? <div className="admin-empty">No database content yet. Create the first item above.</div> : items.map(item => <div className="admin-table-row" key={item._id}>
        <span><strong>{item.title}</strong><small>{item.category || "General"}</small></span><span className="admin-chip">{item.type}</span>
        <span><select value={item.status} onChange={event => update(item._id, { status: event.target.value })}><option value="draft">Draft</option><option value="published">Published</option><option value="archived">Archived</option></select></span>
        <span>{new Date(item.updatedAt).toLocaleDateString()}</span>
        <span><button onClick={() => { setEditing(item); setEditorOpen(true); window.scrollTo({ top: 0, behavior: "smooth" }); }}>Edit</button><button onClick={() => remove(item._id)}>Delete</button></span>
      </div>)}
    </div>
    <div className="admin-pagination"><button disabled={page <= 1} onClick={() => setPage(value => value - 1)}>← Previous</button><span>Page {page} of {pages}</span><button disabled={page >= pages} onClick={() => setPage(value => value + 1)}>Next →</button></div>
  </>;
}
