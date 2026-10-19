export type RssPodcastEpisode = {
  id: string;
  title: string;
  description: string;
  publishedAt: string;
  audioUrl: string;
  duration?: string;
  image?: string;
  series: string;
  sourceFeed: string;
};

export type PublicPodcastEpisode = {
  id: string;
  title: string;
  description: string;
  publishedAt: string;
  audioUrl: string;
  image: string;
  category: string;
  series: string;
  slug: string;
};

// A curated subset of the audio already hosted in the official Radio Pacis
// WordPress media library. CMS episodes are shown first; these tracks ensure
// the listening room remains useful while the editorial archive is populated.
export const radioPacisArchiveEpisodes: PublicPodcastEpisode[] = [
  {
    id: "rp-archive-hyper-potions-surf",
    title: "Surf — Hyper Potions",
    description: "A bright instrumental selection from the Radio Pacis royalty-free music archive.",
    publishedAt: "2018-04-30T07:04:20.000Z",
    audioUrl: "https://www.radiopacis.org/wp-content/uploads/2018/04/Hyper-Potions-Surf.mp3",
    image: "/media/programmes/sunset-flavor.jpg",
    category: "Music",
    series: "Radio Pacis Music Archive",
    slug: "archive-hyper-potions-surf",
  },
  {
    id: "rp-archive-fareoh-cloud-ten",
    title: "Cloud Ten — Fareoh",
    description: "Chill royalty-free music preserved in the official Radio Pacis audio collection.",
    publishedAt: "2018-04-30T07:04:16.000Z",
    audioUrl: "https://www.radiopacis.org/wp-content/uploads/2018/04/Fareoh-Cloud-Ten.mp3",
    image: "/media/programmes/night-cafe.jpg",
    category: "Music",
    series: "Radio Pacis Music Archive",
    slug: "archive-fareoh-cloud-ten",
  },
  {
    id: "rp-archive-elementd-giving-in",
    title: "Giving In — ElementD feat. Mees van den Berg",
    description: "An electronic music feature from the station's existing royalty-free archive.",
    publishedAt: "2018-04-30T07:04:14.000Z",
    audioUrl: "https://www.radiopacis.org/wp-content/uploads/2018/04/ElementD-Giving-In-feat.-Mees-Van-Den-Berg.mp3",
    image: "/media/programmes/in-da-mood.jpg",
    category: "Music",
    series: "Radio Pacis Music Archive",
    slug: "archive-elementd-giving-in",
  },
  {
    id: "rp-archive-arensky-dreams",
    title: "Dreams — Arensky feat. Rosendale",
    description: "A vocal chill selection from Radio Pacis's official website audio library.",
    publishedAt: "2018-04-30T07:03:55.000Z",
    audioUrl: "https://www.radiopacis.org/wp-content/uploads/2018/04/Arensky-Dreams-ft.-Rosendale.mp3",
    image: "/media/programmes/evening-drive.jpg",
    category: "Music",
    series: "Radio Pacis Music Archive",
    slug: "archive-arensky-dreams",
  },
  {
    id: "rp-archive-prefekt-numb",
    title: "Numb — Prefekt feat. Johnning",
    description: "A listener music selection from the station's published royalty-free collection.",
    publishedAt: "2018-04-30T07:03:48.000Z",
    audioUrl: "https://www.radiopacis.org/wp-content/uploads/2018/04/Prefekt-Numb-ft.-Johnning.mp3",
    image: "/media/programmes/pacis-drive.jpg",
    category: "Music",
    series: "Radio Pacis Music Archive",
    slug: "archive-prefekt-numb",
  },
];

// Keep the legacy catalogue available for later media recovery, but do not
// publish players that still depend on the old Radio Pacis website origin.
export const independentArchiveEpisodes = radioPacisArchiveEpisodes.filter(
  (episode) => !new URL(episode.audioUrl).hostname.endsWith("radiopacis.org"),
);

export function podcastPlainText(value: unknown, maxLength = 220) {
  const decoded = String(value || "")
    .replace(/<[^>]+>/g, " ")
    .replace(/&#(\d+);/g, (_, code: string) => String.fromCodePoint(Number(code)))
    .replace(/&#x([0-9a-f]+);/gi, (_, code: string) => String.fromCodePoint(parseInt(code, 16)))
    .replace(/&(?:ldquo|rdquo|quot);/gi, '"')
    .replace(/&(?:lsquo|rsquo|apos);/gi, "'")
    .replace(/&(?:ndash);/gi, "–")
    .replace(/&(?:mdash);/gi, "—")
    .replace(/&hellip;/gi, "…")
    .replace(/&amp;/gi, "&")
    .replace(/&nbsp;/gi, " ")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/\s+/g, " ")
    .trim();
  if (decoded.length <= maxLength) return decoded;
  return `${decoded.slice(0, maxLength).replace(/\s+\S*$/, "").trim()}…`;
}

export function podcastArtwork(value: unknown) {
  const candidate = String(value || "").trim();
  if (!candidate || /^\/brand\/radio-pacis-(?:app-icon-\d+|favicon)\.png$/i.test(candidate)) return undefined;
  return candidate;
}
function decode(value = "") {
  return value
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/<[^>]+>/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/\s+/g, " ")
    .trim();
}
function tag(xml: string, name: string) {
  return (
    xml.match(
      new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${name}>`, "i"),
    )?.[1] || ""
  );
}
function attribute(xml: string, element: string, name: string) {
  return (
    xml.match(
      new RegExp(`<${element}[^>]*\\s${name}=["']([^"']+)["'][^>]*>`, "i"),
    )?.[1] || ""
  );
}
export async function parsePodcastFeed(
  feedUrl: string,
): Promise<RssPodcastEpisode[]> {
  const url = new URL(feedUrl);
  if (!/^https?:$/.test(url.protocol))
    throw new Error("Podcast feed must use HTTP or HTTPS");
  const response = await fetch(url, {
    headers: { Accept: "application/rss+xml, application/xml, text/xml" },
    next: { revalidate: 900 },
    signal: AbortSignal.timeout(12_000),
  });
  if (!response.ok) throw new Error(`Podcast feed returned ${response.status}`);
  const xml = (await response.text()).slice(0, 5_000_000);
  const channel = tag(xml, "channel");
  const series = decode(tag(channel, "title")) || url.hostname;
  return [...xml.matchAll(/<item(?:\s[^>]*)?>([\s\S]*?)<\/item>/gi)]
    .slice(0, 100)
    .map((match, index) => {
      const item = match[1];
      const audioUrl =
        attribute(item, "enclosure", "url") || tag(item, "media:content");
      const guid =
        decode(tag(item, "guid")) || audioUrl || `${feedUrl}#${index}`;
      return {
        id: guid,
        title: decode(tag(item, "title")) || "Untitled episode",
        description: decode(
          tag(item, "description") || tag(item, "content:encoded"),
        ),
        publishedAt: new Date(
          decode(tag(item, "pubDate")) || Date.now(),
        ).toISOString(),
        audioUrl,
        duration: decode(tag(item, "itunes:duration")),
        image: attribute(item, "itunes:image", "href"),
        series,
        sourceFeed: feedUrl,
      };
    })
    .filter((episode) => /^https?:\/\//.test(episode.audioUrl));
}
export async function loadExternalPodcastFeeds(feedUrls: string[]) {
  const results = await Promise.allSettled(
    feedUrls.filter(Boolean).map(parsePodcastFeed),
  );
  return results.flatMap((result) =>
    result.status === "fulfilled" ? result.value : [],
  );
}
