// Global store types for the lottery dApp
export interface User {
  address: string;
  usdtBalance: string;
  isConnected: boolean;
  chainId: number | null;
  networkName: string;
}

export interface LotteryTicket {
  id: string;
  numbers: number[];
  purchaseDate: string;
  drawId?: number;
  isWinner: boolean;
  winningTier?: number;
  prizeAmount?: string;
  transactionHash: string;
}

export interface LotteryDraw {
  id: string;
  drawNumber: number;
  winningNumbers: number[];
  drawDate: string;
  jackpotAmount: string;
  totalWinners: Record<number, number>; // tier -> winner count
  status: 'pending' | 'active' | 'completed';
  nextDrawDate: string;
}

export type TransactionStatus = 'pending' | 'confirmed' | 'failed';

export interface Transaction {
  id: string;
  hash: string;
  type: 'ticket_purchase' | 'approval' | 'claim_prize' | 'random_ticket_purchase' | 'prize_claim';
  status: TransactionStatus;
  timestamp: number;
  updatedAt?: number;
  confirmations?: number;
  gasUsed?: string;
  errorMessage?: string;
  receipt?: any;
}

export interface NotificationMessage {
  id: string;
  type: 'success' | 'error' | 'warning' | 'info';
  title: string;
  message: string;
  timestamp: number;
  autoClose?: boolean;
  duration?: number;
}

export interface UIState {
  isMobile: boolean;
  isTablet: boolean;
  sidebarOpen: boolean;
  theme: 'light' | 'dark';
  loading: {
    global: boolean;
    tickets: boolean;
    balance: boolean;
    approval: boolean;
  };
  modals: {
    buyTicket: boolean;
    claimPrize: boolean;
  };
}

export interface ConnectionState {
  isConnecting: boolean;
  isReconnecting: boolean;
  lastConnectionAttempt: number;
  connectionError: string | null;
  provider: string | null; // 'metamask' | 'walletconnect' | etc.
}

export interface PerformanceMetrics {
  pageLoadTime: number;
  walletConnectionTime: number;
  transactionTime: Record<string, number>;
  apiResponseTimes: Record<string, number>;
}

// Store slices interfaces
export interface Web3Slice {
  user: User;
  connectionState: ConnectionState;
  isApproved: boolean;
  connectWallet: (provider?: string) => Promise<void>;
  disconnectWallet: () => Promise<void>;
  switchNetwork: (chainId: number) => Promise<void>;
  approveUSDT: (amount: string) => Promise<string>;
  checkApproval: () => Promise<boolean>;
  updateBalance: () => Promise<string>;
}

export interface LotterySlice {
  currentDraw: LotteryDraw | null;
  userTickets: LotteryTicket[];
  jackpot: string;
  accumulatedJackpot: string;
  ticketPrice: string;
  winners: string[];
  timeUntilNextDraw: number;
  bulkDiscountTiers: Array<{ ticketCount: number; discountPercent: number }>;
  isLoading: boolean;
  
  // Enhanced actions - integrated with hooks
  setCurrentDraw: (draw: LotteryDraw | null) => void;
  setUserTickets: (tickets: LotteryTicket[]) => void;
  addUserTicket: (ticket: LotteryTicket) => void;
  removeUserTicket: (ticketId: string) => void;
  setJackpot: (jackpot: string) => void;
  setAccumulatedJackpot: (jackpot: string) => void;
  setTicketPrice: (price: string) => void;
  setWinners: (winners: string[]) => void;
  setTimeUntilNextDraw: (time: number) => void;
  setBulkDiscountTiers: (tiers: Array<{ ticketCount: number; discountPercent: number }>) => void;
  setLoading: (loading: boolean) => void;
  
  // NEW: Synchronization with useLottery hook
  syncWithHookData: (hookData: any) => void;
  
  // Enhanced computed getters
  getJackpotAmount: () => string;
  getTotalJackpot: () => string;
  getUserTicketCount: () => number;
  getTicketsByDrawId: (drawId: number) => LotteryTicket[];
  getCurrentDiscount: () => number;
  getNextDrawTime: () => Date | null;
  
  // Methods
  loadLotteryInfo: () => Promise<void>;
  loadUserTickets: () => Promise<void>;
  buyTicket: (numbers: number[]) => Promise<string>;
  buyMultipleTickets: (numbersArrays: number[][]) => Promise<string>;
  claimPrize: (ticketId: string) => Promise<string>;
  calculateDiscount: (ticketCount: number) => Promise<number>;
}

export interface NotificationSlice {
  notifications: NotificationMessage[];
  addNotification: (notification: Omit<NotificationMessage, 'id' | 'timestamp'>) => void;
  removeNotification: (id: string) => void;
  clearNotifications: () => void;
  addSuccessNotification: (message: string, duration?: number) => void;
  addErrorNotification: (message: string, duration?: number) => void;
  addWarningNotification: (message: string, duration?: number) => void;
  addInfoNotification: (message: string, duration?: number) => void;
}

export interface TransactionSlice {
  transactions: Transaction[];
  pendingTransactions: string[];
  addTransaction: (transaction: Omit<Transaction, 'id' | 'timestamp'>) => void;
  updateTransactionStatus: (hash: string, status: TransactionStatus, receipt?: any) => void;
  removeTransaction: (hash: string) => void;
  clearTransactions: () => void;
  addPendingTransaction: (hash: string) => void;
  removePendingTransaction: (hash: string) => void;
  getPendingTransactionCount: () => number;
  getTransactionByHash: (hash: string) => Transaction | undefined;
  getTransactionsByType: (type: Transaction['type']) => Transaction[];
}

export interface UISlice {
  // Direct state properties (not nested in 'ui')
  theme: 'light' | 'dark';
  sidebarOpen: boolean;
  isMobile: boolean;
  isTablet: boolean;
  loading: UIState['loading'];
  modals: UIState['modals'];
  
  // Theme actions
  toggleTheme: () => void;
  setTheme: (theme: 'light' | 'dark') => void;
  
  // Layout actions
  toggleSidebar: () => void;
  setSidebarOpen: (open: boolean) => void;
  setMobile: (isMobile: boolean) => void;
  setTablet: (isTablet: boolean) => void;
  
  // Loading actions
  setGlobalLoading: (loading: boolean) => void;
  setTicketsLoading: (loading: boolean) => void;
  setBalanceLoading: (loading: boolean) => void;
  setApprovalLoading: (loading: boolean) => void;
  
  // Modal actions
  setBuyTicketModal: (open: boolean) => void;
  setClaimPrizeModal: (open: boolean) => void;
}

export interface PerformanceSlice {
  metrics: PerformanceMetrics;
  startTimer: (key: string) => void;
  endTimer: (key: string) => void;
  recordMetric: (key: string, value: number) => void;
  getAverageMetric: (key: string) => number;
}

// Combined store type
export interface AppStore extends 
  Web3Slice, 
  LotterySlice, 
  NotificationSlice, 
  TransactionSlice, 
  UISlice, 
  PerformanceSlice {}