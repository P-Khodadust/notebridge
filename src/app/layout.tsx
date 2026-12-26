import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "NoteBridge", template: "%s · NoteBridge" },
  description:
    "Let Claude, ChatGPT and other AI apps work with your notes and tasks, on your terms.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
