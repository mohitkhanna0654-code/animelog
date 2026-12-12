import { ImageResponse } from "next/og";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: "#0b0b10", color: "#fff", fontSize: 120, fontWeight: 800, position: "relative" }}>
        <div style={{ position: "absolute", left: 26, top: 26, width: 30, height: 30, borderLeft: "7px solid #7b5cff", borderTop: "7px solid #7b5cff", borderTopLeftRadius: 10 }} />
        <div style={{ position: "absolute", right: 26, bottom: 26, width: 30, height: 30, borderRight: "7px solid #7b5cff", borderBottom: "7px solid #7b5cff", borderBottomRightRadius: 10 }} />
        A
      </div>
    ),
    size,
  );
}
