import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "@/components/icons";
import { PageHero } from "@/components/page-hero";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  title: "About Radio Pacis",
  description:
    "Discover the mission, Catholic identity, values and community impact of Radio Pacis across West Nile and Northern Uganda.",
  path: "/about",
  keywords: [
    "About Radio Pacis",
    "Catholic Diocese of Arua",
    "community radio Uganda",
  ],
});

export default function AboutPage() {
  return (
    <>
      <PageHero
        eyebrow="About us"
        title="Broadcasting peace. Building community."
        description="A community radio network founded by the Catholic Diocese of Arua and shaped by the voices of Northern Uganda."
      />
      <section className="content-section">
        <div className="container prose-grid">
          <div>
            <span className="eyebrow">Who we are</span>
            <h2>A station with a purpose.</h2>
          </div>
          <div className="prose">
            <p>
              <strong>
                Radio Pacis is a community-based radio network located in Arua,
                Uganda.
              </strong>{" "}
              We were founded to bring the “Peace of Christ for all” through
              broadcasting that supports the integral development of every
              listener.
            </p>
            <p>
              Our programming is designed to entertain, educate and inform in
              ways that are creative, trustworthy and rooted in local life.
              Broadcasting in English, Lögbara, Ma’di, Kakwa, Alur and Acholi,
              we make space for the region’s full diversity.
            </p>
            <Link className="text-link" href="/about/history">
              Explore our history
              <ArrowRight />
            </Link>
          </div>
        </div>
      </section>
      <section className="content-section alt">
        <div className="container">
          <div className="content-heading">
            <span className="eyebrow">What guides us</span>
            <h2>Faith in action, on every frequency.</h2>
          </div>
          <div className="card-grid">
            <article className="info-card">
              <span className="card-number">01</span>
              <h3>Peace</h3>
              <p>
                We create honest conversations that bring people together across
                cultures, borders and beliefs.
              </p>
            </article>
            <article className="info-card">
              <span className="card-number">02</span>
              <h3>Community</h3>
              <p>
                Local voices and local knowledge shape our newsroom, programmes
                and priorities.
              </p>
            </article>
            <article className="info-card">
              <span className="card-number">03</span>
              <h3>Service</h3>
              <p>
                We use the power of radio to support education, dignity,
                accountability and the common good.
              </p>
            </article>
          </div>
        </div>
      </section>
      <section className="content-section">
        <div className="container reach-banner">
          <div>
            <span className="eyebrow light">Our reach</span>
            <h2>
              Four frequencies.
              <br />
              One shared home.
            </h2>
            <p>
              From Arua to Gulu and Moyo, our signal connects communities across
              Northern Uganda, eastern DR Congo and South Sudan.
            </p>
          </div>
          <div className="reach-stats">
            <div>
              <strong>90.9</strong>
              <span>Arua FM</span>
            </div>
            <div>
              <strong>94.5</strong>
              <span>Arua FM</span>
            </div>
            <div>
              <strong>101.4</strong>
              <span>Gulu FM</span>
            </div>
            <div>
              <strong>104.8</strong>
              <span>Moyo FM</span>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
