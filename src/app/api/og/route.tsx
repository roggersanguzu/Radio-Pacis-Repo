/* eslint-disable @next/next/no-img-element, jsx-a11y/alt-text */
import { ImageResponse } from "next/og";

export const runtime = "nodejs";
export async function GET(request: Request) {
  const url = new URL(request.url);
  const title = (url.searchParams.get("title") || "Radio Pacis").slice(0, 120);
  const category = (
    url.searchParams.get("category") || "Northern Uganda · Live Radio · News"
  ).slice(0, 80);
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        padding: "74px",
        position: "relative",
        overflow: "hidden",
        background:
          "linear-gradient(135deg,#07111f 0%,#17243a 58%,#7f1526 100%)",
        color: "white",
        fontFamily: "Arial",
      }}
    >
      <div
        style={{
          position: "absolute",
          width: 540,
          height: 540,
          right: -180,
          top: -210,
          border: "2px solid rgba(245,158,11,.3)",
          borderRadius: "50%",
        }}
      />
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          width: "100%",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
          <img
            src={`${url.origin}/brand/radio-pacis-app-icon-192.png`}
            width="86"
            height="86"
            style={{
              borderRadius: "50%",
              border: "3px solid rgba(255,255,255,.3)",
            }}
          />
          <div style={{ display: "flex", flexDirection: "column" }}>
            <b style={{ fontSize: 34 }}>Radio Pacis</b>
            <span style={{ fontSize: 18, color: "#f5b75c" }}>
              Peace of Christ for All
            </span>
          </div>
        </div>
        <div
          style={{ display: "flex", flexDirection: "column", maxWidth: 980 }}
        >
          <span
            style={{
              fontSize: 20,
              color: "#f5b75c",
              textTransform: "uppercase",
              letterSpacing: 3,
            }}
          >
            {category}
          </span>
          <h1 style={{ fontSize: 66, lineHeight: 1.05, margin: "18px 0 0" }}>
            {title}
          </h1>
        </div>
        <div style={{ display: "flex", fontSize: 18, color: "#b8c3d1" }}>
          Arua 90.9 · Nebbi 94.5 · Gulu 101.4 · Moyo 104.8
        </div>
      </div>
    </div>,
    { width: 1200, height: 630 },
  );
}
