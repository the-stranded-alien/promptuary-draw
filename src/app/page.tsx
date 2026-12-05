"use client";

import dynamic from "next/dynamic";


// The canvas engine needs browser APIs, so the studio renders client-side only.
const Studio = dynamic(() => import("@/components/studio/Studio"), {
  ssr: false,
  loading: () => (
    <div style={{ height: "100vh", display: "grid", placeItems: "center", color: "var(--fb-text-3)" }}>
      Loading Promptuary Draw…
    </div>
  ),
});

export default function Page() {
  return <Studio />;
}
