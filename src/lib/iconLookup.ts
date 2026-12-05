// Turns a node's name or type into an icon for generated diagrams and imports:
// cloud services through label matching, generic concepts (user, browser, phone…) from the
// generic pack, and, when Settings → Library → Match tech logos is on, brands from the tech pack.

import { detectProvider, iconsForLabel } from "@/lib/cloudIcons/labelMatching";
import { loadPack } from "@/lib/iconPacks";
import type { PackIcon } from "@/lib/iconPacks";
import type { IconLookup } from "@/lib/generators";

const normalize = (value: string) => value.toLowerCase().replace(/[^a-z0-9]+/g, "");

/** Generic concepts worth an icon, mapped to generic pack names. */
const GENERIC_WORDS: Record<string, string> = {
  user: "User", users: "Users", customer: "User", person: "User", client: "Laptop", browser: "Globe", web: "Globe", internet: "Globe",
  mobile: "Smartphone", phone: "Smartphone", tablet: "Tablet", admin: "Shield", email: "Mail", mail: "Mail", bot: "Bot", agent: "Bot",
  scheduler: "Clock", cron: "Clock", timer: "Timer", webhook: "Zap", notification: "Bell", notifications: "Bell", payment: "Credit card",
  payments: "Credit card", server: "Server", printer: "Printer", router: "Router", key: "Key", secrets: "Key", vault: "Lock", lock: "Lock",
  file: "File", files: "Folder", report: "Chart bar", dashboard: "Gauge", metrics: "Chart line", analytics: "Chart bar", shop: "Store", store: "Store",
};

function byName(icons: PackIcon[]) {
  const map = new Map<string, PackIcon>();
  for (const icon of icons) {
    if (icon.placeholder) continue;
    const key = normalize(icon.name);
    if (!map.has(key)) map.set(key, icon);
  }
  return map;
}

export async function makeIconLookup(source: string, techLogos: boolean): Promise<IconLookup> {
  const provider = detectProvider(source);
  const [generic, tech] = await Promise.all([loadPack("generic").catch(() => []), techLogos ? loadPack("tech").catch(() => []) : Promise.resolve([])]);
  const genericByName = byName(generic);
  const techByName = byName(tech);
  return (hint: string) => {
    const key = normalize(hint);
    if (!key) return null;
    const brand = techByName.get(key);
    if (brand) return { name: brand.name, src: brand.src, tag: { packIcon: brand.id } };
    const [cloud] = iconsForLabel(hint, provider);
    if (cloud) return { name: cloud.name, src: cloud.src, tag: { cloudIcon: cloud.id } };
    const concept = genericByName.get(normalize(GENERIC_WORDS[key] ?? ""));
    return concept ? { name: concept.name, src: concept.src, tag: { packIcon: concept.id } } : null;
  };
}
