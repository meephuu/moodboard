import {
  Bricolage_Grotesque,
  Caveat,
  Cormorant_Garamond,
  Fraunces,
  Geist,
  Geist_Mono,
  Instrument_Serif,
  Quicksand,
  Syne,
  Unbounded,
} from "next/font/google";

/** Display serif, one of the curated board fonts. */
export const instrumentSerif = Instrument_Serif({
  weight: "400",
  style: ["normal", "italic"],
  subsets: ["latin"],
  variable: "--font-instrument-serif",
});

/** UI grotesk. */
export const geist = Geist({ subsets: ["latin"], variable: "--font-geist" });

/** Landing page face, for the wordmark and UI text: a characterful grotesk with ink traps. */
export const bricolage = Bricolage_Grotesque({
  subsets: ["latin"],
  axes: ["opsz", "wdth"],
  variable: "--font-bricolage",
});

/** The moodboard wordmark: rounded and even, like the logo's pen stroke. */
export const quicksand = Quicksand({ weight: "700", subsets: ["latin"], variable: "--font-quicksand" });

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
  bricolage,
  quicksand,
  geistMono,
  cormorant,
  unbounded,
  caveat,
  syne,
  fraunces,
]
  .map((f) => f.variable)
  .join(" ");
