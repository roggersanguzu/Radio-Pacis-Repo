"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";

type Item = { _id: string; title: string; type: string; category?: string; excerpt?: string; body?: string; image?: string; location?: string; closingDate?: string; status: string; updatedAt: string };

export function ContentManager() {
  const [items, setItems] = useState<Item[]>([]);
  const [loading, setLoading] = useState(true);
  const [editorOpen, setEditorOpen] = useState(false);
  const [editing, setEditing] = useState<Item | null>(null);
  const [message, setMessage] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    const response = await fetch("/api/admin/content");
    const data = await response.json();
    if (response.ok) setItems(data); else setMessage(data.error);
    setLoading(false);
  }, []);

  useEffect(() => { const task = window.setTimeout(() => void load(), 0); return () => window.clearTimeout(task); }, [load]);

  function closeEditor() { setEditorOpen(false); setEditing(null); }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const body = Object.fromEntries(new FormData(form));
    const response = await fetch(editing ? `/api/admin/content/${editing._id}` : "/api/admin/content", { method: editing ? "PATCH" : "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const data = await response.json();
    if (response.ok) { form.reset(); closeEditor(); setMessage(editing ? "Content updated successfully." : "Content created successfully."); void load(); }
    else setMessage(data.error);
  }

  async function update(id: string, changes: Record<string, unknown>) { const response = await fetch(`/api/admin/content/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(changes) }); if (response.ok) void load(); }
  async function remove(id: string) { if (!confirm("Delete this content permanently?")) return; await fetch(`/api/admin/content/${id}`, { method: "DELETE" }); void load(); }

  return <>
    <div className="admin-page-heading"><div><span>Editorial CMS</span><h1>Content studio</h1><p>News, careers, programmes, pages and announcements in one publishing workflow.</p></div><button className="admin-primary" onClick={() => { setEditing(null); setEditorOpen(true); }}>+ New content</button></div>
    {editorOpen && <form className="admin-editor" onSubmit={save} key={editing?._id || "new"}><h2>{editing ? `Edit: ${editing.title}` : "Create new content"}</h2><div className="admin-form-grid"><label>Content type<select name="type" defaultValue={editing?.type || "news"} required><option value="news">News story</option><option value="career">Career or bid</option><option value="programme">Programme</option><option value="announcement">Announcement</option><option value="page">Page content</option></select></label><label>Status<select name="status" defaultValue={editing?.status || "draft"}><option value="draft">Draft</option><option value="published">Publish now</option><option value="archived">Archived</option></select></label><label className="wide">Title<input name="title" defaultValue={editing?.title} required /></label><label>Category<input name="category" defaultValue={editing?.category} placeholder="Community, Faith, News…" /></label><label>Location<input name="location" defaultValue={editing?.location} placeholder="Arua, Gulu, Moyo…" /></label><label>Closing date<input name="closingDate" type="date" defaultValue={editing?.closingDate?.slice(0, 10)} /></label><label>Image URL<input name="image" defaultValue={editing?.image} type="url" placeholder="Cloudinary URL" /></label><label className="wide">Summary<textarea name="excerpt" rows={2} defaultValue={editing?.excerpt} /></label><label className="wide">Full content<textarea name="body" rows={7} defaultValue={editing?.body} /></label></div><div><button className="admin-primary" type="submit">{editing ? "Save changes" : "Create content"}</button><button className="admin-secondary" type="button" onClick={closeEditor}>Cancel</button></div></form>}
    <p className="admin-flash">{message}</p>
    <div className="admin-table"><div className="admin-table-head"><span>Title</span><span>Type</span><span>Status</span><span>Updated</span><span>Actions</span></div>{loading ? <div className="admin-empty">Loading content…</div> : items.length === 0 ? <div className="admin-empty">No database content yet. Create the first item above.</div> : items.map(item => <div className="admin-table-row" key={item._id}><span><strong>{item.title}</strong><small>{item.category || "General"}</small></span><span className="admin-chip">{item.type}</span><span><select value={item.status} onChange={event => update(item._id, { status: event.target.value })}><option value="draft">Draft</option><option value="published">Published</option><option value="archived">Archived</option></select></span><span>{new Date(item.updatedAt).toLocaleDateString()}</span><span><button onClick={() => { setEditing(item); setEditorOpen(true); window.scrollTo({ top: 0, behavior: "smooth" }); }}>Edit</button><button onClick={() => remove(item._id)}>Delete</button></span></div>)}</div>
  </>;
}
