'use client';

import { useEffect } from 'react';
import { initFirebasePerformance } from '@/lib/firebase';

export function FirebasePerformanceInit() {
  useEffect(() => {
    void initFirebasePerformance();
  }, []);

  return null;
}
