import type { Metadata } from "next";
import { Space_Grotesk, IBM_Plex_Mono } from "next/font/google";
import "./globals.css";

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin", "latin-ext"],
  variable: "--font-space-grotesk",
  display: "swap",
});

const plexMono = IBM_Plex_Mono({
  subsets: ["latin", "latin-ext"],
  weight: ["400", "500", "600"],
  variable: "--font-plex-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Zapt — Türkçe toplantı konsolu",
  description:
    "Türkçe toplantıları kaydeder, doğru transkribe eder, not ve görev çıkarır; üzerinde soru sorabilirsin.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="tr">
      <body className={`${spaceGrotesk.variable} ${plexMono.variable} brushed`}>
        {/*
          THESIS: Bir toplantı banda alınmış bir oturumdur; konsol onu yönetir, kütük sayfası okunur kılar.
          OWN-WORLD: koyu fırçalanmış konsol paneli + krem enstrüman/kütük kağıdı + kehribar bant ışığı; kırmızı yalnızca REC.
          STORY: kullanıcı "banda alır", VU-metre canlı izler, biter bitmez kütük sayfası + görev kartları çıkar.
          FIRST VIEWPORT: koyu konsol paneli (REC, kanal VU-metreleri) üstte, krem kütük kartları altta.
          FORM: Stüdyo kayıt konsolu — seed 0c438925, assigned index 5.
          FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, and DESIGN.md.
        */}
        {children}
      </body>
    </html>
  );
}
