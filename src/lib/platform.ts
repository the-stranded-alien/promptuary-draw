const mac = typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform);
/** "⌘" on Apple devices, "Ctrl" elsewhere. */
export const MOD = mac ? "⌘" : "Ctrl";
/** The modifier written straight before a key: "⌘K", "Ctrl+K". */
export const MOD_PREFIX = mac ? "⌘" : "Ctrl+";
