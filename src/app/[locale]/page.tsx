import Image from "next/image";
import Link from "next/link";
import type { Metadata } from "next";
import { ArrowRight, HeadphonesIcon, PlayIcon } from "@/components/icons";
import { JsonLd } from "@/components/json-ld";
import { HeroCarousel } from "@/components/hero-carousel";
import { InstallAppButton } from "@/components/install-app-button";
import { StationCard } from "@/components/station-card";
import { newsItems, programmes } from "@/data/site";
import {
  defaultHeroSlides,
  getLiveStations,
  getPublishedContent,
  getSiteSettings,
  type HeroSlide,
} from "@/lib/content";
import { absoluteUrl, defaultDescription, pageMetadata } from "@/lib/seo";
import { isLocale } from "@/i18n/config";
import { HomeFeaturedProgrammes } from "@/components/home-featured-programmes";
import { getWeeklySchedule } from "@/lib/schedule";
import { NewsImagePreview } from "@/components/news-image-preview";
import { PlatformIcon } from "@/components/platform-icon";
import { NewsFallbackVisual } from "@/components/news-fallback-visual";
import { ReactionBar } from "@/components/reactions/reaction-bar";
import { AdvertTrackingCard } from "@/components/advert-tracking-card";
import { HomePodcastShelf } from "@/components/home-podcast-shelf";
import type { PodcastEpisode } from "@/components/podcast-library";
import { independentArchiveEpisodes, podcastArtwork, podcastPlainText } from "@/lib/podcasts";

export const metadata: Metadata = pageMetadata({
  title: "Radio Pacis Uganda | Listen Live and Read Northern Uganda News",
  description: defaultDescription,
  path: "/",
  keywords: [
    "Radio Pacis live",
    "Arua news",
    "West Nile radio",
    "Northern Uganda radio",
  ],
});

function HeroLine({ text }: { text: string }) {
  const lastSpace = text.lastIndexOf(" ");
  if (lastSpace < 0) return <>{text}</>;
  return (
    <>
      {text.slice(0, lastSpace + 1)}
      <em>{text.slice(lastSpace + 1)}</em>
    </>
  );
}

type HomeNewsCard = {
  title: string;
  category: string;
  excerpt: string;
  date: string;
  slug?: string;
  image?: string;
};

export default async function Home({ params }: { params: Promise<{ locale: string }> }) {
  const requestedLocale = (await params).locale;
  const locale = isLocale(requestedLocale) ? requestedLocale : "en";
  const [settings, stations, dynamicNews, dynamicProgrammes, dynamicPodcasts, weeklySchedule] =
    await Promise.all([
      getSiteSettings(),
      getLiveStations(),
      getPublishedContent("news", 6, 0, locale),
      getPublishedContent("programme", 60, 0, locale),
      getPublishedContent("podcast", 8, 0, locale),
      getWeeklySchedule(locale),
    ]);
  const homePodcasts: PodcastEpisode[] = [
    ...dynamicPodcasts
      .filter((item: { metadata?: { audioUrl?: string } }) => item.metadata?.audioUrl)
      .map((item: { _id: string; title: string; slug: string; excerpt?: string; image?: string; category?: string; publishedAt?: string; createdAt: string; metadata: { audioUrl: string; series?: string } }) => ({
        id: item._id,
        title: podcastPlainText(item.title, 100),
        slug: item.slug,
        excerpt: podcastPlainText(item.excerpt || "Listen to this Radio Pacis episode on demand."),
        image: podcastArtwork(item.image),
        category: item.category || "Community",
        date: new Date(item.publishedAt || item.createdAt).toISOString(),
        audioUrl: item.metadata.audioUrl,
        series: item.metadata.series || "Radio Pacis Podcasts",
      })),
    ...independentArchiveEpisodes.map(item => ({ id: item.id, title: item.title, slug: item.slug, excerpt: item.description, image: item.image, category: item.category, date: item.publishedAt, audioUrl: item.audioUrl, series: item.series })),
  ];
  const databaseNews: HomeNewsCard[] = dynamicNews
    .slice(0, 6)
    .map(
      (
        item: {
          title: string;
          slug?: string;
          image?: string;
          category?: string;
          excerpt?: string;
          publishedAt?: string;
          createdAt: string;
        },
      ) => ({
        title: item.title,
        slug: item.slug,
        image: item.image || "",
        category: item.category || "News",
        excerpt:
          item.excerpt ||
          "Read the latest update from the Radio Pacis newsroom.",
        date: new Date(item.publishedAt || item.createdAt).toLocaleDateString(
          locale === "en" ? "en-UG" : locale,
          { day: "numeric", month: "long", year: "numeric" },
        ),
      }),
    );
  const databaseTitles = new Set(databaseNews.map((item) => item.title));
  const fallbackNews: HomeNewsCard[] = newsItems.filter((item) => !databaseTitles.has(item.title)).map(item => ({ ...item, image: "" }));
  const latestNews: HomeNewsCard[] = [...databaseNews, ...fallbackNews].slice(
    0,
    6,
  );
  const enabledHeroSlides = settings.heroSlides
    .filter(
      (slide: HeroSlide) =>
        slide.enabled &&
        /^(?:\/api\/media\/\d+|\/(?:media|uploads)\/|https:\/\/res\.cloudinary\.com\/).+/i.test(
          slide.image,
        ),
    )
    .slice(0, 10);
  const heroSlides = enabledHeroSlides.length
    ? enabledHeroSlides
    : defaultHeroSlides.slice(0, 1);
  const structuredData = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": `${absoluteUrl("/")}#organization`,
        name: "Radio Pacis",
        alternateName: "Radio Pacis Uganda",
        url: absoluteUrl("/"),
        logo: {
          "@type": "ImageObject",
          url: absoluteUrl("/brand/radio-pacis-favicon.png"),
          width: 512,
          height: 512,
        },
        image: absoluteUrl("/media/home/pacis-studio-wide.jpg"),
        description: defaultDescription,
        foundingDate: "2004",
        email: settings.contactEmail,
        telephone: settings.contactPhone,
        address: {
          "@type": "PostalAddress",
          streetAddress: "2V8V+2Q7",
          addressLocality: "Arua",
          addressCountry: "UG",
        },
        sameAs: [
          "https://www.facebook.com/RadioPacis",
          "https://twitter.com/radiopacisnews",
        ],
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
      ...stations.map((station) => ({
        "@type": "RadioBroadcastService",
        "@id": `${absoluteUrl("/")}#station-${station.frequency.replace(/\W/g, "-").toLowerCase()}`,
        name: `Radio Pacis ${station.frequency} ${station.location}`,
        broadcastDisplayName: `Radio Pacis ${station.location}`,
        broadcastFrequency: station.frequency,
        areaServed: station.location,
        url: absoluteUrl("/#listen-live"),
        broadcaster: { "@id": `${absoluteUrl("/")}#organization` },
        availableChannel: {
          "@type": "ServiceChannel",
          serviceUrl: station.stream,
        },
      })),
    ],
  };
  return (
    <>
      <JsonLd data={structuredData} />
      <section className="hero">
        <HeroCarousel slides={heroSlides} />
        <div className="hero-overlay" />
        <div className="hero-pattern" />
        <div className="container hero-content">
          <div className="hero-copy">
            <span className="hero-kicker">
              <span />
              {settings.heroEyebrow}
            </span>
            <h1>
              <span>
                <HeroLine text={settings.heroLineOne} />
              </span>
              <span>
                <HeroLine text={settings.heroLineTwo} />
              </span>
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

      <div className="container home-advert-tracker"><AdvertTrackingCard /></div>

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

      <section className="section listen-hub">
        <div className="container">
          <div className="section-heading split-heading">
            <div>
              <span className="eyebrow">Choose your signal</span>
              <h2>
                Four frequencies.
                <br />
                <em>One connected community.</em>
              </h2>
            </div>
            <Link className="text-link" href="/programmes/schedule">
              See the full schedule
              <ArrowRight />
            </Link>
          </div>
          <div className="station-cards">
            {stations.map((station, index) => <StationCard station={station} index={index} key={station.frequency} />)}
          </div>
          <div className="station-reaction-panel"><div><span>Live audience pulse</span><strong>How does the current programme make you feel?</strong></div><ReactionBar station={stations[0]?.frequency || "90.9 FM"} /></div>
          <div className="listen-marquee" aria-label="Radio Pacis listening features">
            <div>
              {["Live radio", "Four stations", "Catch-up shows", "Local languages", "Community voices", "24/7 broadcast", "Live requests", "Northern Uganda"].map((item) => (
                <span key={item}>{item}<i /></span>
              ))}
              {["Live radio", "Four stations", "Catch-up shows", "Local languages", "Community voices", "24/7 broadcast", "Live requests", "Northern Uganda"].map((item) => (
                <span aria-hidden="true" key={`${item}-copy`}>{item}<i /></span>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="section mission-section">
        <div className="container mission-grid">
          <div className="mission-media">
            <div className="mission-visual-stage">
              <div className="mission-station-tag">
                <i /> Live from Arua
              </div>
              <div className="mission-image-wrap">
                <Image
                  src="/media/home/pacis-studio.jpg"
                  alt="Radio Pacis studio"
                  fill
                  sizes="(max-width: 800px) 92vw, 39vw"
                />
                <div className="mission-image-shade" />
                <div className="mission-studio-console">
                  <div>
                    <span>On air</span>
                    <strong>Peace of Christ for all</strong>
                  </div>
                  <div className="mission-wave" aria-hidden="true">
                    {Array.from({ length: 11 }, (_, index) => (
                      <i
                        style={{ "--wave": index } as React.CSSProperties}
                        key={index}
                      />
                    ))}
                  </div>
                </div>
              </div>
              <div
                className="mission-frequencies"
                aria-label="Radio Pacis FM frequencies"
              >
                <span>
                  <b>90.9</b>
                  <small>Arua</small>
                </span>
                <span>
                  <b>94.5</b>
                  <small>Nebbi</small>
                </span>
                <span>
                  <b>101.4</b>
                  <small>Gulu</small>
                </span>
                <span>
                  <b>104.8</b>
                  <small>Moyo</small>
                </span>
              </div>
            </div>
            <div className="impact-card">
              <small>Regional reach</small>
              <strong>5M+</strong>
              <span>potential listeners across the region</span>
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
                <small>Across Northern Uganda</small>
              </div>
              <div>
                <strong>24/7</strong>
                <span>Broadcasting</span>
                <small>Always close to you</small>
              </div>
              <div>
                <strong>20+</strong>
                <span>Years on air</span>
                <small>Trusted since 2004</small>
              </div>
            </div>
            <Link className="button button-light" href="/about">
              Our story
              <ArrowRight />
            </Link>
          </div>
        </div>
      </section>

      <section className="section news-section">
        <div className="container">
          <div className="section-heading split-heading">
            <div>
              <span className="eyebrow">Latest from the newsroom</span>
              <h2>Know what matters.<br /><em>Stay close to home.</em></h2>
            </div>
            <Link className="text-link" href="/news">View all stories <ArrowRight /></Link>
          </div>
          <div className="news-grid">
            {latestNews.map((item, index) => (
              <article className={`news-card ${index === 0 ? "featured" : ""} ${item.image ? "has-image" : "text-only"}`} key={item.slug || item.title}>
                {item.image && <div className="news-visual news-photo">
                  <NewsImagePreview src={item.image} alt={item.title} />
                  <div className="editorial-orbit" aria-hidden="true"><i /><i /><b>{String(index + 1).padStart(2, "0")}</b></div>
                  <span className="news-category">{item.category}</span>
                </div>}
                {!item.image && <NewsFallbackVisual category={item.category} index={index} />}
                <Link className="news-copy" href={item.slug ? `/${locale}/news/${item.slug}` : `/${locale}/news`} aria-label={`Read ${item.title}`}>
                  <div><span>{item.date}</span><span>{item.category}</span></div>
                  <h3>{item.title}</h3>
                  <p>{item.excerpt}</p>
                  <span className="card-arrow"><ArrowRight /></span>
                </Link>
              </article>
            ))}
          </div>
        </div>
      </section>

      <HomePodcastShelf episodes={homePodcasts} locale={locale} />

      <section className="section digital-section">
        <div className="digital-glow" />
        <div className="container digital-grid">
          <div className="digital-copy">
            <span className="eyebrow light">Radio, reimagined</span>
            <h2>Everything you love.<br /><em>Always within reach.</em></h2>
            <p>Live broadcasting, programmes on demand, community participation and trusted local voices, brought together in one digital home.</p>
            <div className="digital-actions">
              <Link className="button button-primary" href="/programmes/podcasts"><PlayIcon /> Listen again</Link>
              <Link className="button button-ghost" href="/contact">Join the conversation <ArrowRight /></Link>
            </div>
          </div>
          <div className="feature-console">
            {[
              ["01", "Podcasts & on demand", "Replay programmes and interviews whenever it suits you.", "/programmes/podcasts"],
              ["02", "Live participation", "Request a song, send your story or speak to the studio.", "/contact"],
              ["03", "Four local signals", "Switch between Arua, Nebbi, Gulu and Moyo in one tap.", "#listen-live"],
              ["04", "Made for every screen", "A fast, accessible experience on mobile, tablet and desktop.", "/programmes"],
            ].map(([number, title, copy, href]) => (
              <Link href={href} key={number}>
                <PlatformIcon number={number} />
                <div><h3>{title}</h3><p>{copy}</p></div>
                <ArrowRight />
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="section community-gateway" id="digital-platform">
        <div className="container">
          <div className="section-heading split-heading">
            <div><span className="eyebrow">Closer to your community</span><h2>A place for every voice.<br /><em>Make yourself at home.</em></h2></div>
            <p className="heading-note">Your station, beyond the airwaves. Find a programme you love, share what matters or help local voices travel further.</p>
          </div>
          <div className="community-gateway-grid">
            <article className="gateway-listen">
              <Image src="/media/home/pacis-studio-wide.jpg" alt="Inside the Radio Pacis broadcast studio" fill sizes="(max-width: 800px) 100vw, 50vw" />
              <div className="gateway-content"><span className="eyebrow light">Always close to home</span><h3>Your day.<br />Your soundtrack.</h3><p>Four local stations. Familiar voices. Stories and conversations that keep us connected.</p><Link className="button button-light" href={`/${locale}#listen-live`}><PlayIcon /> Listen live</Link><Link className="gateway-secondary" href={`/${locale}/programmes/schedule`}>Explore the weekly schedule <ArrowRight /></Link></div>
            </article>
            <article className="gateway-voice"><PlatformIcon number="08" /><span className="eyebrow">Start a conversation</span><h3>Big stories begin<br />with your voice.</h3><p>Tell our newsroom what is happening near you. Send a tip, share an event or reach the studio.</p><Link className="text-link" href={`/${locale}/contact#voice-reporter`}>Share your story <ArrowRight /></Link></article>
            <article className="gateway-replay"><HeadphonesIcon /><div><span className="eyebrow">On your own time</span><h3>Good listening stays with you.</h3><p>Catch up on interviews, community conversations and favourite programmes.</p><Link className="text-link" href={`/${locale}/programmes/podcasts`}>Find your next listen <ArrowRight /></Link></div></article>
            <article className="gateway-support"><div><span className="eyebrow">Grow something good</span><h3>Local roots. Lasting impact.</h3><p>Support independent community radio or connect your business with our listeners.</p></div><Link className="text-link" href={`/${locale}/support`}>Partner with Radio Pacis <ArrowRight /></Link></article>
          </div>
        </div>
      </section>

      <section className="app-install-band" id="install-app">
        <div className="container">
          <div>
            <span className="eyebrow">Radio Pacis on your device</span>
            <h2>One tap from the voices you trust.</h2>
          </div>
          <InstallAppButton />
        </div>
      </section>

      <HomeFeaturedProgrammes programmes={dynamicProgrammes.length ? dynamicProgrammes : programmes} schedule={weeklySchedule} locale={locale} />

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
