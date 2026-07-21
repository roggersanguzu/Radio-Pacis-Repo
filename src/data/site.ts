export const officialLogo = "/brand/radio-pacis-3d.webp";

export const originalLogo = "/brand/radio-pacis-original.jpg";

export const stationCover =
  "/media/home/station-cover.jpg";

export type Station = {
  frequency: string;
  location: string;
  show: string;
  tagline: string;
  accent: string;
  stream: string;
};

export const stations: Station[] = [
  {
    frequency: "90.9 FM",
    location: "Arua",
    show: "Sunset Flavor",
    tagline: "The pulse of West Nile",
    accent: "#e03a4e",
    stream: "https://radiopacisuganda.radioca.st/stream",
  },
  {
    frequency: "94.5 FM",
    location: "Nebbi",
    show: "Evening Drive",
    tagline: "Alur & English from Nebbi",
    accent: "#ef8e2f",
    stream: "https://radiopacisuganda2-radiopacisugand2.radioca.st/stream",
  },
  {
    frequency: "101.4 FM",
    location: "Gulu",
    show: "Captivation Zone",
    tagline: "Across Acholi sub-region",
    accent: "#45a477",
    stream: "https://radiopacisuganda3-radiopacisugand2.radioca.st/stream",
  },
  {
    frequency: "104.8 FM",
    location: "Moyo",
    show: "Pacis Drive",
    tagline: "Connecting the borderlands",
    accent: "#5087d8",
    stream: "https://radiopacisuganda4-radiopacisugand2.radioca.st/stream",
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
    label: "Programmes",
    href: "/programmes",
    children: [
      {
        label: "All Programmes",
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
        label: "Newsroom",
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
    category: "Community",
    title: "Radio that listens: building peace through every conversation",
    excerpt:
      "Across West Nile, our reporters bring local voices into the conversations that shape everyday life.",
    date: "20 July 2026",
  },
  {
    category: "Faith",
    title: "Celebrating visionary leadership across Arua Diocese",
    excerpt:
      "Communities gathered in faith, gratitude and a shared commitment to service.",
    date: "20 July 2026",
  },
  {
    category: "Education",
    title: "Young broadcasters find their voice at Radio Pacis",
    excerpt:
      "The candidate-mentor programme continues to prepare a new generation of community journalists.",
    date: "18 July 2026",
  },
  {
    category: "Health",
    title: "Community voices champion healthier families across West Nile",
    excerpt:
      "Local health workers and families share practical knowledge through conversations that reach listeners where they live.",
    date: "17 July 2026",
  },
  {
    category: "Culture",
    title: "Keeping local language, music and identity alive on air",
    excerpt:
      "Artists and storytellers celebrate the traditions that connect generations throughout northern Uganda.",
    date: "16 July 2026",
  },
  {
    category: "Development",
    title: "Listeners lead new conversations about opportunity and service",
    excerpt:
      "Radio Pacis brings citizens and community leaders together to discuss practical paths toward shared progress.",
    date: "15 July 2026",
  },
];
