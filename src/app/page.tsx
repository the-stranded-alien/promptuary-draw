"use client";

import dynamic from "next/dynamic";

// The canvas engine needs browser APIs, so the studio renders client-side only.
const Studio = dynamic(() => import("@/components/studio/Studio"), {
  ssr: false,
  loading: () => (
    <main style={{ height: "100dvh", display: "grid", placeItems: "center", color: "var(--fb-text-3)" }}>
      <h1 className="visually-hidden">Draw</h1>
      Loading Draw…
    </main>
  ),
});

export default function Page() {
  return <Studio />;
}
