"use client";

import { useRef, useState } from "react";

export function RichTextEditor({ name, initialValue = "" }: { name: string; initialValue?: string }) {
  const editor = useRef<HTMLDivElement>(null);
  const [value, setValue] = useState(initialValue);
  function command(action: string, argument?: string) { editor.current?.focus(); document.execCommand(action, false, argument); setValue(editor.current?.innerHTML || ""); }
  function addLink() { const url = window.prompt("Paste the complete link, including https://"); if (url && /^https?:\/\//i.test(url)) command("createLink", url); }
  return <section className="admin-rich-editor"><header><div role="toolbar" aria-label="Article formatting tools">
    <button type="button" onClick={() => command("formatBlock", "h2")} title="Heading">H2</button><button type="button" onClick={() => command("bold")} title="Bold"><strong>B</strong></button><button type="button" onClick={() => command("italic")} title="Italic"><em>I</em></button><button type="button" onClick={() => command("underline")} title="Underline"><u>U</u></button><button type="button" onClick={() => command("insertUnorderedList")} title="Bulleted list">• List</button><button type="button" onClick={() => command("insertOrderedList")} title="Numbered list">1. List</button><button type="button" onClick={() => command("formatBlock", "blockquote")} title="Quote">“ Quote</button><button type="button" onClick={addLink} title="Add hyperlink">🔗 Link</button><button type="button" onClick={() => command("unlink")} title="Remove hyperlink">Unlink</button><button type="button" onClick={() => command("removeFormat")} title="Clear formatting">Clear</button><button type="button" onClick={() => command("undo")} title="Undo">↶</button><button type="button" onClick={() => command("redo")} title="Redo">↷</button>
  </div><span>{value.replace(/<[^>]*>/g, " ").trim().split(/\s+/).filter(Boolean).length} words</span></header><div ref={editor} className="admin-rich-editor-canvas" contentEditable suppressContentEditableWarning role="textbox" aria-multiline="true" aria-label="Full article content" data-placeholder="Write the complete article here…" onInput={(event) => setValue(event.currentTarget.innerHTML)} dangerouslySetInnerHTML={{ __html: initialValue }} /><textarea className="sr-only" name={name} value={value} readOnly tabIndex={-1} /><footer><span>Rich text</span><small>Headings, emphasis, lists, quotations and secure hyperlinks are supported.</small></footer></section>;
}
