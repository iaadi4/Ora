import type { Metadata } from "next";
import { Bricolage_Grotesque, Newsreader } from "next/font/google";
import { Toaster } from "sonner";
import "./globals.css";

const bricolage = Bricolage_Grotesque({
  variable: "--font-bricolage",
  subsets: ["latin"],
});

const newsreader = Newsreader({
  variable: "--font-newsreader",
  subsets: ["latin"],
  style: ["normal", "italic"],
});

export const metadata: Metadata = {
  title: {
    default: "Ora, a voice journal",
    template: "%s | Ora",
  },
  description:
    "Record a thought, get it written down for you, and see how you were feeling when you said it.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${bricolage.variable} ${newsreader.variable}`}>
      <body className="antialiased" suppressHydrationWarning>
        {children}
        <Toaster
          position="top-right"
          toastOptions={{
            style: {
              background: "var(--sheet)",
              color: "var(--ink)",
              border: "1px solid var(--line)",
              borderRadius: "10px",
              fontFamily: "var(--font-bricolage), system-ui, sans-serif",
              boxShadow: "0 16px 36px -12px rgb(23 29 63 / 0.35)",
            },
          }}
        />
      </body>
    </html>
  );
}
