"use client";

const CHANNEL_NAME = "handicraft_inventory_sync";

export function notifyInventoryUpdated() {
  if (typeof window === "undefined") return;
  try {
    const ch = new BroadcastChannel(CHANNEL_NAME);
    ch.postMessage({ type: "INVENTORY_UPDATED", ts: Date.now() });
    ch.close();
  } catch {
    // BroadcastChannel unsupported fallback
  }
  window.dispatchEvent(new CustomEvent("handicraft-inventory-updated"));
}

export function subscribeInventoryUpdates(onUpdate: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  let ch: BroadcastChannel | null = null;
  try {
    ch = new BroadcastChannel(CHANNEL_NAME);
    ch.onmessage = () => onUpdate();
  } catch {
    ch = null;
  }

  const handler = () => onUpdate();
  window.addEventListener("handicraft-inventory-updated", handler);
  window.addEventListener("focus", handler);

  return () => {
    window.removeEventListener("handicraft-inventory-updated", handler);
    window.removeEventListener("focus", handler);
    if (ch) ch.close();
  };
}
