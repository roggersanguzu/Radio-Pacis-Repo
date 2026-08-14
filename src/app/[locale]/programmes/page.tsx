import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { PageHero } from "@/components/page-hero";
import { HeadphonesIcon, PlayIcon } from "@/components/icons";
import { programmes } from "@/data/site";
import { getPublishedContent } from "@/lib/content";
import { pageMetadata } from "@/lib/seo";
import { OptimisticBookmark } from "@/components/optimistic-bookmark";
import { isLocale } from "@/i18n/config";
import { orderProgrammes } from "@/lib/programme-order";

export const metadata: Metadata = pageMetadata({
  title: "Radio Programmes",
  description: "Explore Radio Pacis programmes covering news, faith, music, culture, education and community conversations.",
  path: "/programmes",
  keywords: ["Radio Pacis programmes", "Uganda radio shows", "Northern Uganda programmes"],
});

type ProgrammeCard = {
  id: string;
  title: string;
  image?: string;
  category: string;
  station: string;
  time: string;
};

function programmeInitials(title: string) {
  return title
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase())
    .join("");
}

export default async function ProgrammesPage({ params }: { params: Promise<{ locale: string }> }) {
  const requestedLocale = (await params).locale;
  const locale = isLocale(requestedLocale) ? requestedLocale : "en";
  const dynamic = await getPublishedContent("programme", 60, 0, locale);
  const mapped: ProgrammeCard[] = dynamic.length
    ? dynamic.map((item: {
        _id?: string;
        title: string;
        image?: string;
        category?: string;
        metadata?: { station?: string; time?: string };
      }, index: number) => ({
        id: item._id || `programme-${index}`,
        title: item.title,
        image: item.image,
        category: item.category || "Radio Pacis",
        station: item.metadata?.station || "Radio Pacis",
        time: item.metadata?.time || "See weekly schedule",
      }))
    : programmes.map((item, index) => ({ ...item, id: `fallback-${index}` }));

  // Older imports can contain the same programme more than once.
  const shows = orderProgrammes(Array.from(
    new Map(mapped.map((show) => [show.title.trim().toLocaleLowerCase(), show])).values(),
  ));

  return <>
    <PageHero
      eyebrow="Programmes"
      title="There’s always something worth hearing."
      description="Faith, news, music, culture and conversations made for the communities we serve."
    />
    <section className="content-section alt">
      <div className="container">
        <div className="podcast-promo">
          <div>
            <span>New · Listen on demand</span>
            <h2>Missed it live? Take Radio Pacis with you.</h2>
            <p>Browse audio reports and community stories with search, downloads and an advanced player.</p>
          </div>
          <Link className="button button-light" href="/programmes/podcasts"><HeadphonesIcon /> Explore podcasts</Link>
        </div>
        <div className="programme-toolbar">
          <div><span className="eyebrow">On Radio Pacis</span><h2>Explore our shows</h2></div>
          <Link className="button button-primary" href="/programmes/schedule">Full weekly schedule</Link>
        </div>
        <div className="programme-grid">
          {shows.map((show, index) => <article className="programme-card" key={show.id}>
            <div className={`programme-cover tone-${index % 4}`}>
              {show.image
                ? <Image src={show.image} alt="" fill sizes="(max-width: 650px) 100vw, 33vw" loading={index < 3 ? "eager" : "lazy"} />
                : <div className="programme-art" aria-hidden="true">
                    <i /><i />
                    <strong>{programmeInitials(show.title) || "RP"}</strong>
                    <small>Radio Pacis original</small>
                  </div>}
              <span>{show.station}</span>
              <Link href={`/${locale}#listen-live`} aria-label={`Listen to ${show.title}`}><PlayIcon /></Link>
            </div>
            <section>
              <span>{show.category}</span>
              <h2>{show.title}</h2>
              <p>{show.time}</p>
              <OptimisticBookmark id={show.id} label={show.title} />
            </section>
          </article>)}
        </div>
      </div>
    </section>
  </>;
}
