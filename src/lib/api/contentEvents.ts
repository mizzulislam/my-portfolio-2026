type Collection = "skills" | "certifications" | "projects" | "settings";

// Broadcast only after the database confirms a write. No content is stored in the notification.
export function publishChange(collection: Collection) {
  const name = "portfolio-" + collection + "-updated";
  window.dispatchEvent(new Event(name));
  if (typeof BroadcastChannel !== "undefined") {
    const channel = new BroadcastChannel(name);
    channel.postMessage("refresh");
    channel.close();
  }
}

export function subscribeToChanges(collection: Collection, refresh: () => void) {
  const name = "portfolio-" + collection + "-updated";
  const channel = typeof BroadcastChannel === "undefined" ? null : new BroadcastChannel(name);
  if (channel) channel.onmessage = refresh;
  window.addEventListener(name, refresh);
  return () => {
    channel?.close();
    window.removeEventListener(name, refresh);
  };
}

export function confirmRow<T>(rows: T[] | null, collection: Collection) {
  if (rows?.length !== 1) throw new Error("Data tidak ditemukan atau perubahan tidak diizinkan. Muat ulang CMS.");
  publishChange(collection);
  return rows[0];
}
