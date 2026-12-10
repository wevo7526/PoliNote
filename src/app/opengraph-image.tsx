import { ImageResponse } from "next/og";
import { OG_IMAGE_ALT } from "@/lib/site";

export const alt = OG_IMAGE_ALT;
export const size = { width: 1200, height: 627 };
export const contentType = "image/png";

const RINGS = [
  { width: 260, height: 260, rotate: 0, color: "#D4B483" },
  { width: 260, height: 96, rotate: -24, color: "rgba(243,238,228,0.5)" },
  { width: 110, height: 260, rotate: 18, color: "#D4B483" },
] as const;

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "64px 84px",
          background:
            "radial-gradient(760px 460px at 78% 46%, rgba(212,180,131,0.16), rgba(11,12,15,0) 60%), radial-gradient(600px 360px at 10% 100%, rgba(80,92,110,0.28), rgba(11,12,15,0) 55%), #0B0C0F",
          color: "#F3EEE4",
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", maxWidth: 680 }}>
          <div
            style={{
              fontSize: 18,
              letterSpacing: "0.26em",
              textTransform: "uppercase",
              color: "#D4B483",
            }}
          >
            Policy workbench
          </div>
          <div
            style={{
              marginTop: 20,
              fontSize: 112,
              lineHeight: 1,
              letterSpacing: "-0.04em",
            }}
          >
            PoliNote
          </div>
          <div
            style={{
              marginTop: 28,
              fontSize: 40,
              lineHeight: 1.2,
              letterSpacing: "-0.01em",
            }}
          >
            Pre-registered econometric estimates for policy questions.
          </div>
          <div
            style={{
              marginTop: 22,
              fontSize: 22,
              lineHeight: 1.45,
              color: "#9A9284",
            }}
          >
            Live official series · honest method labels · an argument map
          </div>
          <div
            style={{
              marginTop: 40,
              fontSize: 16,
              letterSpacing: "0.22em",
              textTransform: "uppercase",
              color: "#9A9284",
            }}
          >
            polinote.vercel.app
          </div>
        </div>

        <div
          style={{
            position: "relative",
            width: 300,
            height: 300,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          {RINGS.map((ring) => (
            <div
              key={`${ring.width}-${ring.height}-${ring.rotate}`}
              style={{
                position: "absolute",
                width: ring.width,
                height: ring.height,
                borderRadius: "50%",
                border: `2px solid ${ring.color}`,
                transform: `rotate(${ring.rotate}deg)`,
              }}
            />
          ))}
        </div>
      </div>
    ),
    { ...size },
  );
}
