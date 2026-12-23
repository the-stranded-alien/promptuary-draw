// Tells Draw's other open tabs that something they show has changed. The message carries no
// data: each tab reads the change from storage itself.

export type TabChange = "boards" | "my-icons";

let channel: BroadcastChannel | null = null;
const open = () => {
  if (!channel && typeof window !== "undefined" && "BroadcastChannel" in window) channel = new BroadcastChannel("forgeboard-tabs");
  return channel;
};

export const tellOtherTabs = (change: TabChange) => { try { open()?.postMessage(change); } catch { /* the other tab catches up on its next save */ } };

export function onOtherTab(listener: (change: TabChange) => void) {
  const target = open();
  const receive = (event: MessageEvent) => listener(event.data as TabChange);
  target?.addEventListener("message", receive);
  return () => target?.removeEventListener("message", receive);
}
