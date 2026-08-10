import Script from "next/script";

export function JsonLd({ data, id = "structured-data" }: { data: Record<string, unknown>; id?: string }) {
  const json = JSON.stringify(data).replace(/</g, "\\u003c");
  return <Script id={id} type="application/ld+json" strategy="beforeInteractive" dangerouslySetInnerHTML={{ __html: json }} />;
}
