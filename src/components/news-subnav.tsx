import Link from "next/link";

export const newsroomCategories = [
  { name: "Political", icon: "◆" },
  { name: "International", icon: "◎" },
  { name: "Religious", icon: "✦" },
  { name: "Sports", icon: "●" },
  { name: "Environment", icon: "♧" },
  { name: "Health", icon: "+" },
  { name: "Court", icon: "⚖" },
  { name: "Features", icon: "★" },
  { name: "Others", icon: "•••" },
] as const;

export function canonicalNewsroomCategory(category: string) {
  const value = category.trim().toLowerCase();
  if (["political", "politics", "governance", "national"].includes(value))
    return "Political";
  if (["international", "world"].includes(value)) return "International";
  if (["religious", "religion", "faith", "church"].includes(value))
    return "Religious";
  if (["sports", "sport"].includes(value)) return "Sports";
  if (["environment", "climate"].includes(value)) return "Environment";
  if (["health", "medical"].includes(value)) return "Health";
  if (["court", "courts", "judiciary", "justice", "legal"].includes(value))
    return "Court";
  if (
    ["feature", "features", "special report", "special reports"].includes(value)
  )
    return "Features";
  return category ? "Others" : "";
}

export function NewsSubnav({
  locale,
  activeCategory = "",
}: {
  locale: string;
  activeCategory?: string;
}) {
  return (
    <nav className="newsroom-subnav" aria-label="Newsroom categories">
      <div className="container">
        <Link
          className={!activeCategory ? "active" : ""}
          href={`/${locale}/news`}
          aria-current={!activeCategory ? "page" : undefined}
        >
          <i aria-hidden="true">▤</i>
          <span>All News</span>
        </Link>
        {newsroomCategories.map((category) => {
          const active =
            activeCategory.toLowerCase() === category.name.toLowerCase();
          return (
            <Link
              className={active ? "active" : ""}
              href={`/${locale}/news?category=${encodeURIComponent(category.name)}`}
              aria-current={active ? "page" : undefined}
              key={category.name}
            >
              <i aria-hidden="true">{category.icon}</i>
              <span>{category.name}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
