import sanitizeHtml from "sanitize-html";

export const canonicalNewsCategories = ["Political", "International", "Religious", "Sports", "Environment", "Health", "Others"] as const;

export function cleanEditorialHtml(value: unknown) {
  return sanitizeHtml(String(value || ""), {
    allowedTags: ["p", "br", "h2", "h3", "h4", "ul", "ol", "li", "strong", "em", "b", "i", "u", "blockquote", "a"],
    allowedAttributes: { a: ["href", "target", "rel"] },
    allowedSchemes: ["http", "https", "mailto"],
    transformTags: { a: (_tag, attributes) => ({ tagName: "a", attribs: { ...attributes, target: "_blank", rel: "noopener noreferrer" } }) },
  });
}

export function normalizeNewsCategory(value: unknown) {
  const category = String(value || "").trim();
  return canonicalNewsCategories.find(item => item.toLowerCase() === category.toLowerCase()) || "Others";
}
