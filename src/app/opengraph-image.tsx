import { ImageResponse } from "next/og";

export const alt = "Radio Pacis, Peace of Christ for All";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        position: "relative",
        overflow: "hidden",
        background:
          "linear-gradient(135deg, #0d1728 0%, #172944 58%, #8f1729 100%)",
        color: "white",
        padding: "78px 88px",
        fontFamily: "Arial, sans-serif",
      }}
    >
      <div
        style={{
          position: "absolute",
          width: 520,
          height: 520,
          right: -130,
          top: -170,
          border: "2px solid rgba(255,255,255,.13)",
          borderRadius: "50%",
        }}
      />
      <div
        style={{
          position: "absolute",
          width: 330,
          height: 330,
          right: 10,
          top: -80,
          border: "2px solid rgba(255,255,255,.13)",
          borderRadius: "50%",
        }}
      />
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          width: "100%",
          position: "relative",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
          <div
            style={{
              width: 58,
              height: 58,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              borderRadius: "50%",
              background: "#b5182b",
              fontSize: 23,
              fontWeight: 800,
            }}
          >
            RP
          </div>
          <div style={{ fontSize: 28, fontWeight: 800 }}>
            Radio Pacis Uganda
          </div>
        </div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div
            style={{
              color: "#f0ad54",
              fontSize: 22,
              fontWeight: 700,
              letterSpacing: 4,
              textTransform: "uppercase",
            }}
          >
            Live from Northern Uganda
          </div>
          <div
            style={{
              maxWidth: 900,
              marginTop: 18,
              fontFamily: "Georgia, serif",
              fontSize: 72,
              lineHeight: 1.05,
              fontWeight: 700,
            }}
          >
            A voice for peace. A home for everyone.
          </div>
        </div>
        <div
          style={{ display: "flex", gap: 22, fontSize: 22, color: "#c8d0dc" }}
        >
          <span>90.9 Arua</span>
          <span>94.5 Nebbi</span>
          <span>101.4 Gulu</span>
          <span>104.8 Moyo</span>
        </div>
      </div>
    </div>,
    size,
  );
}
