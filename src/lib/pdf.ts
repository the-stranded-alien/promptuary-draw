// A minimal PDF writer: one JPEG image per page, sized to the image.
// PDF readers decode JPEG (DCTDecode) natively, so no image re-encoding is needed.

import { concat } from "@/lib/zip";

export type PdfPage = { jpeg: Uint8Array; width: number; height: number; widthPt: number; heightPt: number };

export function createPdf(pages: PdfPage[], title = "Promptuary Draw export"): Uint8Array {
  const encoder = new TextEncoder();
  const chunks: Uint8Array[] = [];
  const offsets: number[] = [];
  let length = 0;
  const push = (part: Uint8Array | string) => {
    const bytes = typeof part === "string" ? encoder.encode(part) : part;
    chunks.push(bytes);
    length += bytes.length;
  };
  const object = (id: number, body: (Uint8Array | string)[]) => {
    offsets[id] = length;
    push(`${id} 0 obj\n`);
    body.forEach(push);
    push("\nendobj\n");
  };
  const escape = (text: string) => text.replace(/[\\()]/g, (char) => `\\${char}`).replace(/[^\x20-\x7e]/g, "?");

  push("%PDF-1.4\n%\xe2\xe3\xcf\xd3\n");
  // 1: catalog, 2: pages, 3: info, then per page: page, content, image.
  const pageIds = pages.map((_, index) => 4 + index * 3);
  object(1, ["<< /Type /Catalog /Pages 2 0 R >>"]);
  object(2, [`<< /Type /Pages /Count ${pages.length} /Kids [${pageIds.map((id) => `${id} 0 R`).join(" ")}] >>`]);
  object(3, [`<< /Title (${escape(title)}) /Producer (Promptuary Draw) >>`]);
  pages.forEach((page, index) => {
    const pageId = pageIds[index];
    const w = page.widthPt.toFixed(2);
    const h = page.heightPt.toFixed(2);
    const content = `q ${w} 0 0 ${h} 0 0 cm /Im0 Do Q`;
    object(pageId, [`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${w} ${h}] /Resources << /XObject << /Im0 ${pageId + 2} 0 R >> >> /Contents ${pageId + 1} 0 R >>`]);
    object(pageId + 1, [`<< /Length ${content.length} >>\nstream\n${content}\nendstream`]);
    object(pageId + 2, [
      `<< /Type /XObject /Subtype /Image /Width ${page.width} /Height ${page.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${page.jpeg.length} >>\nstream\n`,
      page.jpeg,
      "\nendstream",
    ]);
  });
  const total = 4 + pages.length * 3;
  const xref = length;
  push(`xref\n0 ${total}\n0000000000 65535 f \n`);
  for (let id = 1; id < total; id += 1) push(`${String(offsets[id]).padStart(10, "0")} 00000 n \n`);
  push(`trailer\n<< /Size ${total} /Root 1 0 R /Info 3 0 R >>\nstartxref\n${xref}\n%%EOF\n`);
  return concat(chunks);
}
