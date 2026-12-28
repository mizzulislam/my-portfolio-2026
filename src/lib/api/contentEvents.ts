type Collection = "skills" | "certifications" | "projects" | "settings";

function openChannel(name: string) {
  try { return typeof BroadcastChannel === "undefined" ? null : new BroadcastChannel(name); }
  catch { return null; }
}

// Broadcast only after the database confirms a write. No content is stored in the notification.
export function publishChange(collection: Collection) {
  const name = "portfolio-" + collection + "-updated";
  if (typeof window === "undefined") return;
  window.dispatchEvent(new Event(name));
  const channel = openChannel(name);
  try { channel?.postMessage("refresh"); }
  catch { /* Storage restrictions must not turn a successful write into a failed save. */ }
  finally { channel?.close(); }
}

export function subscribeToChanges(collection: Collection, refresh: () => void) {
  const name = "portfolio-" + collection + "-updated";
  const channel = openChannel(name);
  if (channel) channel.onmessage = refresh;
  window.addEventListener(name, refresh);
  return () => {
    channel?.close();
    window.removeEventListener(name, refresh);
  };
}

export function requireRow<T extends { id?: string | number }>(rows: T[] | null, expectedId?: string) {
  if (rows?.length !== 1 || rows[0].id == null || (expectedId != null && String(rows[0].id) !== expectedId)) {
    throw new Error("Perubahan tidak terkonfirmasi. Muat ulang data.");
  }
  return rows[0];
}

export function confirmRow<T>(rows: T[] | null, collection: Collection) {
  if (rows?.length !== 1) throw new Error("Data tidak ditemukan atau perubahan tidak diizinkan. Muat ulang CMS.");
  publishChange(collection);
  return rows[0];
}
