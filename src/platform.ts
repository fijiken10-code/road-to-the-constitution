import type { SaveState } from './types';

const SAVE_KEY = 'road_to_constitution_save_v1';
const memoryFallback = new Map<string, unknown>();

export const DEFAULT_SAVE: SaveState = {
  schemaVersion: 1,
  currentDestination: 1,
  completedHotspots: [],
  correctedBlunders: [],
  collectedDocs: [],
  earnedArtifacts: [],
  score: 0,
  gameCompleted: false,
  muted: false,
  voiceEnabled: true,
};

function sanitizeSave(raw: unknown): SaveState {
  if (!raw || typeof raw !== 'object') {
    return structuredClone(DEFAULT_SAVE);
  }
  const obj = raw as Partial<SaveState>;
  const currentDestination =
    typeof obj.currentDestination === 'number' &&
    Number.isFinite(obj.currentDestination) &&
    obj.currentDestination >= 1 &&
    obj.currentDestination <= 6
      ? Math.floor(obj.currentDestination)
      : 1;

  return {
    schemaVersion: 1,
    currentDestination,
    completedHotspots: Array.isArray(obj.completedHotspots)
      ? obj.completedHotspots.filter((x): x is string => typeof x === 'string')
      : [],
    correctedBlunders: Array.isArray(obj.correctedBlunders)
      ? obj.correctedBlunders.filter((x): x is number => typeof x === 'number')
      : [],
    collectedDocs: Array.isArray(obj.collectedDocs)
      ? (Array.from(
          new Set(
            (obj.collectedDocs as unknown[])
              .filter((x): x is string => typeof x === 'string')
              .map((id) =>
                id === 'va_charter_1' || id === 'va_charter_2' || id === 'va_charter_3'
                  ? 'va_charters'
                  : id
              )
          )
        ) as SaveState['collectedDocs'])
      : [],
    earnedArtifacts: Array.isArray(obj.earnedArtifacts)
      ? obj.earnedArtifacts.filter((x): x is number => typeof x === 'number')
      : [],
    score: typeof obj.score === 'number' && Number.isFinite(obj.score) ? obj.score : 0,
    gameCompleted: Boolean(obj.gameCompleted),
    muted: Boolean(obj.muted),
    voiceEnabled: obj.voiceEnabled === undefined ? true : Boolean(obj.voiceEnabled),
  };
}

export async function loadSave(): Promise<SaveState> {
  try {
    const pfStorage = window.pillowfort?.storage;
    if (pfStorage) {
      const data = await Promise.race([
        pfStorage.get<SaveState>(SAVE_KEY, undefined),
        new Promise<null>((resolve) => setTimeout(() => resolve(null), 500)),
      ]);
      return sanitizeSave(data);
    }
  } catch {
    // Fall through to local/memory fallback
  }

  try {
    const raw = window.localStorage.getItem(SAVE_KEY);
    if (raw) {
      return sanitizeSave(JSON.parse(raw));
    }
  } catch {
    // Sandboxed iframe without localStorage
  }

  return sanitizeSave(memoryFallback.get(SAVE_KEY));
}

export async function writeSave(state: SaveState): Promise<void> {
  const copy = sanitizeSave(state);
  memoryFallback.set(SAVE_KEY, copy);

  try {
    const pfStorage = window.pillowfort?.storage;
    if (pfStorage) {
      await pfStorage.set(SAVE_KEY, copy);
      return;
    }
  } catch {
    // Fallback
  }

  try {
    window.localStorage.setItem(SAVE_KEY, JSON.stringify(copy));
  } catch {
    // Ignore SecurityError in sandboxed iframes
  }
}

export async function clearSave(): Promise<void> {
  memoryFallback.delete(SAVE_KEY);
  try {
    const pfStorage = window.pillowfort?.storage;
    if (pfStorage) {
      await pfStorage.delete(SAVE_KEY);
      return;
    }
  } catch {
    // Ignore
  }
  try {
    window.localStorage.removeItem(SAVE_KEY);
  } catch {
    // Ignore
  }
}

export function registerAutoSave(getState: () => SaveState): () => void {
  try {
    const pfStorage = window.pillowfort?.storage;
    if (pfStorage?.onAutoSave) {
      return pfStorage.onAutoSave(
        () => ({ [SAVE_KEY]: sanitizeSave(getState()) }),
        { intervalMs: 12000 }
      );
    }
  } catch {
    // Ignore
  }
  return () => {};
}
