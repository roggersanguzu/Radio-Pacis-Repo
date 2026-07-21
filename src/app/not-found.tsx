import Image from "next/image";
import Link from "next/link";
export default function NotFound() {
  return (
    <section className="not-found">
      <div>
        <Image
          src="/brand/radio-pacis-favicon.png"
          width={92}
          height={92}
          alt="Radio Pacis"
        />
        <span className="eyebrow light">404 · Off frequency</span>
        <h1>This page has left the airwaves.</h1>
        <p>
          The story or programme may have moved. Search the newsroom or return
          to the Radio Pacis home frequency.
        </p>
        <div>
          <Link className="button button-light" href="/">
            Return home
          </Link>
          <Link className="button button-outline-light" href="/news">
            Search news
          </Link>
        </div>
        <small>Peace of Christ for All</small>
      </div>
    </section>
  );
}
