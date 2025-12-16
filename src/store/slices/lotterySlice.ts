import { StateCreator } from 'zustand';
import type { AppStore, LotterySlice as LotterySliceInterface } from '../types';

/**
 * Lottery Slice - State Management for Lottery Operations
 * 
 * ⚠️ IMPORTANT: This slice primarily serves as a state container.
 * For lottery operations (buying tickets, claiming prizes, etc.), 
 * please use the `useLottery` hook from `hooks/useLottery.ts`.
 * 
 * ARCHITECTURE NOTE:
 * - This slice manages UI state and data synchronization
 * - All blockchain interactions are handled by useLottery hook
 * - Methods like buyTicket() and claimPrize() are no-ops that redirect to the hook
 * - This separation ensures better performance, testability, and maintainability
 */

// Re-export the interface from types
export type { LotterySliceInterface as LotterySlice };

export const createLotterySlice: StateCreator<
  AppStore,
  [['zustand/devtools', never], ['zustand/persist', unknown]],
  [],
  LotterySliceInterface
> = (set, get) => ({
  // Enhanced initial state - synchronized with useLottery
  currentDraw: null,
  userTickets: [],
  jackpot: '0',
  accumulatedJackpot: '0',
  ticketPrice: '5.00',
  winners: [],
  timeUntilNextDraw: 86400,
  bulkDiscountTiers: [
    { ticketCount: 5, discountPercent: 2 },
    { ticketCount: 10, discountPercent: 5 },
    { ticketCount: 20, discountPercent: 10 }
  ],
  isLoading: false,

  // Enhanced actions
  setCurrentDraw: (draw) =>
    set(
      { currentDraw: draw },
      false,
      'lottery/setCurrentDraw'
    ),

  setUserTickets: (tickets) =>
    set(
      { userTickets: tickets },
      false,
      'lottery/setUserTickets'
    ),

  addUserTicket: (ticket) =>
    set(
      (state) => ({
        userTickets: [...state.userTickets, ticket],
      }),
      false,
      'lottery/addUserTicket'
    ),

  removeUserTicket: (ticketId) =>
    set(
      (state) => ({
        userTickets: state.userTickets.filter((ticket) => ticket.id !== ticketId),
      }),
      false,
      'lottery/removeUserTicket'
    ),

  setJackpot: (jackpot) =>
    set(
      { jackpot },
      false,
      'lottery/setJackpot'
    ),

  setAccumulatedJackpot: (jackpot) =>
    set(
      { accumulatedJackpot: jackpot },
      false,
      'lottery/setAccumulatedJackpot'
    ),

  setTicketPrice: (price) =>
    set(
      { ticketPrice: price },
      false,
      'lottery/setTicketPrice'
    ),

  setWinners: (winners) =>
    set(
      { winners },
      false,
      'lottery/setWinners'
    ),

  setTimeUntilNextDraw: (time) =>
    set(
      { timeUntilNextDraw: time },
      false,
      'lottery/setTimeUntilNextDraw'
    ),

  setBulkDiscountTiers: (tiers) =>
    set(
      { bulkDiscountTiers: tiers },
      false,
      'lottery/setBulkDiscountTiers'
    ),

  setLoading: (loading) =>
    set(
      { isLoading: loading },
      false,
      'lottery/setLoading'
    ),

  // NEW: Synchronization with useLottery hook
  syncWithHookData: (hookData) =>
    set(
      (state) => ({
        jackpot: hookData.jackpot || state.jackpot,
        accumulatedJackpot: hookData.accumulatedJackpot || state.accumulatedJackpot,
        ticketPrice: hookData.ticketPrice || state.ticketPrice,
        timeUntilNextDraw: hookData.timeUntilNextDraw || state.timeUntilNextDraw,
        winners: hookData.winners || state.winners,
        bulkDiscountTiers: hookData.bulkDiscountTiers || state.bulkDiscountTiers,
        userTickets: hookData.tickets ? hookData.tickets.map((t: any) => ({
          id: t.id.toString(),
          numbers: t.numbers || [],
          purchaseDate: t.purchaseDate,
          isWinner: t.isWinner,
          winningTier: t.winningTier,
          prizeAmount: t.prizeAmount?.toString(),
          transactionHash: t.transactionHash || ''
        })) : state.userTickets,
        isLoading: hookData.loading !== undefined ? hookData.loading : state.isLoading
      }),
      false,
      'lottery/syncWithHookData'
    ),

  // Enhanced computed getters
  getJackpotAmount: () => {
    const state = get();
    return state.jackpot;
  },

  getTotalJackpot: () => {
    const state = get();
    const current = parseFloat(state.jackpot || '0');
    const accumulated = parseFloat(state.accumulatedJackpot || '0');
    return (current + accumulated).toString();
  },

  getUserTicketCount: () => {
    const state = get();
    return state.userTickets.length;
  },

  getTicketsByDrawId: (drawId) => {
    const state = get();
    return state.userTickets.filter((ticket) => ticket.drawId === drawId);
  },

  getCurrentDiscount: () => {
    const state = get();
    return state.bulkDiscountTiers.find((tier) => state.userTickets.length >= tier.ticketCount)?.discountPercent || 0;
  },

  getNextDrawTime: () => {
    const state = get();
    if (state.timeUntilNextDraw <= 0) return null;
    return new Date(Date.now() + state.timeUntilNextDraw * 1000);
  },

  // Enhanced action methods
  // Note: These methods are placeholders. Components should use the useLottery hook directly
  // for actual blockchain interactions. These exist only for type compatibility.
  loadLotteryInfo: async () => {
    set({ isLoading: true }, false, 'lottery/loadLotteryInfo');

    try {
      // Placeholder: Use useLottery hook in components for actual implementation
      // The store is primarily for state management, not business logic
      console.info('loadLotteryInfo: Use useLottery hook for actual implementation');
    } catch (error) {
      console.error('Error loading lottery info:', error);
    } finally {
      set({ isLoading: false }, false, 'lottery/loadLotteryInfo/complete');
    }
  },

  loadUserTickets: async () => {
    set({ isLoading: true }, false, 'lottery/loadUserTickets');

    try {
      // Placeholder: Use useLottery hook in components for actual implementation
      console.info('loadUserTickets: Use useLottery hook for actual implementation');
    } catch (error) {
      console.error('Error loading user tickets:', error);
    } finally {
      set({ isLoading: false }, false, 'lottery/loadUserTickets/complete');
    }
  },

  /**
   * @deprecated Use useLottery().buyTicket() instead
   * This method redirects to useLottery hook. Direct store usage is not recommended.
   */
  buyTicket: async (numbers: number[]) => {
    // This method is intentionally a no-op. Use useLottery hook in components.
    console.warn('buyTicket() called on store. Please use useLottery hook instead for better performance and reliability.');
    return Promise.resolve('');
  },

  buyMultipleTickets: async (numbersArrays: number[][]) => {
    set({ isLoading: true }, false, 'lottery/buyMultipleTickets');

    try {
      // Placeholder: Use useLottery hook in components for actual implementation
      console.info('buyMultipleTickets: Use useLottery hook for actual implementation');
      throw new Error('Use useLottery hook for buying multiple tickets');
    } catch (error) {
      console.error('Error buying multiple tickets:', error);
      throw error;
    } finally {
      set({ isLoading: false }, false, 'lottery/buyMultipleTickets/complete');
    }
  },

  /**
   * @deprecated Use useLottery().claimPrize() instead
   * This method redirects to useLottery hook. Direct store usage is not recommended.
   */
  claimPrize: async (ticketId: string) => {
    // This method is intentionally a no-op. Use useLottery hook in components.
    console.warn('claimPrize() called on store. Please use useLottery hook instead for better performance and reliability.');
    return Promise.resolve('');
  },

  calculateDiscount: async (ticketCount: number) => {
    try {
      // This will be implemented by integrating with useLottery hook
      // For now, calculate based on bulkDiscountTiers
      const state = get();
      const tiers = state.bulkDiscountTiers;

      let discount = 0;
      for (const tier of tiers) {
        if (ticketCount >= tier.ticketCount) {
          discount = tier.discountPercent;
        }
      }

      return discount;
    } catch (error) {
      console.error('Error calculating discount:', error);
      return 0;
    }
  },

});
