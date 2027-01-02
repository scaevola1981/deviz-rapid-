import { useSyncExternalStore } from 'react';
import { registerSW } from 'virtual:pwa-register';

export type UpdateCheckStatus =
  | 'idle'
  | 'up-to-date'
  | 'update-available'
  | 'unavailable';

export interface PwaUpdateState {
  needRefresh: boolean;
  isChecking: boolean;
  checkStatus: UpdateCheckStatus;
}

const INITIAL_STATE: PwaUpdateState = {
  needRefresh: false,
  isChecking: false,
  checkStatus: 'idle',
};

let state: PwaUpdateState = INITIAL_STATE;
const listeners = new Set<() => void>();

let updateSWFn: ((reloadPage?: boolean) => Promise<void>) | undefined;
let swRegistration: ServiceWorkerRegistration | undefined;
let initialized = false;

function setState(patch: Partial<PwaUpdateState>) {
  state = { ...state, ...patch };
  for (const listener of listeners) {
    listener();
  }
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function getSnapshot(): PwaUpdateState {
  return state;
}

function attachInstallingWatcher(worker: ServiceWorker) {
  worker.addEventListener('statechange', () => {
    if (
      worker.state === 'installed' &&
      typeof navigator !== 'undefined' &&
      navigator.serviceWorker?.controller
    ) {
      setState({
        needRefresh: true,
        checkStatus: 'update-available',
        isChecking: false,
      });
    }
  });
}

export function initPwaUpdates(): void {
  if (initialized || typeof window === 'undefined') {
    return;
  }
  initialized = true;

  updateSWFn = registerSW({
    immediate: true,
    onNeedRefresh() {
      setState({
        needRefresh: true,
        checkStatus: 'update-available',
        isChecking: false,
      });
    },
    onRegisteredSW(_swUrl, registration) {
      swRegistration = registration;
      if (!registration) {
        return;
      }

      if (registration.waiting) {
        setState({
          needRefresh: true,
          checkStatus: 'update-available',
        });
      }

      registration.addEventListener('updatefound', () => {
        if (registration.installing) {
          attachInstallingWatcher(registration.installing);
        }
      });
    },
  });
}

export async function checkForPwaUpdate(): Promise<void> {
  if (state.isChecking) {
    return;
  }

  if (typeof window === 'undefined' || !swRegistration) {
    setState({ checkStatus: 'unavailable', isChecking: false });
    return;
  }

  setState({ isChecking: true });

  try {
    await swRegistration.update();

    if (swRegistration.waiting) {
      setState({
        needRefresh: true,
        checkStatus: 'update-available',
      });
      return;
    }

    if (swRegistration.installing) {
      const installing = swRegistration.installing;
      const foundUpdate = await new Promise<boolean>((resolve) => {
        let settled = false;
        const finish = (value: boolean) => {
          if (settled) return;
          settled = true;
          resolve(value);
        };

        const timer = window.setTimeout(() => finish(false), 4000);
        installing.addEventListener('statechange', () => {
          if (installing.state === 'installed') {
            window.clearTimeout(timer);
            finish(Boolean(navigator.serviceWorker?.controller));
          } else if (installing.state === 'redundant') {
            window.clearTimeout(timer);
            finish(false);
          }
        });
      });

      setState(
        foundUpdate
          ? { needRefresh: true, checkStatus: 'update-available' }
          : { checkStatus: 'up-to-date' },
      );
      return;
    }

    setState({
      checkStatus: state.needRefresh ? 'update-available' : 'up-to-date',
    });
  } catch {
    setState({ checkStatus: 'unavailable' });
  } finally {
    setState({ isChecking: false });
  }
}

export async function applyPwaUpdate(): Promise<void> {
  if (updateSWFn) {
    await updateSWFn(true);
    return;
  }

  if (typeof window !== 'undefined') {
    window.location.reload();
  }
}

export function usePwaUpdates(): PwaUpdateState {
  return useSyncExternalStore(subscribe, getSnapshot, () => INITIAL_STATE);
}
