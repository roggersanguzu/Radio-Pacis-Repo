"use client";

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en">
      <body>
        <main
          style={{
            minHeight: "100vh",
            display: "grid",
            placeItems: "center",
            padding: 24,
            background: "#101a2c",
            color: "white",
            textAlign: "center",
            fontFamily: "Arial, sans-serif",
          }}
        >
          <div>
            <p
              style={{
                color: "#f2a33a",
                textTransform: "uppercase",
                letterSpacing: ".15em",
              }}
            >
              Radio Pacis · Signal interrupted
            </p>
            <h1
              style={{
                fontFamily: "Georgia, serif",
                fontSize: "clamp(2.5rem, 7vw, 5rem)",
                margin: "12px 0",
              }}
            >
              We’ll find the frequency again.
            </h1>
            <p style={{ color: "#b7c0cf" }}>Peace of Christ for All</p>
            <button
              onClick={reset}
              style={{
                marginTop: 20,
                padding: "13px 22px",
                border: 0,
                borderRadius: 5,
                background: "#b5182b",
                color: "white",
                fontWeight: 800,
                cursor: "pointer",
              }}
            >
              Try again
            </button>
          </div>
        </main>
      </body>
    </html>
  );
}
