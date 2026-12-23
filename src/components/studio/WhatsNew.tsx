"use client";

// One quiet card, the first time Draw is opened after an update.

import { useState } from "react";
import { X, Zap } from "@/icons";
import { isUpdate } from "@/lib/offline";
import { RELEASES } from "@/lib/releases";
import { Button, IconButton } from "./ui";
import styles from "./WhatsNew.module.css";

export function WhatsNew({ covered, onSeeAll }: { covered: boolean; onSeeAll: () => void }) {
  const [shown, setShown] = useState(isUpdate);
  if (!shown || covered) return null;
  return (
    <aside className={styles.card} aria-labelledby="whats-new">
      <header><Zap size={18} /><h2 id="whats-new">What’s new in {RELEASES[0].version}</h2><IconButton label="Close" onClick={() => setShown(false)}><X size={15} /></IconButton></header>
      <ul>{RELEASES[0].notes.map((note) => <li key={note}>{note}</li>)}</ul>
      <Button size="sm" onClick={() => { setShown(false); onSeeAll(); }}>See all versions</Button>
    </aside>
  );
}
