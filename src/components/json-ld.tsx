export function JsonLd({ data, id = "structured-data" }: { data: Record<string, unknown>; id?: string }) {
  const json = JSON.stringify(data).replace(/</g, "\\u003c");
  return <template id={id} data-structured-data="application/ld+json" dangerouslySetInnerHTML={{ __html: json }} />;
}
