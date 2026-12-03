// Demo profile, stored only in the browser (no auth, no server).
export type Profile = { name: string; phone: string; lang: "hi" | "en" | "te"; state: string };

const KEY = "ss_profile";

export function loadProfile(): Profile | null {
  try {
    const raw = window.localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as Profile) : null;
  } catch {
    return null;
  }
}

export function saveProfile(p: Profile) {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(p));
  } catch {
    /* private mode etc. — the app still works for this visit */
  }
}
