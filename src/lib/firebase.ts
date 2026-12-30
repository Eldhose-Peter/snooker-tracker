import { initializeApp, getApps, getApp, type FirebaseApp } from 'firebase/app';
import { getFirestore, type Firestore } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY || '',
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN || '',
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || '',
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET || '',
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID || '',
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID || '',
  measurementId: process.env.NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID || '',
};

export const isFirebaseConfigured = Boolean(
  firebaseConfig.apiKey &&
    firebaseConfig.projectId &&
    firebaseConfig.appId &&
    !firebaseConfig.projectId.includes('your-project-id')
);

export const firebaseApp: FirebaseApp | null = isFirebaseConfigured
  ? getApps().length > 0
    ? getApp()
    : initializeApp(firebaseConfig)
  : null;

export const db: Firestore | null = firebaseApp ? getFirestore(firebaseApp) : null;

let analyticsInitialized = false;

type PerfModule = typeof import('firebase/performance');
let perfModulePromise: Promise<{
  perf: import('firebase/performance').FirebasePerformance;
  trace: PerfModule['trace'];
} | null> | null = null;

/**
 * Safely initializes Firebase Performance Monitoring in the browser only (no SSR crash).
 */
export async function initFirebasePerformance(): Promise<{
  perf: import('firebase/performance').FirebasePerformance;
  trace: PerfModule['trace'];
} | null> {
  if (!firebaseApp || typeof window === 'undefined') {
    return null;
  }

  if (!perfModulePromise) {
    perfModulePromise = (async () => {
      try {
        const { getPerformance, trace } = await import('firebase/performance');
        const perf = getPerformance(firebaseApp);
        return { perf, trace };
      } catch {
        // Ignore performance init errors (e.g. ad blockers or unsupported browsers)
        return null;
      }
    })();
  }

  return perfModulePromise;
}

export interface PerfTraceOptions {
  metrics?: Record<string, number>;
  attributes?: Record<string, string>;
}

/**
 * Fire-and-forget custom trace recorder using Firebase Performance's `trace.record()`.
 * Works even before the Performance SDK finishes lazy-loading and never throws.
 */
export function recordPerfTrace(
  name: string,
  startTimeEpochMs: number,
  durationMs: number,
  options?: PerfTraceOptions
): void {
  if (!firebaseApp || typeof window === 'undefined') {
    return;
  }

  const safeDuration = Math.max(1, Math.round(durationMs));
  const safeStart = Math.max(1, Math.round(startTimeEpochMs));

  const safeMetrics: Record<string, number> = {};
  if (options?.metrics) {
    for (const [k, v] of Object.entries(options.metrics)) {
      if (Number.isFinite(v)) {
        safeMetrics[k.slice(0, 32)] = Math.round(v);
      }
    }
  }

  const safeAttributes: Record<string, string> = {};
  if (options?.attributes) {
    for (const [k, v] of Object.entries(options.attributes).slice(0, 5)) {
      safeAttributes[k.slice(0, 40)] = String(v).slice(0, 100);
    }
  }

  void initFirebasePerformance()
    .then((handle) => {
      if (!handle) return;
      const t = handle.trace(handle.perf, name.slice(0, 100));
      t.record(safeStart, safeDuration, {
        ...(Object.keys(safeMetrics).length > 0 ? { metrics: safeMetrics } : {}),
        ...(Object.keys(safeAttributes).length > 0 ? { attributes: safeAttributes } : {}),
      });
    })
    .catch(() => {
      // Never let telemetry failures impact app logic
    });
}

/**
 * Wraps an async browser operation with a non-blocking Firebase Performance custom trace.
 */
export async function measurePerfAsync<T>(
  name: string,
  fn: () => Promise<T>,
  extractMeta?: (result: T) => PerfTraceOptions | undefined
): Promise<T> {
  if (!firebaseApp || typeof window === 'undefined') {
    return fn();
  }

  const startEpoch = Date.now();
  const startPerf = performance.now();
  let status = 'ok';
  let meta: PerfTraceOptions | undefined;

  try {
    const result = await fn();
    try {
      meta = extractMeta?.(result);
    } catch {
      // Ignore metadata extraction errors
    }
    return result;
  } catch (err) {
    status = 'error';
    throw err;
  } finally {
    const durationMs = performance.now() - startPerf;
    recordPerfTrace(name, startEpoch, durationMs, {
      metrics: meta?.metrics,
      attributes: {
        status,
        ...meta?.attributes,
      },
    });
  }
}

/**
 * Safely initializes Firebase Analytics in the browser only (no SSR crash).
 */
export async function initFirebaseAnalytics(): Promise<void> {
  if (
    analyticsInitialized ||
    !firebaseApp ||
    !firebaseConfig.measurementId ||
    typeof window === 'undefined'
  ) {
    return;
  }

  analyticsInitialized = true;
  try {
    const { getAnalytics, isSupported } = await import('firebase/analytics');
    if (await isSupported()) {
      getAnalytics(firebaseApp);
    }
  } catch {
    // Ignore analytics errors (e.g. ad blockers or unsupported browsers)
  }
}
