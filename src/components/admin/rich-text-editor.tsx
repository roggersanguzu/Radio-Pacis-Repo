"use client";

import { useRef, useState } from "react";

function normalizeLink(value: string) {
  const candidate = value.trim();
  if (!candidate) return "";
  const withScheme = /^(https?:|mailto:)/i.test(candidate) || candidate.startsWith("/") || candidate.startsWith("#")
    ? candidate
    : `https://${candidate}`;
  if (/^(javascript|data|vbscript):/i.test(withScheme)) return "";
  try {
    const url = new URL(withScheme, window.location.origin);
    if (!["http:", "https:", "mailto:"].includes(url.protocol)) return "";
    return withScheme;
  } catch {
    return "";
  }
}

export function RichTextEditor({ name, initialValue = "" }: { name: string; initialValue?: string }) {
  const editor = useRef<HTMLDivElement>(null);
  const selection = useRef<Range | null>(null);
  const [value, setValue] = useState(initialValue);
  const [linkDialogOpen, setLinkDialogOpen] = useState(false);
  const [linkUrl, setLinkUrl] = useState("");
  const [linkError, setLinkError] = useState("");

  function syncValue() {
    setValue(editor.current?.innerHTML || "");
  }

  function rememberSelection() {
    const current = window.getSelection();
    if (!current?.rangeCount || !editor.current?.contains(current.anchorNode)) return;
    selection.current = current.getRangeAt(0).cloneRange();
  }

  function restoreSelection() {
    if (!editor.current || !selection.current) return false;
    editor.current.focus();
    const current = window.getSelection();
    current?.removeAllRanges();
    current?.addRange(selection.current);
    return true;
  }

  function command(action: string, argument?: string) {
    editor.current?.focus();
    if (selection.current) restoreSelection();
    document.execCommand(action, false, argument);
    rememberSelection();
    syncValue();
  }

  function openLinkDialog() {
    rememberSelection();
    const selected = window.getSelection();
    const anchor = selected?.anchorNode instanceof Element
      ? selected.anchorNode.closest("a")
      : selected?.anchorNode?.parentElement?.closest("a");
    setLinkUrl(anchor?.getAttribute("href") || "");
    setLinkError("");
    setLinkDialogOpen(true);
  }

  function applyLink() {
    const safeUrl = normalizeLink(linkUrl);
    if (!safeUrl) {
      setLinkError("Enter a valid web address, email link, or internal path.");
      return;
    }
    if (!restoreSelection()) {
      setLinkError("Select the text you want to link, then choose Link again.");
      return;
    }
    document.execCommand("createLink", false, safeUrl);
    const current = window.getSelection();
    const node = current?.anchorNode instanceof Element
      ? current.anchorNode
      : current?.anchorNode?.parentElement;
    const anchor = node?.closest("a") || editor.current?.querySelector("a:focus");
    if (anchor) {
      anchor.setAttribute("target", "_blank");
      anchor.setAttribute("rel", "noopener noreferrer");
    }
    syncValue();
    rememberSelection();
    setLinkDialogOpen(false);
  }

  function removeLink() {
    rememberSelection();
    if (!restoreSelection()) {
      setLinkError("Place the cursor in a link or select linked text first.");
      return;
    }
    document.execCommand("unlink", false);
    syncValue();
    rememberSelection();
    setLinkError("");
  }

  return (
    <section className="admin-rich-editor">
      <header>
        <div role="toolbar" aria-label="Article formatting tools">
          <button type="button" onMouseDown={event => event.preventDefault()} onClick={() => command("formatBlock", "h2")} title="Heading">H2</button>
          <button type="button" onMouseDown={event => event.preventDefault()} onClick={() => command("bold")} title="Bold"><strong>B</strong></button>
          <button type="button" onMouseDown={event => event.preventDefault()} onClick={() => command("italic")} title="Italic"><em>I</em></button>
          <button type="button" onMouseDown={event => event.preventDefault()} onClick={() => command("underline")} title="Underline"><u>U</u></button>
          <button type="button" onMouseDown={event => event.preventDefault()} onClick={() => command("insertUnorderedList")} title="Bulleted list">• List</button>
          <button type="button" onMouseDown={event => event.preventDefault()} onClick={() => command("insertOrderedList")} title="Numbered list">1. List</button>
          <button type="button" onMouseDown={event => event.preventDefault()} onClick={() => command("formatBlock", "blockquote")} title="Quote">“ Quote</button>
          <button type="button" onMouseDown={event => { rememberSelection(); event.preventDefault(); }} onClick={openLinkDialog} title="Add or edit hyperlink">🔗 Link</button>
          <button type="button" onMouseDown={event => { rememberSelection(); event.preventDefault(); }} onClick={removeLink} title="Remove hyperlink">Unlink</button>
          <button type="button" onMouseDown={event => event.preventDefault()} onClick={() => command("removeFormat")} title="Clear formatting">Clear</button>
          <button type="button" onMouseDown={event => event.preventDefault()} onClick={() => command("undo")} title="Undo">↶</button>
          <button type="button" onMouseDown={event => event.preventDefault()} onClick={() => command("redo")} title="Redo">↷</button>
        </div>
        <span>{value.replace(/<[^>]*>/g, " ").trim().split(/\s+/).filter(Boolean).length} words</span>
      </header>
      <div
        ref={editor}
        className="admin-rich-editor-canvas"
        contentEditable
        suppressContentEditableWarning
        role="textbox"
        aria-multiline="true"
        aria-label="Full article content"
        data-placeholder="Write the complete article here…"
        onInput={syncValue}
        onKeyUp={rememberSelection}
        onMouseUp={rememberSelection}
        onFocus={rememberSelection}
        dangerouslySetInnerHTML={{ __html: initialValue }}
      />
      <textarea className="sr-only" name={name} value={value} readOnly tabIndex={-1} />
      {linkDialogOpen && (
        <div className="admin-rich-link-backdrop" onMouseDown={event => { if (event.target === event.currentTarget) setLinkDialogOpen(false); }}>
          <div className="admin-rich-link-dialog" role="dialog" aria-modal="true" aria-labelledby="rich-link-title">
            <h3 id="rich-link-title">Add a link</h3>
            <label htmlFor="rich-link-url">Web address</label>
            <input id="rich-link-url" type="text" inputMode="url" autoFocus value={linkUrl} onChange={event => { setLinkUrl(event.target.value); setLinkError(""); }} onKeyDown={event => { if (event.key === "Enter") { event.preventDefault(); applyLink(); } }} placeholder="https://example.com or /internal-page" />
            <small>Paste a URL or enter an internal path. A missing https:// will be added automatically.</small>
            {linkError && <p role="alert">{linkError}</p>}
            <footer><button type="button" onClick={() => setLinkDialogOpen(false)}>Cancel</button><button type="button" onClick={applyLink}>Apply link</button></footer>
          </div>
        </div>
      )}
      <footer><span>Rich text</span><small>Headings, emphasis, lists, quotations and secure hyperlinks are supported.</small></footer>
    </section>
  );
}
