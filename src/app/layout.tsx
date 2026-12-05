import type { Metadata, Viewport } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import "./globals.css";

// next/font self-hosts the files at build time: no request to Google at runtime.
const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
const mono = JetBrains_Mono({ subsets: ["latin"], variable: "--font-mono", display: "swap" });

export const metadata: Metadata = {
  title: "Promptuary Draw",
  description: "Sketch cloud and system architecture diagrams in your browser. Private, free, and works offline.",
  applicationName: "Promptuary Draw",
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f4f3fa" },
    { media: "(prefers-color-scheme: dark)", color: "#16142a" },
  ],
};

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
    <html lang="en" data-facet="magenta" className={`${inter.variable} ${mono.variable}`}>
      <head>
        <meta httpEquiv="Content-Security-Policy" content={CSP} />
        {/* The engine loads its canvas fonts from /fonts/. Unset, it falls back to a public CDN,
            which would break "no network calls". Set before any bundle runs. The larger
            resource-timing buffer lets the offline cache see every file the first visit loaded. */}
        <script dangerouslySetInnerHTML={{ __html: 'window.EXCALIDRAW_ASSET_PATH="/";try{performance.setResourceTimingBufferSize(2000)}catch(e){}' }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
