import { ImageResponse } from "next/og";

export const alt = "Animelog — your anime diary";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/* The link preview card for the home page and any page without its own image. */
export default function OG() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: 80, background: "#0b0b10", color: "#fff" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 18, fontSize: 34, letterSpacing: 6, color: "#9a82ff" }}>ANIMELOG</div>
        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          <div style={{ fontSize: 92, fontWeight: 800, lineHeight: 1.02, letterSpacing: -2 }}>Your anime diary.</div>
          <div style={{ fontSize: 38, color: "#c9c5d3" }}>Log what you watch. Rate it, review it, share it.</div>
        </div>
        <div style={{ display: "flex", gap: 14 }}>
          {["Half-star ratings", "Taste match", "Episode heat", "Story cards"].map((t) => (
            <div key={t} style={{ display: "flex", border: "2px solid #2a2733", borderRadius: 999, padding: "10px 22px", fontSize: 26, color: "#e9e6f0" }}>{t}</div>
          ))}
        </div>
      </div>
    ),
    size,
  );
}
