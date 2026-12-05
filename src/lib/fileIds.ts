// Content-addressed file ids (plan 6, Q1): the same icon inserted many times, or into
// many boards, is stored once, because its id is derived from its bytes.

/** FNV-1a over the data URL, twice with different seeds, plus its length: stable and fast. */
export function fileIdFor(dataURL: string): string {
  let a = 0x811c9dc5;
  let b = 0x01000193 ^ 0x5bd1e995;
  for (let i = 0; i < dataURL.length; i++) {
    const code = dataURL.charCodeAt(i);
    a = Math.imul(a ^ code, 0x01000193);
    b = Math.imul(b ^ code, 0x5bd1e995);
  }
  return `pd-${(a >>> 0).toString(36)}${(b >>> 0).toString(36)}-${dataURL.length.toString(36)}`;
}

/**
 * Collapses files with identical content in a scene to one id and repoints image elements.
 * Returns the same objects when nothing is duplicated.
 */
export function dedupeFiles<E extends { type: string; fileId?: string | null }, F extends { id: string; dataURL: string }>(elements: E[], files: Record<string, F>) {
  const canonical = new Map<string, string>();
  const remap = new Map<string, string>();
  for (const file of Object.values(files)) {
    const first = canonical.get(file.dataURL);
    if (first) remap.set(file.id, first);
    else canonical.set(file.dataURL, file.id);
  }
  if (!remap.size) return { elements, files, removed: 0 };
  const nextFiles = Object.fromEntries(Object.entries(files).filter(([id]) => !remap.has(id)));
  const nextElements = elements.map((element) => (element.type === "image" && element.fileId && remap.has(element.fileId) ? { ...element, fileId: remap.get(element.fileId)! } : element));
  return { elements: nextElements, files: nextFiles, removed: remap.size };
}
