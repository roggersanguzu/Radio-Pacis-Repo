"use client";

import Link from "next/link";
import Image from "next/image";
import { FormEvent, useCallback, useEffect, useState } from "react";
import { isTrustedPodcastAudioUrl } from "@/lib/media-url";
import { RichTextEditor } from "@/components/admin/rich-text-editor";
import { newsroomCategories } from "@/components/news-subnav";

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
  metadata?: { audioUrl?: string; series?: string };
  displayPlacement?: string;
  startsAt?: string;
  endsAt?: string;
  presenter?: string;
  streamUrl?: string;
};

type InitialDraft = { type: "podcast"; audioUrl: string; series: string };

const contentTypes = [
  ["news", "News story"],
  ["career", "Career or bid"],
  ["programme", "Programme"],
  ["podcast", "Podcast episode"],
  ["announcement", "Announcement"],
  ["page", "Page content"],
  ["staff", "Staff profile"],
  ["schedule", "Programme schedule"],
  ["station", "Station content"],
] as const;

export function ContentManager({
  initialDraft = null,
  initialType = "",
}: {
  initialDraft?: InitialDraft | null;
  initialType?: "" | "podcast";
}) {
  const [items, setItems] = useState<Item[]>([]);
  const [loading, setLoading] = useState(true);
  const [editorOpen, setEditorOpen] = useState(Boolean(initialDraft));
  const [editing, setEditing] = useState<Item | null>(null);
  const [handoff, setHandoff] = useState<InitialDraft | null>(initialDraft);
  const [editorType, setEditorType] = useState(initialDraft?.type || initialType || "news");
  const [audioPreview, setAudioPreview] = useState(
    initialDraft?.audioUrl || "",
  );
  const [imagePath, setImagePath] = useState("");
  const [imageUploadProgress, setImageUploadProgress] = useState(0);
  const [imageUploading, setImageUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [query, setQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState<string>(initialType);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [total, setTotal] = useState(0);

  const load = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams({ page: String(page), limit: "40" });
    if (query) params.set("search", query);
    if (typeFilter) params.set("type", typeFilter);
    try {
      const response = await fetch(`/api/admin/content?${params}`);
      const data = await response.json();
      if (response.ok) {
        setItems(data.items);
        setPages(data.pagination.pages);
        setTotal(data.pagination.total);
      } else setMessage(data.error);
    } catch {
      setMessage("The content library could not be loaded. Check your connection and try again.");
    } finally { setLoading(false); }
  }, [page, query, typeFilter]);

  useEffect(() => {
    const task = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(task);
  }, [load]);

  function closeEditor() {
    setEditorOpen(false);
    setEditing(null);
    setHandoff(null);
    setEditorType(initialType || "news");
    setAudioPreview("");
    setImagePath("");
    setImageUploadProgress(0);
  }

  function uploadImage(file?: File) {
    if (!file) return;
    setImageUploading(true);
    setImageUploadProgress(0);
    setMessage("");
    const form = new FormData();
    form.set("file", file);
    const request = new XMLHttpRequest();
    request.open("POST", "/api/admin/upload");
    request.responseType = "json";
    request.upload.onprogress = (event) => {
      if (event.lengthComputable)
        setImageUploadProgress(Math.round((event.loaded / event.total) * 100));
    };
    request.onerror = () => {
      setImageUploading(false);
      setMessage("The image upload was interrupted. Please try again.");
    };
    request.onload = () => {
      const data = request.response || {};
      setImageUploading(false);
      if (request.status >= 200 && request.status < 300) {
        setImageUploadProgress(100);
        setImagePath(data.url);
        setMessage("Image upload complete. You can now submit the content.");
      } else {
        setImageUploadProgress(0);
        setMessage(data.error || "Image upload failed.");
      }
    };
    request.send(form);
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const body = Object.fromEntries(new FormData(form));
    const intent = ((event.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null)?.value;
    if (intent === "draft") body.status = "draft";
    if (intent === "publish") body.status = "published";
    setSaving(true);
    setMessage(
      body.status === "published" ? "Publishing content…" : "Saving content…",
    );
    try {
      const response = await fetch(
        editing ? `/api/admin/content/${editing._id}` : "/api/admin/content",
        {
          method: editing ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        },
      );
      const data = await response.json();
      if (!response.ok) {
        setMessage(data.error || "The content could not be saved.");
        return;
      }
      form.reset();
      closeEditor();
      const podcast = body.type === "podcast";
      setMessage(
        body.status === "published"
          ? `${podcast ? "Podcast" : "Content"} published successfully.`
          : editing
            ? "Content updated successfully."
            : "Content saved as a draft.",
      );
      if (podcast) setTypeFilter("podcast");
      setPage(1);
      void load();
    } catch {
      setMessage("The publishing request was interrupted. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  async function update(id: string, changes: Record<string, unknown>) {
    try {
      const response = await fetch(`/api/admin/content/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(changes),
      });
      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || "The content could not be updated.");
      }
      setMessage("Content updated successfully.");
      void load();
    } catch (error) { setMessage(error instanceof Error ? error.message : "The update was interrupted. Please try again."); }
  }

  async function remove(id: string) {
    if (!confirm("Delete this content permanently?")) return;
    try {
      const response = await fetch(`/api/admin/content/${id}`, { method: "DELETE" });
      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || "The content could not be deleted.");
      }
      setMessage("Content deleted successfully.");
      void load();
    } catch (error) { setMessage(error instanceof Error ? error.message : "The deletion was interrupted. Please try again."); }
  }

  const isPodcast = editorType === "podcast";
  const isCareer = editorType === "career";
  const hasLocation = [
    "career",
    "programme",
    "announcement",
    "staff",
    "station",
  ].includes(editorType);
  const hasImage = !["schedule", "station"].includes(editorType);
  const previewableAudio = isTrustedPodcastAudioUrl(audioPreview);
  const editorLabel =
    contentTypes.find(([value]) => value === editorType)?.[1] || "Content";
  const publishedHere = items.filter(
    (item) => item.status === "published",
  ).length;
  const draftsHere = items.filter((item) => item.status === "draft").length;
  const podcastsHere = items.filter((item) => item.type === "podcast").length;
  const quickTypes = [
    ["", "All content", "A"],
    ["news", "News", "N"],
    ["podcast", "Podcasts", "P"],
    ["programme", "Programmes", "R"],
    ["staff", "Staff", "S"],
  ] as const;

  return (
    <>
      <section className="content-command-hero">
        <div className="content-command-copy">
          <span>
            <i /> Editorial system online
          </span>
          <h1>{initialType === "podcast" ? "Podcast studio" : "Content command centre"}</h1>
          <p>
            Plan, create and publish every Radio Pacis story, programme, podcast
            and staff profile from one focused workspace.
          </p>
          <div>
            <button
              className="admin-primary"
              onClick={() => {
                setEditing(null);
                setHandoff(null);
                setEditorType(initialType || "news");
                setAudioPreview("");
                setImagePath("");
                setImageUploadProgress(0);
                setEditorOpen(true);
              }}
            >
              + Create {initialType === "podcast" ? "podcast episode" : "new content"}
            </button>
            <Link className="content-media-link" href="/admin/media">
              Open Media Studio →
            </Link>
          </div>
        </div>
        <div className="content-command-metrics">
          <article>
            <span>Database records</span>
            <strong>{loading ? "Loading" : total.toLocaleString()}</strong>
            <small>Across the current filter</small>
          </article>
          <article>
            <span>Published here</span>
            <strong>{loading ? "Loading" : publishedHere}</strong>
            <small>
              <i /> Publicly available
            </small>
          </article>
          <article>
            <span>Drafts here</span>
            <strong>{loading ? "Loading" : draftsHere}</strong>
            <small>Awaiting editorial review</small>
          </article>
          <article>
            <span>Podcast audio</span>
            <strong>{loading ? "Loading" : podcastsHere}</strong>
            <small>On this results page</small>
          </article>
        </div>
      </section>
      <section className="content-type-launcher">
        <header>
          <div>
            <span>Content spaces</span>
            <h2>Jump into a publishing desk</h2>
          </div>
          <small>
            {typeFilter
              ? `Filtering ${contentTypes.find(([value]) => value === typeFilter)?.[1] || typeFilter}`
              : "Showing the complete library"}
          </small>
        </header>
        <div>
          {quickTypes.map(([value, label, mark]) => (
            <button
              type="button"
              className={typeFilter === value ? "active" : ""}
              key={value || "all"}
              onClick={() => {
                setTypeFilter(value);
                setPage(1);
              }}
            >
              <b>{mark}</b>
              <span>{label}</span>
              <i>→</i>
            </button>
          ))}
        </div>
      </section>
      {editorOpen && (
        <form
          className="admin-editor"
          onSubmit={save}
          key={editing?._id || (handoff ? "podcast-handoff" : "new")}
        >
          <div className={`admin-editor-title mode-${editorType}`}>
            <div>
              <span>{editing ? "Editing record" : "New editorial record"}</span>
              <h2>
                {editing
                  ? `Edit: ${editing.title}`
                  : handoff
                    ? "Create podcast episode"
                    : "Create new content"}
              </h2>
            </div>
            <b>{editorLabel}</b>
          </div>
          {handoff && (
            <p className="admin-editor-handoff">
              <span>✓</span>
              <strong>Audio attached from Media Studio</strong>
              <small>
                Complete the episode details below, then save as a draft or
                publish immediately.
              </small>
            </p>
          )}
          <div className="admin-form-grid">
            <label>
              Content type
              <select
                name="type"
                value={editorType}
                onChange={(event) => setEditorType(event.target.value)}
                required
              >
                {contentTypes.map(([value, label]) => (
                  <option value={value} key={value}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Status
              <select name="status" defaultValue={editing?.status || "draft"}>
                <option value="draft">Draft</option>
                <option value="published">Publish now</option>
                <option value="archived">Archived</option>
              </select>
            </label>
            <label className="wide">
              Title
              <input name="title" defaultValue={editing?.title} required />
            </label>
            <label>
              Category
              {editorType === "news" ? <select name="category" defaultValue={editing?.category || "Others"} required>{newsroomCategories.map(category => <option value={category.name} key={category.name}>{category.icon} {category.name}</option>)}</select> : <input name="category" defaultValue={editing?.category} placeholder="Community, Faith, Programme…" />}
            </label>
            {hasLocation && (
              <label>
                Location
                <input
                  name="location"
                  defaultValue={editing?.location}
                  placeholder="Arua, Gulu, Moyo…"
                />
              </label>
            )}
            {isCareer && (
              <label>
                Closing date
                <input
                  name="closingDate"
                  type="date"
                  defaultValue={editing?.closingDate?.slice(0, 10)}
                />
              </label>
            )}
            {hasImage && (
              <section
                className={`admin-content-image-upload ${isPodcast ? "wide" : ""}`}
              >
                <label>
                  Image path
                  <input
                    name="image"
                    value={imagePath}
                    onChange={(event) => setImagePath(event.target.value)}
                    type="text"
                    placeholder="/uploads/image/radio-pacis-news.webp"
                  />
                </label>
                <label className="admin-image-picker">
                  <span>
                    {imageUploading
                      ? "Uploading image…"
                      : imagePath
                        ? `Replace ${isPodcast ? "episode thumbnail" : "image"}`
                        : `Choose ${isPodcast ? "episode thumbnail" : "content image"}`}
                  </span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
                    disabled={imageUploading}
                    onChange={(event) => uploadImage(event.target.files?.[0])}
                  />
                </label>
                {(imageUploading || imageUploadProgress > 0) && (
                  <div
                    className="admin-upload-progress"
                    role="progressbar"
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={imageUploadProgress}
                  >
                    <div>
                      <span>
                        {imageUploadProgress < 100
                          ? "Uploading image"
                          : "Image ready for submission"}
                      </span>
                      <strong>{imageUploadProgress}%</strong>
                    </div>
                    <i>
                      <b style={{ width: `${imageUploadProgress}%` }} />
                    </i>
                  </div>
                )}
                {isPodcast && imagePath && <div className="admin-podcast-thumbnail-preview"><Image src={imagePath} alt="Podcast thumbnail preview" width={240} height={160} /><span>Episode thumbnail preview</span></div>}
              </section>
            )}
            {isPodcast && (
              <section className="admin-podcast-editor wide">
                <header>
                  <div>
                    <span>Episode audio</span>
                    <h3>Listen before publishing</h3>
                  </div>
                  <Link href="/admin/media">
                    Record or upload different audio →
                  </Link>
                </header>
                <div>
                  <label>
                    Podcast audio path
                    <input
                      name="audioUrl"
                      value={audioPreview}
                      onChange={(event) => setAudioPreview(event.target.value)}
                      type="text"
                      placeholder="/uploads/audio/episode.mp3"
                      required
                    />
                  </label>
                  <label>
                    Podcast series
                    <input
                      name="series"
                      defaultValue={
                        editing?.metadata?.series ||
                        handoff?.series ||
                        "Radio Pacis Podcasts"
                      }
                      placeholder="Radio Pacis Podcasts"
                    />
                  </label>
                </div>
                {previewableAudio ? (
                  <audio src={audioPreview} controls preload="metadata" />
                ) : (
                  <p>
                    {audioPreview
                      ? "Use audio uploaded through the Radio Pacis Media Studio."
                      : "No audio attached yet. Record or upload the episode in Media Studio."}
                  </p>
                )}
              </section>
            )}
            <label className="wide">
              Summary
              <textarea
                name="excerpt"
                rows={2}
                defaultValue={editing?.excerpt}
              />
            </label>
            <div className="wide admin-full-content-field"><span>Full content</span><RichTextEditor name="body" initialValue={editing?.body} /></div>
            {editorType === "announcement" && (
              <>
                <label>
                  Display placement
                  <select
                    name="displayPlacement"
                    defaultValue={editing?.displayPlacement || "none"}
                  >
                    <option value="none">Standard announcement</option>
                    <option value="breaking_banner">
                      Breaking-news banner
                    </option>
                    <option value="homepage_popup">Homepage popup</option>
                    <option value="daily_greeting">Daily greeting</option>
                  </select>
                </label>
                <label>
                  Display from
                  <input
                    name="startsAt"
                    type="datetime-local"
                    defaultValue={editing?.startsAt?.slice(0, 16)}
                  />
                </label>
                <label>
                  Display until
                  <input
                    name="endsAt"
                    type="datetime-local"
                    defaultValue={editing?.endsAt?.slice(0, 16)}
                  />
                </label>
              </>
            )}
            {editorType === "programme" && (
              <>
                <label>
                  Presenter assignment
                  <input name="presenter" defaultValue={editing?.presenter} />
                </label>
                <label>
                  Streaming link
                  <input
                    name="streamUrl"
                    type="url"
                    defaultValue={editing?.streamUrl}
                  />
                </label>
              </>
            )}
          </div>
          <div>
            <button className="admin-secondary admin-save-draft" type="submit" name="intent" value="draft" disabled={imageUploading || saving}>Save draft</button>
            <button
              className="admin-primary"
              type="submit"
              name="intent"
              value={editing ? "save" : "publish"}
              disabled={imageUploading || saving}
            >
              {imageUploading
                ? `Uploading image… ${imageUploadProgress}%`
                : saving
                  ? "Publishing…"
                  : editing
                    ? "Save changes"
                    : "Publish now"}
            </button>
            <button
              className="admin-secondary"
              type="button"
              disabled={saving}
              onClick={closeEditor}
            >
              Cancel
            </button>
          </div>
        </form>
      )}
      <p className="admin-flash">{message}</p>
      <div className="admin-content-tools advanced">
        <label>
          <span>Search the content library</span>
          <div>
            <i>⌕</i>
            <input
              type="search"
              value={query}
              onChange={(event) => {
                setQuery(event.target.value);
                setPage(1);
              }}
              placeholder="Search by title, category or content…"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                aria-label="Clear content search"
              >
                ×
              </button>
            )}
          </div>
        </label>
        <select
          value={typeFilter}
          onChange={(event) => {
            setTypeFilter(event.target.value);
            setPage(1);
          }}
        >
          <option value="">All content types</option>
          {contentTypes.map(([value, label]) => (
            <option value={value} key={value}>
              {label}
            </option>
          ))}
        </select>
        <span>{total.toLocaleString()} records</span>
      </div>
      <div className="admin-table content-library-table">
        <div className="admin-table-head">
          <span>Title</span>
          <span>Type</span>
          <span>Status</span>
          <span>Updated</span>
          <span>Actions</span>
        </div>
        {loading ? (
          <div className="admin-empty content-library-empty">
            <b className="content-loading-ring" />
            <h3>Loading the editorial library…</h3>
            <p>Synchronizing Radio Pacis content.</p>
          </div>
        ) : items.length === 0 ? (
          <div className="admin-empty content-library-empty">
            <b>0</b>
            <h3>No content matches this view.</h3>
            <p>Try another search or create a new editorial record.</p>
            <button
              className="admin-primary"
              onClick={() => {
                setQuery("");
                setTypeFilter("");
              }}
            >
              View all content
            </button>
          </div>
        ) : (
          items.map((item) => (
            <div
              className={`admin-table-row content-row status-${item.status}`}
              key={item._id}
            >
              <span>
                <i className={`content-type-mark type-${item.type}`}>
                  {item.type.slice(0, 1).toUpperCase()}
                </i>
                <span>
                  <strong>{item.title}</strong>
                  <small>{item.category || "General"}</small>
                </span>
              </span>
              <span className={`admin-chip type-${item.type}`}>
                {item.type}
              </span>
              <span>
                <i className="content-status-dot" />
                <select
                  value={item.status}
                  onChange={(event) =>
                    update(item._id, { status: event.target.value })
                  }
                  aria-label={`Status for ${item.title}`}
                >
                  <option value="draft">Draft</option>
                  <option value="published">Published</option>
                  <option value="archived">Archived</option>
                </select>
              </span>
              <span>
                <small>Last updated</small>
                {new Date(item.updatedAt).toLocaleDateString()}
              </span>
              <span>
                <button
                  className="content-edit"
                  onClick={() => {
                    setEditing(item);
                    setHandoff(null);
                    setEditorType(item.type);
                    setAudioPreview(item.metadata?.audioUrl || "");
                    setImagePath(item.image || "");
                    setImageUploadProgress(0);
                    setEditorOpen(true);
                    window.scrollTo({ top: 0, behavior: "smooth" });
                  }}
                >
                  Edit
                </button>
                <button
                  className="content-delete"
                  onClick={() => remove(item._id)}
                >
                  Delete
                </button>
              </span>
            </div>
          ))
        )}
      </div>
      <div className="admin-pagination">
        <button
          disabled={page <= 1}
          onClick={() => setPage((value) => value - 1)}
        >
          ← Previous
        </button>
        <span>
          Page {page} of {pages}
        </span>
        <button
          disabled={page >= pages}
          onClick={() => setPage((value) => value + 1)}
        >
          Next →
        </button>
      </div>
    </>
  );
}
