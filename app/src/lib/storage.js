// localStorage throws (not just returns null) where storage is blocked: file
// previews inside apps, sandboxed mail/chat previews, data: URLs, strict privacy
// modes. These wrappers keep a blocked read/write from blanking the whole app —
// the app simply runs without remembering preferences.
export function storageGet(key) {
  try { return localStorage.getItem(key); } catch { return null; }
}

export function storageSet(key, value) {
  try { localStorage.setItem(key, value); } catch { /* storage blocked */ }
}

export function storageRemove(key) {
  try { localStorage.removeItem(key); } catch { /* storage blocked */ }
}
