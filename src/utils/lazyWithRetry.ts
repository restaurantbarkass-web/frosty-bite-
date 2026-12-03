import React from 'react';

/**
 * Wraps dynamic component imports with retry capability to handle
 * transient network issues, dev server restarts, or stale deployment chunks
 * without causing infinite reload loops.
 */
export function lazyWithRetry<T extends React.ComponentType<any>>(
  componentImport: () => Promise<{ default: T } | { [key: string]: any }>,
  namedExport?: string,
  maxRetries = 2,
  interval = 300
): React.LazyExoticComponent<T> {
  return React.lazy(() =>
    new Promise<{ default: T }>((resolve, reject) => {
      const attemptImport = (retriesLeft: number) => {
        componentImport()
          .then((module: any) => {
            if (typeof window !== 'undefined') {
              try {
                window.sessionStorage.removeItem('chunk_reload_timestamp');
                window.sessionStorage.removeItem('chunk_reload_count');
              } catch {}
            }

            if (namedExport && module[namedExport]) {
              resolve({ default: module[namedExport] });
            } else if (module && module.default) {
              resolve({ default: module.default });
            } else if (module && typeof module === 'function') {
              resolve({ default: module });
            } else {
              const keys = Object.keys(module || {});
              const compKey = keys.find((k) => typeof module[k] === 'function');
              if (compKey) {
                resolve({ default: module[compKey] });
              } else {
                resolve({ default: module as T });
              }
            }
          })
          .catch((error) => {
            const errStr = String(error?.message || error || '');
            const isChunkError =
              errStr.includes('Failed to fetch dynamically imported module') ||
              errStr.includes('Importing a module script failed') ||
              errStr.includes('dynamically imported') ||
              errStr.includes('Failed to fetch') ||
              error?.name === 'ChunkLoadError';

            if (isChunkError && typeof window !== 'undefined') {
              try {
                const lastReloadTime = Number(window.sessionStorage.getItem('chunk_reload_timestamp') || '0');
                const reloadCount = Number(window.sessionStorage.getItem('chunk_reload_count') || '0');
                const now = Date.now();
                // Allow at most 2 recovery reloads per session and 15s cooldown to avoid infinite reload loops
                if (now - lastReloadTime > 15000 && reloadCount < 2) {
                  console.warn('[lazyWithRetry] Stale deployment chunk detected. Refreshing once...', errStr);
                  window.sessionStorage.setItem('chunk_reload_timestamp', String(now));
                  window.sessionStorage.setItem('chunk_reload_count', String(reloadCount + 1));
                  window.location.reload();
                  return;
                }
              } catch {}
            }

            if (retriesLeft > 0) {
              setTimeout(() => {
                attemptImport(retriesLeft - 1);
              }, interval);
            } else {
              reject(error);
            }
          });
      };

      attemptImport(maxRetries);
    })
  );
}

export default lazyWithRetry;
