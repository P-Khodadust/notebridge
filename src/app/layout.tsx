import type { Metadata } from "next";
import { Instrument_Sans, Source_Serif_4 } from "next/font/google";
import "./globals.css";

const instrumentSans = Instrument_Sans({
  subsets: ["latin"],
  variable: "--font-instrument-sans",
});
// Only used for the user's own words, so it isn't needed on the first paint of most pages.
const sourceSerif = Source_Serif_4({
  subsets: ["latin"],
  variable: "--font-source-serif",
  preload: false,
});

export const metadata: Metadata = {
  title: { default: "NoteBridge", template: "%s · NoteBridge" },
  description:
    "Let Claude, ChatGPT and other AI apps work with your notes and tasks, on your terms.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${instrumentSans.variable} ${sourceSerif.variable}`}>
      <body>{children}</body>
    </html>
  );
}
