import { create } from 'zustand';
import { devtools, persist } from 'zustand/middleware';
import { createWeb3Slice } from './slices/web3Slice';
import { createLotterySlice } from './slices/lotterySlice';
import { createUISlice } from './slices/uiSlice';
import { createNotificationSlice } from './slices/notificationSlice';
import { createTransactionSlice } from './slices/transactionSlice';
import { createPerformanceSlice } from './slices/performanceSlice';
import type { AppStore } from './types';

// Create the main store using the slices pattern
export const useAppStore = create<AppStore>()(
  devtools(
    persist(
      (...args) => ({
        ...createWeb3Slice(...args),
        ...createLotterySlice(...args),
        ...createUISlice(...args),
        ...createNotificationSlice(...args),
        ...createTransactionSlice(...args),
        ...createPerformanceSlice(...args),
      }),
      {
        name: 'lottery-app-store',
        // Only persist UI preferences and non-sensitive data
        // Security note: We NEVER persist wallet addresses, balances, private keys,
        // transaction data, or any blockchain-related sensitive information.
        // Only UI/UX preferences are persisted for better user experience.
        partialize: (state: AppStore) => ({
          // UI preferences from UISlice - these are direct properties
          theme: state.theme || 'light',
          sidebarOpen: state.sidebarOpen || false,
          isMobile: state.isMobile || false,
          isTablet: state.isTablet || false,
        }),
      }
    ),
    {
      name: 'lottery-app-store',
      enabled: process.env.NODE_ENV === 'development',
    }
  )
);

// Note: useWeb3 and useLottery hooks should be imported directly from hooks/
// These re-exports are kept for backwards compatibility only
// Usage: import useWeb3 from '../hooks/useWeb3' (recommended)
// or: import { useWeb3 } from '../store' (legacy)
export { useWeb3 } from '../hooks';
export { useLottery, LotteryProvider } from '../hooks';

// Export types
export * from './types';