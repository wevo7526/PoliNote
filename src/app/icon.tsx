import { ImageResponse } from "next/og";

export const size = { width: 32, height: 32 };
export const contentType = "image/png";

export default function Icon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#F6F3EC",
          color: "#1A1814",
          fontSize: 20,
          fontFamily: "Georgia, 'Times New Roman', serif",
          border: "2px solid #7A4218",
        }}
      >
        P
      </div>
    ),
    { ...size },
  );
}
