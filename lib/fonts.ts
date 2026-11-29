import {
  Caveat,
  Cormorant_Garamond,
  Fraunces,
  Geist,
  Geist_Mono,
  Instrument_Serif,
  Syne,
  Unbounded,
} from "next/font/google";

/** Display serif — the "Mood Board" title. */
export const instrumentSerif = Instrument_Serif({
  weight: "400",
  style: ["normal", "italic"],
  subsets: ["latin"],
  variable: "--font-instrument-serif",
});

/** UI grotesk. */
export const geist = Geist({ subsets: ["latin"], variable: "--font-geist" });

export const geistMono = Geist_Mono({ subsets: ["latin"], variable: "--font-geist-mono" });

export const cormorant = Cormorant_Garamond({
  weight: ["300", "400", "500", "600", "700"],
  style: ["normal", "italic"],
  subsets: ["latin"],
  variable: "--font-cormorant",
});

export const unbounded = Unbounded({ subsets: ["latin"], variable: "--font-unbounded" });

export const caveat = Caveat({ subsets: ["latin"], variable: "--font-caveat" });

export const syne = Syne({ subsets: ["latin"], variable: "--font-syne" });

export const fraunces = Fraunces({
  style: ["normal", "italic"],
  subsets: ["latin"],
  variable: "--font-fraunces",
});

export const fontVariables = [
  instrumentSerif,
  geist,
  geistMono,
  cormorant,
  unbounded,
  caveat,
  syne,
  fraunces,
]
  .map((f) => f.variable)
  .join(" ");
