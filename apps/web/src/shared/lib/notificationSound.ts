const SOUND_SRC = "/sounds/notification.mp3";
const MUTE_STORAGE_KEY = "gilabs_notif_sound_muted";
const LAST_PLAYED_STORAGE_KEY = "gilabs_notif_sound_last_played_ms";
const COOLDOWN_MS = 1500;

let sharedAudio: HTMLAudioElement | null = null;
let unlocked = false;
let localLastPlayedAt = 0;

function readStorage(key: string): string | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeStorage(key: string, value: string): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // Ignore storage quota or private-mode restrictions
  }
}

export function isNotificationSoundEnabled(): boolean {
  return readStorage(MUTE_STORAGE_KEY) !== "1";
}

export function setNotificationSoundEnabled(enabled: boolean): void {
  writeStorage(MUTE_STORAGE_KEY, enabled ? "0" : "1");
}

function getAudioElement(): HTMLAudioElement | null {
  if (typeof window === "undefined" || typeof Audio === "undefined") {
    return null;
  }
  if (!sharedAudio) {
    const el = new Audio(SOUND_SRC);
    el.preload = "none";
    el.volume = 0.55;
    sharedAudio = el;
  }
  return sharedAudio;
}

/**
 * Attaches a one-time user-gesture listener to unlock audio playback cleanly
 * under browser autoplay policies. Returns a cleanup function.
 */
export function registerNotificationSoundUnlock(): () => void {
  if (typeof window === "undefined" || unlocked) {
    return () => {};
  }

  const unlock = () => {
    if (unlocked) return;
    unlocked = true;
    const el = getAudioElement();
    if (el) {
      el.preload = "auto";
      el.load();
    }
    window.removeEventListener("pointerdown", unlock);
    window.removeEventListener("keydown", unlock);
  };

  window.addEventListener("pointerdown", unlock, { passive: true });
  window.addEventListener("keydown", unlock, { passive: true });

  return () => {
    window.removeEventListener("pointerdown", unlock);
    window.removeEventListener("keydown", unlock);
  };
}

/**
 * Plays the subtle notification chime with cross-tab deduplication and burst cooldown.
 * Silently no-ops if muted, within cooldown, or blocked by browser autoplay policy.
 */
export function playNotificationSound(): void {
  if (typeof window === "undefined") return;
  if (!isNotificationSoundEnabled()) return;

  const now = Date.now();
  if (now - localLastPlayedAt < COOLDOWN_MS) {
    return;
  }

  // Cross-tab deduplication: prevent 3 open tabs from chiming simultaneously
  const lastCrossTab = Number(readStorage(LAST_PLAYED_STORAGE_KEY) || "0");
  if (Number.isFinite(lastCrossTab) && now - lastCrossTab < COOLDOWN_MS) {
    localLastPlayedAt = now;
    return;
  }

  localLastPlayedAt = now;
  writeStorage(LAST_PLAYED_STORAGE_KEY, String(now));

  const el = getAudioElement();
  if (!el) return;

  try {
    el.currentTime = 0;
    const promise = el.play();
    if (promise && typeof promise.catch === "function") {
      promise.catch(() => {
        // Autoplay blocked before first user gesture — ignore silently
      });
    }
  } catch {
    // Ignore audio decode/playback errors
  }
}
