import { StateCreator } from 'zustand';
import type { AppStore, PerformanceMetrics, PerformanceSlice as PerformanceSliceInterface } from '../types';

// Re-export the interface from types
export type { PerformanceSliceInterface as PerformanceSlice };

// Store for timer start times
const timerStarts: Record<string, number> = {};

export const createPerformanceSlice: StateCreator<
  AppStore,
  [['zustand/devtools', never], ['zustand/persist', unknown]],
  [],
  PerformanceSliceInterface
> = (set, get) => ({
  metrics: {
    pageLoadTime: 0,
    walletConnectionTime: 0,
    transactionTime: {},
    apiResponseTimes: {},
  },

  startTimer: (key: string) => {
    timerStarts[key] = Date.now();
  },

  endTimer: (key: string) => {
    const startTime = timerStarts[key];
    if (!startTime) {
      console.warn(`Timer "${key}" was not started`);
      return;
    }

    const duration = Date.now() - startTime;
    delete timerStarts[key];

    get().recordMetric(key, duration);
  },

  recordMetric: (key: string, value: number) => {
    set(
      (state) => {
        const metrics = { ...state.metrics };

        // Handle different metric types
        if (key === 'pageLoadTime') {
          metrics.pageLoadTime = value;
        } else if (key === 'walletConnectionTime') {
          metrics.walletConnectionTime = value;
        } else if (key.startsWith('transaction_')) {
          metrics.transactionTime = {
            ...metrics.transactionTime,
            [key]: value,
          };
        } else if (key.startsWith('api_')) {
          metrics.apiResponseTimes = {
            ...metrics.apiResponseTimes,
            [key]: value,
          };
        }

        return { metrics };
      },
      false,
      'performance/recordMetric'
    );
  },

  getAverageMetric: (key: string) => {
    const state = get();

    if (key === 'pageLoadTime') {
      return state.metrics.pageLoadTime;
    } else if (key === 'walletConnectionTime') {
      return state.metrics.walletConnectionTime;
    } else if (key.startsWith('transaction_')) {
      const times = Object.values(state.metrics.transactionTime);
      if (times.length === 0) return 0;
      return times.reduce((a, b) => a + b, 0) / times.length;
    } else if (key.startsWith('api_')) {
      const times = Object.values(state.metrics.apiResponseTimes);
      if (times.length === 0) return 0;
      return times.reduce((a, b) => a + b, 0) / times.length;
    }

    return 0;
  },
});
