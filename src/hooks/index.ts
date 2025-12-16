/**
 * Hooks Index
 * Export all custom hooks from a single file
 */

export { useWeb3, type UseWeb3Return } from './useWeb3';
export { useLottery, LotteryProvider, type UseLotteryReturn, type LotteryTicket } from './useLottery';

// Re-export for convenience
export { default as useWeb3Hook } from './useWeb3';
export { default as useLotteryHook } from './useLottery';

