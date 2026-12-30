import { GameState, SavedBestRun } from './types';

const SAVE_KEY = 'energiehaus_save_v1';
const BEST_KEY = 'energiehaus_best_runs_v1';

export function saveGameState(state: GameState): void {
  try {
    if (state.phase === 'TITLE_MENU') return;
    const toStore = { ...state, lastActionToast: null };
    localStorage.setItem(SAVE_KEY, JSON.stringify(toStore));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadGameState(): GameState | null {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as GameState;
    if (!parsed || !parsed.eraId || !parsed.currentEvent) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function clearSavedGame(): void {
  try {
    localStorage.removeItem(SAVE_KEY);
  } catch {
    // Ignore
  }
}

export function loadBestRuns(): SavedBestRun[] {
  try {
    const raw = localStorage.getItem(BEST_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as SavedBestRun[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function recordBestRun(run: SavedBestRun): SavedBestRun[] {
  const existing = loadBestRuns();
  const next = [...existing, run].sort((a, b) => b.score - a.score).slice(0, 6);
  try {
    localStorage.setItem(BEST_KEY, JSON.stringify(next));
  } catch {
    // Ignore
  }
  return next;
}

export function clearAllLocalData(): void {
  try {
    localStorage.removeItem(SAVE_KEY);
    localStorage.removeItem(BEST_KEY);
  } catch {
    // Ignore
  }
}
