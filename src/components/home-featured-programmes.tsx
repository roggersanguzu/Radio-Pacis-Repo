import Image from "next/image";
import Link from "next/link";
import { ArrowRight, HeadphonesIcon } from "@/components/icons";
import type { Locale } from "@/i18n/config";
import type { ScheduleItem } from "@/lib/schedule";
import { featuredProgrammes, type FeaturedProgrammeSource } from "@/lib/featured-programmes";
import styles from "./home-featured-programmes.module.css";

export function HomeFeaturedProgrammes({ programmes, schedule, locale }: { programmes: FeaturedProgrammeSource[]; schedule: ScheduleItem[]; locale: Locale }) {
  const shows = featuredProgrammes(programmes, schedule, locale);
  if (!shows.length) return null;
  return <section className={`section ${styles.section}`} aria-labelledby="featured-programmes-title">
    <div className="container">
      <header className={styles.heading}>
        <div><span className={styles.eyebrow}>Made for your everyday</span><h2 id="featured-programmes-title">Find your next<br /><em>favourite show.</em></h2><p>Familiar voices. Fresh perspectives. Discover what brings us together.</p></div>
        <Link className={styles.browse} href={`/${locale}/programmes`}>Explore programmes <ArrowRight /></Link>
      </header>
      <div className={styles.grid}>
        {shows.map(show => <article className={styles.card} key={show.href + show.title}>
          <Link className={styles.cover} href={show.href} aria-label={`Explore ${show.title}`}>
            {show.image ? <Image src={show.image} alt="" fill sizes="(max-width: 600px) 100vw, (max-width: 1050px) 50vw, 25vw" /> : <Image className={styles.brand} src="/brand/radio-pacis-favicon.png" alt="" width={88} height={88} />}
            <span className={styles.station}><HeadphonesIcon />{show.station}</span>
          </Link>
          <div className={styles.copy}>
            <span className={styles.category}>{show.category}</span>
            <h3><Link href={show.href}>{show.title}</Link></h3>
            {show.time && <p className={styles.time}>{show.time}<small>East Africa Time</small></p>}
            <Link className={styles.schedule} href={`/${locale}/programmes/schedule`}>View schedule <ArrowRight /></Link>
          </div>
        </article>)}
      </div>
      <div className={styles.note}><span>There is more to discover, every day of the week.</span><Link href={`/${locale}#listen-live`}>Tune in live <ArrowRight /></Link></div>
    </div>
  </section>;
}
