"use client";

import Image from "next/image";
import Link from "next/link";
export default function ErrorPage({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="error-screen">
      <div>
        <Image
          src="/brand/radio-pacis-favicon.png"
          width={88}
          height={88}
          alt="Radio Pacis"
        />
        <span className="eyebrow light">Signal interrupted</span>
        <h1>Let’s reconnect you.</h1>
        <p>
          We could not load this part of Radio Pacis. Your connection or the
          service may have paused briefly.
        </p>
        <div>
          <button className="button button-light" onClick={reset}>
            Try again
          </button>
          <Link className="button button-outline-light" href="/">
            Return home
          </Link>
        </div>
        <small>Peace of Christ for All</small>
      </div>
    </main>
  );
}
