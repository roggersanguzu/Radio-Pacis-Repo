export const officialLogo = "/brand/radio-pacis-favicon.png";

export const originalLogo = "/brand/radio-pacis-original.jpg";

export const stationCover = "/media/home/station-cover.jpg";

export type Station = {
  frequency: string;
  location: string;
  show: string;
  tagline: string;
  accent: string;
  stream: string;
  presenter?: string;
  artwork?: string;
  streams?: {
    src: string;
    type: "audio/aac" | "audio/mpeg" | "application/vnd.apple.mpegurl";
  }[];
};

/**
 * Canonical Radio Pacis streams, verified against the station's official site
 * and the ICY identity returned by each streaming server.
 */
export const officialStationStreams: Readonly<Record<string, string>> = {
  "90.9 FM": "https://radiopacisuganda.radioca.st/stream",
  "94.5 FM": "https://radiopacisuganda2-radiopacisugand2.radioca.st/stream",
  "101.4 FM": "https://radiopacisuganda3-radiopacisugand2.radioca.st/stream",
  "104.8 FM": "https://radiopacisuganda4-radiopacisugand2.radioca.st/stream",
};

const stationFrequencyByLocation: Readonly<Record<string, string>> = {
  arua: "90.9 FM",
  nebbi: "94.5 FM",
  gulu: "101.4 FM",
  moyo: "104.8 FM",
};

export const officialFrequencies = Object.freeze(
  Object.keys(officialStationStreams),
);

export function canonicalStationFrequency(
  location: unknown,
  frequency: unknown,
) {
  const locationKey = String(location || "")
    .trim()
    .toLowerCase();
  const requested = String(frequency || "")
    .trim()
    .toUpperCase();
  return (
    stationFrequencyByLocation[locationKey] ||
    (requested in officialStationStreams ? requested : "")
  );
}

export function withOfficialStationStream(station: Station): Station {
  const frequency = canonicalStationFrequency(
    station.location,
    station.frequency,
  );
  const stream = officialStationStreams[frequency];
  if (!stream) return station;
  return {
    ...station,
    frequency,
    stream,
    streams: [{ src: stream, type: "audio/mpeg" }],
  };
}

export const stations: Station[] = [
  {
    frequency: "90.9 FM",
    location: "Arua",
    show: "Sunset Flavor",
    tagline: "The pulse of West Nile",
    accent: "#e03a4e",
    stream: officialStationStreams["90.9 FM"],
    presenter: "Radio Pacis Arua",
    streams: [{ src: officialStationStreams["90.9 FM"], type: "audio/mpeg" }],
  },
  {
    frequency: "94.5 FM",
    location: "Nebbi",
    show: "Evening Drive",
    tagline: "Alur & English from Nebbi",
    accent: "#ef8e2f",
    stream: officialStationStreams["94.5 FM"],
  },
  {
    frequency: "101.4 FM",
    location: "Gulu",
    show: "Captivation Zone",
    tagline: "Across Acholi sub-region",
    accent: "#45a477",
    stream: officialStationStreams["101.4 FM"],
    presenter: "Radio Pacis Gulu",
    streams: [{ src: officialStationStreams["101.4 FM"], type: "audio/mpeg" }],
  },
  {
    frequency: "104.8 FM",
    location: "Moyo",
    show: "Pacis Drive",
    tagline: "Connecting the borderlands",
    accent: "#5087d8",
    stream: officialStationStreams["104.8 FM"],
    presenter: "Radio Pacis Moyo",
    streams: [{ src: officialStationStreams["104.8 FM"], type: "audio/mpeg" }],
  },
];

export type NavItem = {
  label: string;
  href: string;
  children?: { label: string; href: string; description: string }[];
};

export const navigation: NavItem[] = [
  { label: "Home", href: "/" },
  {
    label: "About Us",
    href: "/about",
    children: [
      {
        label: "Our Identity",
        href: "/about",
        description: "Mission, values and reach",
      },
      {
        label: "History",
        href: "/about/history",
        description: "On air since 2004",
      },
      {
        label: "Awards",
        href: "/about/awards",
        description: "Recognition and impact",
      },
    ],
  },
  {
    label: "Staff",
    href: "/staff",
    children: [
      {
        label: "Leadership",
        href: "/staff#leadership",
        description: "Meet our management",
      },
      {
        label: "On-air Team",
        href: "/staff#on-air",
        description: "The voices you know",
      },
      {
        label: "Join the Team",
        href: "/careers",
        description: "Build your career with us",
      },
      {
        label: "Admin Login",
        href: "/admin/login",
        description: "Open the secure staff portal",
      },
    ],
  },
  {
    label: "Programs",
    href: "/programmes",
    children: [
      {
        label: "Shows",
        href: "/programmes",
        description: "Discover every show",
      },
      {
        label: "Weekly Schedule",
        href: "/programmes/schedule",
        description: "Plan your listening",
      },
      {
        label: "Podcasts",
        href: "/programmes/podcasts",
        description: "Listen again, on demand",
      },
      {
        label: "News",
        href: "/news",
        description: "Stories from our region",
      },
    ],
  },
  {
    label: "Careers & Bids",
    href: "/careers",
    children: [
      {
        label: "Open Roles",
        href: "/careers#roles",
        description: "Work with Radio Pacis",
      },
      {
        label: "Bids & Tenders",
        href: "/careers#bids",
        description: "Procurement opportunities",
      },
      {
        label: "Internships",
        href: "/careers#internships",
        description: "Grow with our newsroom",
      },
    ],
  },
  {
    label: "Support Us",
    href: "/support",
    children: [
      {
        label: "Donate",
        href: "/support#donate",
        description: "Keep community radio strong",
      },
      {
        label: "Partner With Us",
        href: "/support#partner",
        description: "Create lasting impact",
      },
      {
        label: "Advertise",
        href: "/support#advertise",
        description: "Reach Northern Uganda",
      },
    ],
  },
  {
    label: "Contact Us",
    href: "/contact",
    children: [
      {
        label: "Get in Touch",
        href: "/contact",
        description: "Questions and feedback",
      },
      {
        label: "Studio Lines",
        href: "/contact#studio-lines",
        description: "Join the conversation",
      },
      {
        label: "Visit Us",
        href: "/contact#visit",
        description: "Find us in Arua",
      },
    ],
  },
];

export const programmes = [
  {
    title: "Sunset Flavor",
    category: "Music & Lifestyle",
    station: "90.9 FM",
    time: "Mon–Fri · 4:00 PM",
    image: "/media/programmes/sunset-flavor.jpg",
  },
  {
    title: "Evening Drive",
    category: "Talk & Entertainment",
    station: "94.5 FM",
    time: "Mon–Fri · 4:00 PM",
    image: "/media/programmes/evening-drive.jpg",
  },
  {
    title: "Captivation Zone",
    category: "Youth & Culture",
    station: "101.4 FM",
    time: "Mon–Fri · 4:00 PM",
    image: "/media/programmes/captivation-zone.jpg",
  },
  {
    title: "Pacis Drive",
    category: "Music & Community",
    station: "104.8 FM",
    time: "Mon–Fri · 4:00 PM",
    image: "/media/programmes/pacis-drive.jpg",
  },
  {
    title: "In Da Mood",
    category: "Late Night",
    station: "90.9 FM",
    time: "Weekdays · 9:00 PM",
    image: "/media/programmes/in-da-mood.jpg",
  },
  {
    title: "Night Cafe",
    category: "Music & Requests",
    station: "101.4 FM",
    time: "Mon–Fri · 9:00 PM",
    image: "/media/programmes/night-cafe.jpg",
  },
];

export const newsItems = [
  {
    category: "Environment",
    title: "Stakeholders in West Nile welcome launch of National Cleaning Days",
    excerpt:
      "Environment officers and NEMA in Arua City have welcomed the newly mandated National Cleaning Days (NACDs) initiative to promote community sanitation across West Nile.",
    date: "24 July 2026",
    slug: "stakeholders-in-west-nile-welcome-launch-of-national-cleaning-days",
  },
  {
    category: "Arua",
    title: "RDC faults Arua district over Shs1bn investment on untitled land",
    excerpt:
      "Arua Resident District Commissioner (RDC) Gorre Goffin has challenged district leaders over committing significant public funds on land lacking land titles.",
    date: "24 July 2026",
    slug: "rdc-faults-arua-over-shs1bn-investment-on-untitled-land",
  },
  {
    category: "Legal & Justice",
    title:
      "Uganda Law Society launches free legal support for Opit bus crash victims",
    excerpt:
      "The Uganda Law Society (ULS) announced free legal aid representation for victims and affected families of the Opit bus tragedy during a briefing at Gulu Legal Aid Clinic.",
    date: "24 July 2026",
    slug: "uganda-law-society-launches-free-legal-support-for-opit-bus-crash-victims",
  },
  {
    category: "National",
    title: "MPs receive Shs300 million car grant",
    excerpt:
      "Members of Parliament received Shs300 million each as a parliamentary vehicle grant as lawmakers raise questions regarding statutory deductions.",
    date: "24 July 2026",
    slug: "mps-receive-shs300-million-car-grant-less-by-shs-15-million",
  },
  {
    category: "Sports",
    title:
      "Kitgum Taekwondo Club crowned champions at 2026 Northern Uganda Championship",
    excerpt:
      "Athletes from Kitgum Taekwondo Club emerged overall champions at the 2026 ITF Northern Uganda Championship held in Gulu City.",
    date: "24 July 2026",
    slug: "sports-kitgum-taekwondo-club-crowned-champions-at-2026-itf-northern-uganda-championship",
  },
  {
    category: "Acholi",
    title:
      "Feature: Acholi hunger crisis deepens as local leaders call for support",
    excerpt:
      "Local district leadership across Pader and Gulu address pressing food security challenges affecting rural communities in Acholi sub-region.",
    date: "24 July 2026",
    slug: "feature-acholi-hunger-crisis-deepens",
  },
  {
    category: "Governance",
    title:
      "Engineers condemn 'theatre' in anti-corruption arrests, demand due process",
    excerpt:
      "The Uganda Institution of Professional Engineers (UIPE) calls for adherence to constitutional due process during anti-corruption investigations.",
    date: "24 July 2026",
    slug: "engineers-condemn-theatre-in-anti-corruption-arrests-demand-due-process",
  },
  {
    category: "Economy",
    title:
      "Musasizi tasks URBRA on regulation of Public Service Pension Scheme",
    excerpt:
      "Finance Minister Henry Musasizi tasks the Uganda Retirement Benefits Regulatory Authority on regulating the public service pension system.",
    date: "24 July 2026",
    slug: "musasizi-tasks-urbra-on-effective-regulation-of-public-service-pension-scheme",
  },
];
