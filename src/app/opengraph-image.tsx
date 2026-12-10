import { ImageResponse } from "next/og";
import { OG_IMAGE_ALT } from "@/lib/site";

export const alt = OG_IMAGE_ALT;
export const size = { width: 1200, height: 627 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background: "#F6F3EC",
          color: "#1A1814",
          padding: "64px 72px",
          fontFamily: "Georgia, 'Times New Roman', serif",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 14,
            fontSize: 20,
            letterSpacing: "0.18em",
            textTransform: "uppercase",
            color: "#7A4218",
            fontFamily: "system-ui, sans-serif",
          }}
        >
          <div
            style={{
              width: 36,
              height: 36,
              border: "1.5px solid #7A4218",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: 18,
              fontFamily: "Georgia, serif",
              color: "#1A1814",
            }}
          >
            P
          </div>
          PoliNote
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 18, maxWidth: 920 }}>
          <div
            style={{
              fontSize: 64,
              lineHeight: 1.08,
              letterSpacing: "-0.03em",
              fontWeight: 500,
            }}
          >
            Pre-registered econometric estimates for policy questions.
          </div>
          <div
            style={{
              fontSize: 28,
              lineHeight: 1.35,
              color: "#5A554C",
              fontFamily: "system-ui, sans-serif",
              maxWidth: 780,
            }}
          >
            Live official series, honest method labels, and an argument map.
          </div>
        </div>

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "flex-end",
            fontFamily: "system-ui, sans-serif",
            fontSize: 18,
            color: "#5A554C",
            borderTop: "1px solid #DDD8CE",
            paddingTop: 22,
          }}
        >
          <span>polinote.vercel.app</span>
          <span>Policy workbench</span>
        </div>
      </div>
    ),
    { ...size },
  );
}
