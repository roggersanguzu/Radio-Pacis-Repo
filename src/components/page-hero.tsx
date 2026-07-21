import Link from "next/link";

export function PageHero({ eyebrow, title, description }: { eyebrow: string; title: string; description: string }) {
  return (
    <section className="page-hero"><div className="page-hero-orbit" /><div className="container"><div className="breadcrumbs"><Link href="/">Home</Link><span>/</span><span>{eyebrow}</span></div><span className="eyebrow light">{eyebrow}</span><h1>{title}</h1><p>{description}</p></div></section>
  );
}
