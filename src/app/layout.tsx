import type { Metadata, Viewport } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import "./globals.css";

// next/font self-hosts the files at build time: no request to Google at runtime.
const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
const mono = JetBrains_Mono({ subsets: ["latin"], variable: "--font-mono", display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL("https://draw.promptuary.in"),
  title: "Draw",
  description: "Sketch cloud and system architecture diagrams in your browser. Private, free, and works offline.",
  applicationName: "Draw",
  appleWebApp: { title: "Draw" },
  icons: { icon: { url: "/favicon.svg", type: "image/svg+xml" }, apple: "/apple-touch-icon.png" },
  alternates: { canonical: "/" },
  openGraph: {
    siteName: "Promptuary Draw", type: "website", url: "/", title: "Promptuary Draw: architecture diagrams in your browser",
    description: "6,000 cloud and tech icons, 128 templates, animation and presenting. Private, free, and works offline.",
    images: [{ url: "/share.png", width: 1200, height: 630, alt: "Promptuary Draw: logo and address" }],
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#16142a" },
  ],
};

/**
 * Sets the saved theme before the first paint, so a dark screen never flashes white. Mirrors
 * lib/preferences.ts (themes, and light for people from before the System theme) and useSettings.ts.
 */
const THEME_SCRIPT = `try{var r=document.documentElement,s=JSON.parse(localStorage.getItem("forgeboard-settings")||"null")||{theme:localStorage.getItem("forgeboard-active-board")?"light":"system"},t=s.theme;
if(["light","paper","arctic","dark","midnight","carbon"].indexOf(t)<0)t=matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light";
var d=t==="dark"||t==="midnight"||t==="carbon";r.dataset.theme=t;r.dataset.base=d?"dark":"light";r.classList.toggle("dark",d);
if(s.contrast==="more"||(s.contrast!=="normal"&&matchMedia("(prefers-contrast: more)").matches))r.classList.add("high-contrast")}catch(e){}`;

/**
 * Content Security Policy (plan 6, Q6). Everything is same-origin: no network calls
 * beyond bundled assets. Inline scripts are Next's static-export bootstrap; data: and
 * blob: URLs carry icons, exports and recorded video.
 */
const CSP = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self' data:",
  "connect-src 'self' data: blob:",
  "worker-src 'self' blob:",
  "media-src 'self' data: blob:",
  "frame-src 'none'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'none'",
].join("; ");

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-facet="magenta" className={`${inter.variable} ${mono.variable}`} suppressHydrationWarning>
      <head>
        <meta httpEquiv="Content-Security-Policy" content={CSP} />
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
        {/* The engine loads its canvas fonts from /fonts/. Unset, it falls back to a public CDN,
            which would break "no network calls". Set before any bundle runs. The larger
            resource-timing buffer lets the offline cache see every file the first visit loaded. */}
        <script dangerouslySetInnerHTML={{ __html: 'window.EXCALIDRAW_ASSET_PATH="/";try{performance.setResourceTimingBufferSize(2000)}catch(e){}' }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
