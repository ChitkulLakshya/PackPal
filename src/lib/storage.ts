/** Contact details for luggage tags. They never leave this browser and go when you log out. */
export const TAG_KEY = "packpal-luggage-tag";

/** localStorage can be full, blocked or hold broken JSON. None of that should crash the app. */
export function readJson<T = unknown>(key: string): T | null {
  try {
    const raw = localStorage.getItem(key);
    return raw === null ? null : (JSON.parse(raw) as T);
  } catch {
    return null;
  }
}

export function writeJson(key: string, value: unknown): boolean {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export function removeKey(key: string): void {
  try {
    localStorage.removeItem(key);
  } catch {
    // Storage is blocked, so there is nothing to remove.
  }
}
