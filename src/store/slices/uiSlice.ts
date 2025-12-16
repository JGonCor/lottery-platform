import { StateCreator } from 'zustand';
import type { AppStore, UIState, UISlice as UISliceInterface } from '../types';

// Re-export the interface from types
export type { UISliceInterface as UISlice };

export const createUISlice: StateCreator<
  AppStore,
  [['zustand/devtools', never], ['zustand/persist', unknown]],
  [],
  UISliceInterface
> = (set) => ({
  // Initial state
  theme: 'light',
  sidebarOpen: false,
  isMobile: false,
  isTablet: false,
  loading: {
    global: false,
    tickets: false,
    balance: false,
    approval: false,
  },
  modals: {
    buyTicket: false,
    claimPrize: false,
  },

  // Theme actions
  toggleTheme: () =>
    set(
      (state) => ({
        theme: state.theme === 'light' ? 'dark' : 'light',
      }),
      false,
      'ui/toggleTheme'
    ),

  setTheme: (theme) =>
    set(
      { theme },
      false,
      'ui/setTheme'
    ),

  // Layout actions
  toggleSidebar: () =>
    set(
      (state) => ({ sidebarOpen: !state.sidebarOpen }),
      false,
      'ui/toggleSidebar'
    ),

  setSidebarOpen: (open) =>
    set(
      { sidebarOpen: open },
      false,
      'ui/setSidebarOpen'
    ),

  setMobile: (isMobile) =>
    set(
      { isMobile },
      false,
      'ui/setMobile'
    ),

  setTablet: (isTablet) =>
    set(
      { isTablet },
      false,
      'ui/setTablet'
    ),

  // Loading actions
  setGlobalLoading: (loading) =>
    set(
      (state) => ({
        loading: { ...state.loading, global: loading },
      }),
      false,
      'ui/setGlobalLoading'
    ),

  setTicketsLoading: (loading) =>
    set(
      (state) => ({
        loading: { ...state.loading, tickets: loading },
      }),
      false,
      'ui/setTicketsLoading'
    ),

  setBalanceLoading: (loading) =>
    set(
      (state) => ({
        loading: { ...state.loading, balance: loading },
      }),
      false,
      'ui/setBalanceLoading'
    ),

  setApprovalLoading: (loading) =>
    set(
      (state) => ({
        loading: { ...state.loading, approval: loading },
      }),
      false,
      'ui/setApprovalLoading'
    ),

  // Modal actions
  setBuyTicketModal: (open) =>
    set(
      (state) => ({
        modals: { ...state.modals, buyTicket: open },
      }),
      false,
      'ui/setBuyTicketModal'
    ),

  setClaimPrizeModal: (open) =>
    set(
      (state) => ({
        modals: { ...state.modals, claimPrize: open },
      }),
      false,
      'ui/setClaimPrizeModal'
    ),
});
