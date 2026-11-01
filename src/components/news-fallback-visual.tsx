import Image from "next/image";

export function NewsFallbackVisual({ category }: { category: string; index: number }) {
  return <div className="news-text-visual newsroom-edition"><span>{category}</span><Image src="/brand/radio-pacis-favicon.png" alt="" width={64} height={64} /><div><strong>Radio Pacis</strong><small>Newsroom dispatch</small></div></div>;
}
