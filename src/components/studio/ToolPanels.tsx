"use client";

// Secondary tools that float over the canvas without blocking it: the
// architecture review and on-device AI drafting.

import { useEffect, useMemo, useState } from "react";
import { ArrowUpRight, CheckCircle2, RefreshCw, Sparkles, X } from "@/icons";
import { parseMermaidToExcalidraw } from "@excalidraw/mermaid-to-excalidraw";
import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";
import { addSkeletonToScene } from "@/lib/diagramFormats";
import { generateMermaidLocally, localAIAvailability } from "@/lib/localAI";
import { SCOPE_LABELS, focusFinding, reviewArchitecture } from "@/lib/review";
import { lintDiagram } from "@/lib/diagramLint";
import type { LintFinding } from "@/lib/diagramLint";
import { fixFinding } from "@/lib/lintFixes";
import type { ReviewFinding, ReviewScope } from "@/lib/review";
import { Button, IconButton } from "./ui";
import styles from "./ToolPanels.module.css";

export type BoardPanel = "review" | "ai" | "frames" | "find" | "build" | "help";

export function FloatingPanel({ title, icon, onClose, children }: { title: string; icon: React.ReactNode; onClose: () => void; children: React.ReactNode }) {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape" && (event.target as HTMLElement | null)?.closest(`.${styles.panel}`)) onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  return (
    <section className={styles.panel} aria-label={title}>
      <header className={styles.header}>
        <span className={styles.title}>{icon}{title}</span>
        <IconButton label={`Close ${title.toLowerCase()}`} onClick={onClose}><X size={15} /></IconButton>
      </header>
      <div className={styles.body}>{children}</div>
    </section>
  );
}

export function ReviewPanel({ api, sceneVersion, onClose }: { api: ExcalidrawImperativeAPI; sceneVersion: number; onClose: () => void }) {
  const [dismissed, setDismissed] = useState<string[]>([]);
  // `sceneVersion` changes whenever the diagram does, so the checks re-run.
  const findings = useMemo<ReviewFinding[]>(() => (sceneVersion >= 0 ? reviewArchitecture(api.getSceneElements()) : []), [api, sceneVersion]);
  const visible = findings.filter((finding) => !dismissed.includes(finding.id));
  const lint = useMemo<LintFinding[]>(() => {
    if (sceneVersion < 0) return [];
    const appState = api.getAppState();
    return lintDiagram(api.getSceneElements(), { gridSize: appState.gridModeEnabled ? appState.gridSize : null });
  }, [api, sceneVersion]);

  return (
    <FloatingPanel title="Architecture review" icon={<CheckCircle2 size={15} />} onClose={onClose}>
      <p className={styles.intro}>Checks run on diagram labels in this browser. They can&apos;t confirm how a live system is configured.</p>
      {visible.length ? (
        (Object.keys(SCOPE_LABELS) as ReviewScope[]).map((scope) => {
          const group = visible.filter((finding) => finding.scope === scope);
          if (!group.length) return null;
          return (
            <section key={scope} className={styles.findingGroup} aria-label={`${SCOPE_LABELS[scope]} findings`}>
              <h3 className={styles.groupTitle} data-scope={scope}>{SCOPE_LABELS[scope]}<span>{group.length}</span></h3>
              <ul className={styles.findings}>
                {group.map((finding) => (
                  <li key={finding.id}>
                    <p>{finding.message}</p>
                    <div className={styles.findingActions}>
                      {finding.relatedIds.length > 0 && <Button size="sm" variant="ghost" onClick={() => focusFinding(api, finding)}>Show on canvas<ArrowUpRight size={13} /></Button>}
                      <Button size="sm" variant="ghost" onClick={() => setDismissed((current) => [...current, finding.id])}>Dismiss</Button>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          );
        })
      ) : (
        <div className={styles.allClear}><CheckCircle2 size={18} />{findings.length ? "All findings dismissed." : "No gaps found by these checks."}</div>
      )}
      {dismissed.length > 0 && <Button size="sm" variant="ghost" onClick={() => setDismissed([])}><RefreshCw size={13} />Show dismissed ({dismissed.length})</Button>}
      <section className={styles.findingGroup} aria-label="Diagram hygiene findings">
        <h3 className={styles.groupTitle} data-scope="general">Diagram hygiene<span>{lint.length}</span></h3>
        {lint.length ? (
          <ul className={styles.findings}>
            {lint.slice(0, 30).map((finding) => (
              <li key={finding.id}>
                <p>{finding.message}</p>
                <div className={styles.findingActions}>
                  <Button size="sm" variant="ghost" onClick={() => {
                    if (finding.fix === "Show" || finding.fix === "Select them" || !fixFinding(api, finding)) focusFinding(api, finding);
                  }}>{finding.fix}</Button>
                </div>
              </li>
            ))}
          </ul>
        ) : <p className={styles.intro}>No overlaps, loose arrows, or odd icon sizes.</p>}
      </section>
    </FloatingPanel>
  );
}

export function AIDraftPanel({ api, onClose }: { api: ExcalidrawImperativeAPI; onClose: () => void }) {
  const [status, setStatus] = useState("Checking for an on-device model…");
  const [available, setAvailable] = useState(false);
  const [prompt, setPrompt] = useState("");
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    localAIAvailability()
      .then((message) => { setStatus(message); setAvailable(!/does not|unavailable/i.test(message)); })
      .catch(() => setStatus("On-device AI is unavailable in this browser."));
  }, []);

  const generate = async () => {
    setBusy(true);
    setDraft("");
    try {
      const result = await generateMermaidLocally(prompt);
      await parseMermaidToExcalidraw(result);
      setDraft(result);
      setStatus("Draft ready. Review it, then add it to the board.");
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Couldn't create a draft.");
    } finally {
      setBusy(false);
    }
  };

  const insert = async () => {
    try {
      const parsed = await parseMermaidToExcalidraw(draft);
      addSkeletonToScene(api, parsed.elements as never[], parsed.files);
      setDraft("");
      setPrompt("");
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Couldn't add this draft.");
    }
  };

  return (
    <FloatingPanel title="Draft with on-device AI" icon={<Sparkles size={15} />} onClose={onClose}>
      <p className={styles.status} data-available={available || undefined}>{status}</p>
      <label className={styles.label} htmlFor="ai-prompt">Describe the architecture</label>
      <textarea
        id="ai-prompt"
        className={styles.textarea}
        value={prompt}
        onChange={(event) => setPrompt(event.target.value)}
        onKeyDown={(event) => event.stopPropagation()}
        placeholder="A private web app with CloudFront, an ALB, two app zones, and a Multi-AZ database."
      />
      <Button variant="primary" disabled={busy || !prompt.trim() || !available} onClick={() => void generate()}>{busy ? "Generating…" : "Generate draft"}</Button>
      {draft && (
        <div className={styles.draft}>
          <pre>{draft}</pre>
          <Button variant="primary" onClick={() => void insert()}>Add to board</Button>
        </div>
      )}
      <p className={styles.intro}>Uses the browser&apos;s built-in model when available. Your prompt stays on this device. You can also import a Mermaid file from the board menu.</p>
    </FloatingPanel>
  );
}
