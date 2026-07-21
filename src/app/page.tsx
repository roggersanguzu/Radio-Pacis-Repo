import Image from "next/image";
import Link from "next/link";
import type { Metadata } from "next";
import { ArrowRight, HeadphonesIcon, PlayIcon } from "@/components/icons";
import { JsonLd } from "@/components/json-ld";
import { newsItems, programmes } from "@/data/site";
import { getLiveStations, getPublishedContent, getSiteSettings } from "@/lib/content";
import { absoluteUrl, defaultDescription, pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  title: "Radio Pacis Uganda | Listen Live and Read Northern Uganda News",
  description: defaultDescription,
  path: "/",
  keywords: ["Radio Pacis live", "Arua news", "West Nile radio", "Northern Uganda radio"],
});

function HeroLine({ text }: { text: string }) {
  const lastSpace = text.lastIndexOf(" ");
  if (lastSpace < 0) return <>{text}</>;
  return <>{text.slice(0, lastSpace + 1)}<em>{text.slice(lastSpace + 1)}</em></>;
}

export default async function Home() {
  const [settings, stations, dynamicNews, dynamicProgrammes] = await Promise.all([getSiteSettings(), getLiveStations(), getPublishedContent("news", 3), getPublishedContent("programme", 4)]);
  const fallbackNewsImages = [
    "/media/home/pacis-studio.jpg",
    "/media/home/pacis-studio-wide.jpg",
    "/brand/radio-pacis-3d.webp",
  ];
  const latestNews: { title: string; category: string; excerpt: string; date: string; slug?: string; image?: string }[] = dynamicNews.length ? dynamicNews.slice(0, 3).map((item: { title: string; slug?: string; image?: string; category?: string; excerpt?: string; publishedAt?: string; createdAt: string }, index: number) => ({ title: item.title, slug: item.slug, image: item.image || fallbackNewsImages[index], category: item.category || "News", excerpt: item.excerpt || "Read the latest update from the Radio Pacis newsroom.", date: new Date(item.publishedAt || item.createdAt).toLocaleDateString("en-UG", { day: "numeric", month: "long", year: "numeric" }) })) : newsItems.map((item, index) => ({ ...item, image: fallbackNewsImages[index] }));
  const featuredShows: { title: string; category: string; station: string; time: string; image: string }[] = dynamicProgrammes.length ? dynamicProgrammes.slice(0, 4).map((item: { title: string; category?: string; image?: string; metadata?: { station?: string; time?: string } }) => ({ title: item.title, category: item.category || "Programme", station: item.metadata?.station || "Radio Pacis", time: item.metadata?.time || "View schedule", image: item.image || "/brand/radio-pacis-favicon.png" })) : programmes.slice(0, 4);
  const structuredData = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": `${absoluteUrl("/")}#organization`,
        name: "Radio Pacis",
        alternateName: "Radio Pacis Uganda",
        url: absoluteUrl("/"),
        logo: { "@type": "ImageObject", url: absoluteUrl("/brand/radio-pacis-favicon.png"), width: 512, height: 512 },
        image: absoluteUrl("/media/home/pacis-studio-wide.jpg"),
        description: defaultDescription,
        foundingDate: "2004",
        email: settings.contactEmail,
        telephone: settings.contactPhone,
        address: { "@type": "PostalAddress", streetAddress: "2V8V+2Q7", addressLocality: "Arua", addressCountry: "UG" },
        sameAs: ["https://www.facebook.com/RadioPacis", "https://twitter.com/radiopacisnews"],
      },
      {
        "@type": "WebSite",
        "@id": `${absoluteUrl("/")}#website`,
        url: absoluteUrl("/"),
        name: "Radio Pacis",
        alternateName: "Radio Pacis Uganda",
        description: defaultDescription,
        publisher: { "@id": `${absoluteUrl("/")}#organization` },
        inLanguage: "en-UG",
      },
      ...stations.map(station => ({
        "@type": "RadioBroadcastService",
        "@id": `${absoluteUrl("/")}#station-${station.frequency.replace(/\W/g, "-").toLowerCase()}`,
        name: `Radio Pacis ${station.frequency} ${station.location}`,
        broadcastDisplayName: `Radio Pacis ${station.location}`,
        broadcastFrequency: station.frequency,
        areaServed: station.location,
        url: absoluteUrl("/#listen-live"),
        broadcaster: { "@id": `${absoluteUrl("/")}#organization` },
        availableChannel: { "@type": "ServiceChannel", serviceUrl: station.stream },
      })),
    ],
  };
  return (
    <>
      <JsonLd data={structuredData} />
      <section className="hero">
        <Image
          className="hero-image"
          src="/media/home/pacis-studio-wide.jpg"
          alt="Inside a Radio Pacis broadcast studio in Arua"
          fill
          priority
          sizes="100vw"
        />
        <div className="hero-overlay" />
        <div className="hero-pattern" />
        <div className="container hero-content">
          <div className="hero-copy">
            <span className="hero-kicker">
              <span />
              {settings.heroEyebrow}
            </span>
            <h1>
              <span><HeroLine text={settings.heroLineOne} /></span>
              <span><HeroLine text={settings.heroLineTwo} /></span>
            </h1>
            <p>{settings.heroDescription}</p>
            <div className="hero-actions">
              <a className="button button-primary" href="#listen-live">
                <PlayIcon />
                Listen live
              </a>
              <Link className="button button-ghost" href="/about">
                Discover our story
                <ArrowRight />
              </Link>
            </div>
          </div>
          <aside className="hero-on-air">
            <div className="on-air-heading">
              <span>
                <i />
                On air now
              </span>
              <small>Live across 4 stations</small>
            </div>
            {stations.map((station) => (
              <a
                href="#listen-live"
                className="on-air-row"
                key={station.frequency}
              >
                <span
                  className="frequency"
                  style={
                    {
                      "--station-accent": station.accent,
                    } as React.CSSProperties
                  }
                >
                  {station.frequency}
                </span>
                <span>
                  <strong>{station.show}</strong>
                  <small>{station.location} · Live</small>
                </span>
                <span className="mini-play">
                  <PlayIcon />
                </span>
              </a>
            ))}
          </aside>
        </div>
        <div className="hero-scroll">
          <span>Explore</span>
          <i />
        </div>
      </section>

      <section className="frequency-strip" id="listen-live">
        <div className="container frequency-inner">
          <div className="frequency-intro">
            <HeadphonesIcon />
            <span>
              <small>Tune in</small>
              <strong>Wherever you are</strong>
            </span>
          </div>
          {stations.map((station) => (
            <div className="frequency-item" key={station.frequency}>
              <strong>{station.frequency}</strong>
              <span>{station.location}</span>
            </div>
          ))}
        </div>
      </section>

      <section className="section news-section">
        <div className="container">
          <div className="section-heading split-heading">
            <div>
              <span className="eyebrow">From our newsroom</span>
              <h2>
                Stories that shape
                <br />
                <em>our community.</em>
              </h2>
            </div>
            <Link className="text-link" href="/news">
              View all stories
              <ArrowRight />
            </Link>
          </div>
          <div className="news-grid">
            {latestNews.map((item, index) => (
              <article
                className={`news-card ${index === 0 ? "featured" : ""}`}
                key={item.title}
              >
                <div className={`news-visual news-visual-${index + 1}`}>
                  {item.image && <Image src={item.image} alt="" fill sizes={index === 0 ? "(max-width: 900px) 100vw, 42vw" : "(max-width: 900px) 100vw, 27vw"} />}
                  <div className="card-image-shade" />
                  <span>{item.category}</span>
                  <div className="news-signal">
                    <i />
                    <i />
                    <i />
                    <i />
                  </div>
                </div>
                <div className="news-copy">
                  <div>
                    <span>{item.date}</span>
                    <span>4 min read</span>
                  </div>
                  <h3>
                    <Link href={item.slug ? `/news/${item.slug}` : "/news"}>{item.title}</Link>
                  </h3>
                  <p>{item.excerpt}</p>
                  <Link
                    className="card-arrow"
                    href={item.slug ? `/news/${item.slug}` : "/news"}
                    aria-label={`Read ${item.title}`}
                  >
                    <ArrowRight />
                  </Link>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="section mission-section">
        <div className="container mission-grid">
          <div className="mission-media">
            <div className="mission-image-wrap">
              <Image
                src="/media/home/pacis-studio.jpg"
                alt="Radio Pacis studio"
                fill
                sizes="(max-width: 800px) 100vw, 46vw"
              />
            </div>
            <div className="impact-card">
              <strong>5M+</strong>
              <span>
                potential listeners
                <br />
                across the region
              </span>
            </div>
          </div>
          <div className="mission-copy">
            <span className="eyebrow light">Our identity</span>
            <h2>
              More than radio.
              <br />
              <em>A force for good.</em>
            </h2>
            <p className="mission-lead">
              Founded by the Catholic Diocese of Arua, Radio Pacis exists to
              bring the “Peace of Christ for all.”
            </p>
            <p>
              Our programmes educate, entertain and inform in creative ways that
              respect the dignity and diversity of every listener. From local
              languages to local solutions, the community is at the centre of
              everything we broadcast.
            </p>
            <div className="mission-values">
              <div>
                <strong>04</strong>
                <span>FM frequencies</span>
              </div>
              <div>
                <strong>24/7</strong>
                <span>Broadcasting</span>
              </div>
              <div>
                <strong>20+</strong>
                <span>Years on air</span>
              </div>
            </div>
            <Link className="button button-light" href="/about">
              Our story
              <ArrowRight />
            </Link>
          </div>
        </div>
      </section>

      <section className="section shows-section">
        <div className="container">
          <div className="section-heading split-heading">
            <div>
              <span className="eyebrow">Made for you</span>
              <h2>
                Find your next
                <br />
                <em>favourite show.</em>
              </h2>
            </div>
            <Link className="text-link" href="/programmes">
              Explore programmes
              <ArrowRight />
            </Link>
          </div>
          <div className="shows-grid">
            {featuredShows.map((show) => (
              <article className="show-card" key={show.title}>
                <div className="show-image">
                  <Image
                    src={show.image}
                    alt=""
                    fill
                    sizes="(max-width: 600px) 85vw, 25vw"
                  />
                  <span>{show.station}</span>
                  <a href="#listen-live" aria-label={`Listen to ${show.title}`}>
                    <PlayIcon />
                  </a>
                </div>
                <div className="show-copy">
                  <span>{show.category}</span>
                  <h3>{show.title}</h3>
                  <p>{show.time}</p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="community-cta">
        <div className="community-pattern" />
        <div className="container">
          <span className="eyebrow light">Your voice matters</span>
          <h2>
            Let’s keep the conversation <em>going.</em>
          </h2>
          <p>
            Share a story, request a song, ask a question or tell us what is
            happening in your community.
          </p>
          <div>
            <Link className="button button-light" href="/contact">
              Talk to us
              <ArrowRight />
            </Link>
            <Link className="button button-outline-light" href="/support">
              Support Radio Pacis
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
