/**
 * Global single-owner registry ensuring at most ONE active video/iframe player
 * can ever exist or emit audio at any moment across the entire app.
 */

let activePlayerId: string | null = null;
let userAudioUnlocked = false;
const stopCallbacks = new Map<string, () => void>();

export function clearBrowserMediaSession(): void {
  if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) return;
  try {
    const session = navigator.mediaSession;
    session.metadata = null;
    session.playbackState = 'none';
    const actions: MediaSessionAction[] = [
      'play',
      'pause',
      'seekbackward',
      'seekforward',
      'previoustrack',
      'nexttrack',
      'stop',
    ];
    for (const action of actions) {
      try {
        session.setActionHandler(action, null);
      } catch {
        // Ignore unsupported actions
      }
    }
  } catch {
    // Ignore restricted MediaSession environments
  }
}

export function getActivePlayerId(): string | null {
  return activePlayerId;
}

export function isActivePlayer(playerId: string): boolean {
  return activePlayerId === playerId;
}

export function markUserAudioUnlocked(): void {
  userAudioUnlocked = true;
}

export function isUserAudioUnlocked(): boolean {
  return userAudioUnlocked;
}

/**
 * Claims exclusive ownership of active playback.
 * Immediately stops and unloads every previously registered player before activating the new one.
 */
export function claimActivePlayer(playerId: string, forceStop: () => void): void {
  for (const [otherId, stopFn] of stopCallbacks.entries()) {
    if (otherId !== playerId) {
      try {
        stopFn();
      } catch {
        // Ensure one faulty teardown cannot block claiming the new player
      }
    }
  }

  stopCallbacks.set(playerId, forceStop);
  activePlayerId = playerId;
}

/**
 * Releases ownership for a player and clears MediaSession if it was the active one.
 */
export function releaseActivePlayer(playerId: string): void {
  stopCallbacks.delete(playerId);
  if (activePlayerId === playerId) {
    activePlayerId = null;
    clearBrowserMediaSession();
  }
}

/**
 * Immediately stops and unloads every registered player and clears MediaSession.
 */
export function stopAllActivePlayers(): void {
  for (const stopFn of stopCallbacks.values()) {
    try {
      stopFn();
    } catch {
      // Ignore teardown errors
    }
  }
  activePlayerId = null;
  clearBrowserMediaSession();
}
