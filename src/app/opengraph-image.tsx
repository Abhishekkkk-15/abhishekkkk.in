import { ImageResponse } from "next/og";

export const runtime = "edge";
export const alt = "Abhishek Jangid — Applied AI & Systems Engineer";
export const size = { width: 1200, height: 630 };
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
          padding: "72px 84px",
          backgroundColor: "#0d0d0e",
          color: "#f0f0f2",
          fontFamily: "sans-serif",
        }}
      >
        <div
          style={{
            fontSize: 22,
            color: "#9e9ea6",
            letterSpacing: "0.08em",
          }}
        >
          abhishekkkk.in
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          <div
            style={{
              fontSize: 68,
              fontWeight: 600,
              letterSpacing: "-0.03em",
              lineHeight: 1.05,
            }}
          >
            abhishek jangid
          </div>
          <div
            style={{
              fontSize: 30,
              color: "#9e9ea6",
              lineHeight: 1.35,
              maxWidth: 880,
            }}
          >
            applied ai &amp; systems engineer — autonomous agents, developer tooling, and backend infrastructure.
          </div>
        </div>

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            fontSize: 20,
            color: "#71717a",
          }}
        >
          <span>jaipur, india</span>
          <span>writing · now · resume</span>
        </div>
      </div>
    ),
    size
  );
}
