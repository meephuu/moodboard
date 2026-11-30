import { ImageResponse } from "next/og";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

// Kept in sync with app/icon.svg and components/brand/Mark.tsx.
const MARK_PATH = "M15 47V31c0-10 15-10 15 0v16V31c0-10 15-10 15 0v9c0 6 3 8 7 6";

/** Home-screen icon for iPad and iPhone: the mark on a white square. */
export default function AppleIcon() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", background: "#FFFFFF" }}>
        <svg viewBox="0 0 64 64" width="180" height="180">
          <path
            d={MARK_PATH}
            fill="none"
            stroke="#15151A"
            strokeWidth="5.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="48.5" cy="17.5" r="5.5" fill="#E2445C" />
        </svg>
      </div>
    ),
    size,
  );
}
