"use client";

// The "My icons" view of the Icons tab: drop or pick SVG and image files to keep them on this device.

import { useRef, useState } from "react";
import { Upload, X } from "@/icons";
import { addMyIcons, removeMyIcon, restoreMyIcons, ACCEPTED_TYPES, MAX_ICON_BYTES } from "@/lib/myIcons";
import type { PackIcon } from "@/lib/iconPacks";
import { Button } from "../ui";
import { useNotify } from "../Toasts";
import { Empty, IconGrid, Section } from "./parts";
import styles from "../LibraryPanel.module.css";

export function MyIcons({ icons, tile }: { icons: PackIcon[] | undefined; tile: (icon: PackIcon) => React.ReactNode }) {
  const input = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);
  const notify = useNotify();
  const [status, setStatus] = useState("");

  const add = async (files: File[]) => {
    if (!files.length) return;
    try {
      const { added, skipped } = await addMyIcons(files);
      setStatus([
        added.length ? `Added ${added.length} icon${added.length === 1 ? "" : "s"}.` : "",
        skipped.length ? `Skipped ${skipped.length}: only SVG, PNG, JPEG, WebP, or GIF files up to ${MAX_ICON_BYTES / 1024} KB.` : "",
      ].filter(Boolean).join(" "));
    } catch {
      setStatus("Couldn't save the icons. Storage may be full or blocked.");
    }
  };

  const remove = async (id: string) => {
    const icon = await removeMyIcon(id);
    if (icon) notify(`Removed “${icon.name}”`, { action: { label: "Undo", run: () => void restoreMyIcons([icon]) } });
  };

  return (
    <>
      <div
        className={styles.dropzone}
        data-over={over || undefined}
        onDragOver={(event) => { if (event.dataTransfer.types.includes("Files")) { event.preventDefault(); setOver(true); } }}
        onDragLeave={() => setOver(false)}
        onDrop={(event) => { event.preventDefault(); setOver(false); void add([...event.dataTransfer.files]); }}
      >
        <Upload size={18} aria-hidden />
        <p>Drop SVG or PNG files here to keep them in your library. They stay on this device.</p>
        <Button size="sm" onClick={() => input.current?.click()}>Add icons…</Button>
        <input ref={input} type="file" multiple hidden accept={ACCEPTED_TYPES.join(",")} aria-label="Add your own icons"
          onChange={(event) => { void add([...(event.target.files ?? [])]); event.target.value = ""; }} />
      </div>
      <p className={styles.hint} role="status">{status}</p>
      {!icons ? <Empty>Loading your icons…</Empty> : icons.length === 0 ? (
        <Empty>No icons yet. Company logos, product screenshots, or any artwork you’re allowed to use work well.</Empty>
      ) : (
        <Section title="My icons" count={icons.length}>
          <IconGrid icons={icons} render={(icon) => (
            <div key={icon.id} className={styles.mine}>
              {tile(icon)}
              <button type="button" className={styles.mineRemove} aria-label={`Remove ${icon.name}`} data-tooltip="Remove from my icons" onClick={() => void remove(icon.id)}>
                <X size={11} />
              </button>
            </div>
          )} />
        </Section>
      )}
    </>
  );
}
