/**
 * useLottery Hook
 * Custom hook for lottery contract interactions
 */

import React, { createContext, useContext, useState, useEffect, useCallback, type ReactNode } from 'react';
import { useWeb3 } from './useWeb3';
import { useAppStore } from '../store';
import { ethers } from '../utils/ethers';
import { config } from '../config/environment';
import {
  buyTickets as buyTicketsContract,
  claimTickets as claimTicketsContract,
  approveUsdtSpending as approveUsdtSpendingContract,
  getUsdtBalance,
  checkUsdtAllowance,
  getCurrentLotteryId,
  viewLottery,
  viewUserInfoForLotteryId,
  calculateRealTotalPrice,
  calculateRealDiscount,
  getLotteryContract,
} from '../utils/contractHelpers';
import {
  getLotteryBasicData,
  getTimeUntilNextDraw,
  isLotteryOpen,
  getLotteryWinningNumbers,
  getLotteryRewardsBreakdown,
} from '../utils/contractReaderSimple';
import logger from '../utils/logger';
import { getUserFriendlyError } from '../utils/contractErrors';
import { trackTicketPurchase, trackPrizeClaim, trackError } from '../utils/analytics';
import { getGraphClient } from '../graphql/client';

const MAX_UNCLAIMED_LOOKBACK = 50;

export interface LotteryTicket {
  id: string;
  numbers: number[];
  lotteryId: number;
  purchaseDate?: string;
  isWinner?: boolean;
  winningTier?: number;
  prizeAmount?: string;
  claimed?: boolean;
  winningNumbers?: number[]; // Added for displaying winning numbers
  drawDate?: string; // Added for displaying draw date
  matchingDigits?: number; // Added for displaying number of matches
}

export interface UseLotteryReturn {
  // Lottery state
  currentLotteryId: number;
  ticketPrice: string;
  jackpot: string;
  timeUntilDraw: number;
  isOpen: boolean;
  lotteryStatus: number; // 0=Pending, 1=Open, 2=Close, 3=Claimable
  winningNumbers: number[] | null;

  // User state
  usdtBalance: string;
  isApproved: boolean;
  userTickets: LotteryTicket[];
  unclaimedWinningTickets: LotteryTicket[]; // NEW: All unclaimed winning tickets

  // Actions
  buyTicket: (numbers: number[]) => Promise<string>;
  buyMultipleTickets: (numbersArrays: number[][]) => Promise<string>;
  claimPrize: (ticketId: string | number, bracket?: number) => Promise<string>;
  claimMultiplePrizes: (tickets: LotteryTicket[]) => Promise<string>; // NEW: Claim all prizes at once
  approveUsdtSpending: (amount?: string) => Promise<string>;
  refreshData: () => Promise<void>;
  loadUserTickets: () => Promise<void>;
  loadAllUnclaimedWinningTickets: () => Promise<void>; // NEW: Load all unclaimed winners

  // Utilities
  calculateDiscount: (ticketCount: number) => Promise<number>;
  calculateTotalPrice: (ticketCount: number) => Promise<string>;
  getLoyaltyInfo: () => Promise<any>;
  getContractLimits: () => Promise<any>;
  checkTicketWinnings: (ticketNumbers: number[], lotteryId: number) => Promise<{
    isWinner: boolean;
    bracket: number;
    matchingDigits: number;
    prizeAmount: string;
  }>;
  getWinnersByTier: (drawId: number, tier: number) => Promise<{
    count: number;
    prizePerWinner: string;
    totalPrizePool: string;
  } | null>;
  getRewardsBreakdown: (lotteryId?: number) => Promise<{
    rewardsBreakdown: number[];
    usdtPerBracket: string[];
    countWinnersPerBracket: number[];
    prizePool: string;
  } | null>;

  // Loading/Error states
  loading: boolean;
  error: string | null;
  clearError: () => void;
}

const LotteryContext = createContext<UseLotteryReturn | null>(null);

interface LotteryProviderProps {
  children: ReactNode;
}

/**
 * Custom hook for lottery operations
 */
const useLotteryController = (): UseLotteryReturn => {
  const { account, isWalletConnected } = useWeb3();
  const { setJackpot, setTicketPrice, setUserTickets } = useAppStore();

  const [currentLotteryId, setCurrentLotteryId] = useState(0);
  const [ticketPrice, setLocalTicketPrice] = useState('5');
  const [jackpot, setLocalJackpot] = useState('0');
  const [timeUntilDraw, setTimeUntilDraw] = useState(0);
  const [isOpen, setIsOpen] = useState(false);
  const [lotteryStatus, setLotteryStatus] = useState(0); // 0=Pending, 1=Open, 2=Close, 3=Claimable
  const [winningNumbers, setWinningNumbers] = useState<number[] | null>(null);

  const [usdtBalance, setUsdtBalance] = useState('0');
  const [isApproved, setIsApproved] = useState(false);
  const [userTickets, setLocalUserTickets] = useState<LotteryTicket[]>([]);
  const [unclaimedWinningTickets, setUnclaimedWinningTickets] = useState<LotteryTicket[]>([]);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Clear error
  const clearError = useCallback(() => {
    setError(null);
  }, []);

  // Load basic lottery data
  const loadLotteryData = useCallback(async () => {
    try {
      const data = await getLotteryBasicData();

      if (data) {
        setCurrentLotteryId(data.currentLotteryId);
        setLocalTicketPrice(data.ticketPrice);
        setLocalJackpot(data.jackpot);
        setLotteryStatus(data.status); // Track status: 0=Pending, 1=Open, 2=Close, 3=Claimable

        // Update store
        setTicketPrice(data.ticketPrice);
        setJackpot(data.jackpot);

        logger.debug('Lottery data loaded', data);
      }

      // Get time until draw
      const timeRemaining = await getTimeUntilNextDraw();
      setTimeUntilDraw(timeRemaining);

      // Check if lottery is open
      const open = await isLotteryOpen();
      setIsOpen(open);

      // Winning numbers - only show for Claimable lotteries (status 3)
      const id = await getCurrentLotteryId();

      if (id > 0) {
        const lot = await viewLottery(id);

        const status = Number(lot?.status || 0);

        // Only try to get winning numbers if lottery is Claimable (status 3)
        if (status === 3 && lot && lot.finalNumber) {
          const finalNumber = Number(lot.finalNumber);

          // Validate finalNumber is in expected range (1000000-1999999) and > 0
          if (finalNumber > 0 && finalNumber >= 1000000 && finalNumber <= 1999999) {
            // Remove leading '1' and ensure 6 digits
            const finalStr = finalNumber.toString().substring(1).padStart(6, '0');
            const storedArr = finalStr.split('').map((d) => parseInt(d, 10));
            // IMPORTANT: Reverse to display (contract stores reversed, user sees original)
            const displayArr = [...storedArr].reverse();

            if (displayArr.length === 6 && displayArr.every(n => n >= 0 && n <= 9)) {
              setWinningNumbers((prev) => {
                if (prev && prev.length === displayArr.length && prev.every((val, idx) => val === displayArr[idx])) {
                  return prev;
                }
                return displayArr;
              });
            } else {
              logger.debug('Parsed numbers invalid:', displayArr);
            }
          } else {
          }
        } else {
        }
      } else {
        setWinningNumbers(null);
      }

    } catch (err) {
    }
  }, [setTicketPrice, setJackpot]);

  // Load user data
  const loadUserData = useCallback(async () => {
    if (!account) {
      return;
    }

    try {
      // Verificar que la red sea correcta antes de cargar datos
      // Esto evita errores repetitivos cuando la red no coincide
      if (typeof window !== 'undefined' && window.ethereum) {
        try {
          const { getBrowserProvider } = await import('../utils/ethers');
          const provider = await getBrowserProvider();
          if (provider) {
            const network = await provider.getNetwork();
            const currentChainId = Number(network.chainId);
            const { config } = await import('../config/environment');

            if (currentChainId !== config.chainId) {
              logger.debug('Network mismatch detected while loading user data. Continuing with RPC provider.', {
                expectedChainId: config.chainId,
                currentChainId
              });
            }
          } else {
            logger.debug('No browser provider, proceeding with RPC');
          }
        } catch (networkCheckError: any) {
          logger.debug('Could not verify network, proceeding anyway', networkCheckError);
        }
      }

      // Get USDT balance
      const balance = await getUsdtBalance(account);
      setUsdtBalance(balance);

      // Check if USDT is approved
      const allowance = await checkUsdtAllowance(account);
      const approved = parseFloat(allowance) >= 1000000; // 1M USDT
      setIsApproved(approved);

      logger.debug('User data loaded', {
        account,
        balance,
        allowance,
        approved,
      });

      // Log adicional en testnet
      if (typeof process !== 'undefined' && process.env?.REACT_APP_NETWORK === 'testnet') {
        logger.debug('User data loaded', {
          account,
          balance,
          allowance,
          approved,
        });
      }

    } catch (err: any) {
      // Si el error es de cambio de red, no loguear como error crítico
      if (err?.code === 'NETWORK_ERROR' || err?.shortMessage?.includes('network changed')) {
        logger.debug('Network changed during user data load - skipping', {
          error: err.shortMessage || err.message
        });
        return;
      }
      logger.error('Failed to load user data', err);
    }
  }, [account]);

  const fetchTicketsForLottery = useCallback(
    async (lotteryId: number, pageSize: number = 250) => {
      if (!account) return [];
      const aggregated: Array<{ id: number; number: number; claimed: boolean }> = [];
      let cursor = 0;
      let guard = 0;
      while (true) {
        const page = await viewUserInfoForLotteryId(account, lotteryId, cursor, pageSize);
        if (!page || page.ticketIds.length === 0) break;
        page.ticketIds.forEach((ticketId, idx) => {
          aggregated.push({
            id: Number(ticketId),
            number: page.ticketNumbers[idx],
            claimed: Boolean(page.ticketStatuses[idx]),
          });
        });
        const nextCursor = Number(page.nextCursor || 0);
        if (page.ticketIds.length < pageSize || nextCursor <= cursor) {
          break;
        }
        cursor = nextCursor;
        guard += 1;
        if (guard > 2000) {
          logger.warn('Aborting ticket pagination due to guard limit', { lotteryId });
          break;
        }
      }
      return aggregated;
    },
    [account]
  );

  // Load user tickets with winner verification
  const loadUserTickets = useCallback(async () => {
    if (!account) {
      setLocalUserTickets([]);
      return;
    }
    try {
      const currentId = await getCurrentLotteryId();
      if (currentId === 0) {
        setLocalUserTickets([]);
        setUserTickets([] as any);
        return;
      }

      // Get lottery data to check for winning numbers
      const lottery = await viewLottery(currentId);
      const lotteryStatus = lottery ? Number(lottery.status) : 0;
      const finalNumber = lottery?.finalNumber ? Number(lottery.finalNumber) : 0;
      const isClaimable = lotteryStatus === 3 && finalNumber > 0;

      // Parse winning number for display (reversed)
      let displayWinningDigits: number[] = [];
      if (isClaimable && finalNumber >= 1000000 && finalNumber <= 1999999) {
        const winningStr = finalNumber.toString().substring(1).padStart(6, '0');
        const storedWinningDigits = winningStr.split('').map((d) => parseInt(d, 10));
        displayWinningDigits = [...storedWinningDigits].reverse();
      }

      let tickets: LotteryTicket[] = [];
      const graphClient = getGraphClient();

      // Try Graph First for faster loading
      if (graphClient.isAvailable()) {
        try {
          const graphTickets = await graphClient.getUserTickets(account, currentId);
          if (graphTickets.length > 0) {
            tickets = graphTickets.map(t => {
              // Check if winner using modulo comparison on STORED numbers
              let isWinner = false;
              let matchingDigits = 0;
              let winningTier = 0;
              let prizeAmount = '0';

              if (isClaimable) {
                // Compare using modulo (like the contract does)
                for (let bracket = 0; bracket < 6; bracket++) {
                  const divisor = Math.pow(10, bracket + 1);
                  const winningLastDigits = finalNumber % divisor;
                  const ticketLastDigits = t.number % divisor;

                  if (winningLastDigits === ticketLastDigits) {
                    matchingDigits = bracket + 1;
                  } else {
                    break;
                  }
                }

                if (matchingDigits >= 1) {
                  winningTier = matchingDigits - 1; // Bracket 0-5
                  const prizeWei = lottery.usdtPerBracket?.[winningTier];
                  if (prizeWei) {
                    prizeAmount = ethers.formatUnits(prizeWei, 18);
                    isWinner = parseFloat(prizeAmount) > 0;
                  }
                }
              }

              return {
                id: String(t.id),
                numbers: t.displayNumbers,
                lotteryId: t.lotteryId,
                claimed: t.claimed,
                isWinner,
                winningTier: isWinner ? winningTier : undefined,
                prizeAmount: isWinner ? prizeAmount : undefined,
                matchingDigits: isClaimable ? matchingDigits : undefined,
                winningNumbers: isClaimable ? displayWinningDigits : undefined,
              } as LotteryTicket;
            });
            logger.debug('User tickets loaded from Graph', { count: tickets.length });
          }
        } catch (graphErr) {
          logger.warn('Graph query failed, falling back to RPC', { error: graphErr });
        }
      }

      // Fallback to RPC if Graph returned empty or failed
      if (tickets.length === 0) {
        const entries = await fetchTicketsForLottery(currentId);
        if (!entries.length) {
          setLocalUserTickets([]);
          setUserTickets([] as any);
          return;
        }

        tickets = entries.map(({ id, number, claimed }) => {
          const ticketNumber = Number(number);
          const numStr = String(number);
          const storedDigits = numStr.substring(1).padStart(6, '0').split('').map((d) => parseInt(d, 10));
          // IMPORTANT: Reverse to display (contract stores reversed, user sees original)
          const displayDigits = [...storedDigits].reverse();

          // Check if winner using modulo comparison on STORED numbers
          let isWinner = false;
          let matchingDigits = 0;
          let winningTier = 0;
          let prizeAmount = '0';

          if (isClaimable) {
            // Compare using modulo (like the contract does)
            for (let bracket = 0; bracket < 6; bracket++) {
              const divisor = Math.pow(10, bracket + 1);
              const winningLastDigits = finalNumber % divisor;
              const ticketLastDigits = ticketNumber % divisor;

              if (winningLastDigits === ticketLastDigits) {
                matchingDigits = bracket + 1;
              } else {
                break;
              }
            }

            if (matchingDigits >= 1) {
              winningTier = matchingDigits - 1; // Bracket 0-5
              const prizeWei = lottery.usdtPerBracket?.[winningTier];
              if (prizeWei) {
                prizeAmount = ethers.formatUnits(prizeWei, 18);
                isWinner = parseFloat(prizeAmount) > 0;
              }
            }
          }

          return {
            id: String(id),
            numbers: displayDigits,
            lotteryId: currentId,
            claimed,
            isWinner,
            winningTier: isWinner ? winningTier : undefined,
            prizeAmount: isWinner ? prizeAmount : undefined,
            matchingDigits: isClaimable ? matchingDigits : undefined,
            winningNumbers: isClaimable ? displayWinningDigits : undefined,
          } as LotteryTicket;
        });
        logger.debug('User tickets loaded from RPC fallback', { count: tickets.length });
      }

      setLocalUserTickets(tickets);
      setUserTickets(tickets as any);
      logger.debug('User tickets loaded', {
        account,
        count: tickets.length,
        winners: tickets.filter(t => t.isWinner).length,
        lotteryStatus,
        finalNumber: isClaimable ? finalNumber : 'N/A'
      });
    } catch (err) {
      logger.error('Failed to load user tickets', err);
    }
  }, [account, fetchTicketsForLottery, setUserTickets]);

  // Load ALL unclaimed winning tickets from ALL lotteries
  // Uses Graph first (no limit) with RPC fallback (50 round limit)
  const loadAllUnclaimedWinningTickets = useCallback(async () => {
    if (!account) {
      setUnclaimedWinningTickets([]);
      return;
    }

    try {
      const currentId = await getCurrentLotteryId();
      if (currentId === 0) {
        setUnclaimedWinningTickets([]);
        return;
      }

      let allUnclaimedWinners: LotteryTicket[] = [];
      const graphClient = getGraphClient();

      // Try Graph First - no limit on number of lotteries!
      if (graphClient.isAvailable()) {
        try {
          // Fetch up to 1000 unclaimed winning tickets via Graph (no 50-round limit)
          const graphTickets = await graphClient.getUnclaimedWinningTickets(account, 1000);

          if (graphTickets.length > 0) {
            // Need to get lottery data for each unique lottery to get prizes
            const uniqueLotteryIds = [...new Set(graphTickets.map(t => t.lotteryId))];
            const lotteryDataMap: Map<number, any> = new Map();

            for (const lotteryId of uniqueLotteryIds) {
              const lottery = await viewLottery(lotteryId);
              if (lottery) {
                lotteryDataMap.set(lotteryId, lottery);
              }
            }

            allUnclaimedWinners = graphTickets
              .filter(t => !t.claimed)
              .map(t => {
                const lottery = lotteryDataMap.get(t.lotteryId);
                if (!lottery) return null;

                const finalNumber = Number(lottery.finalNumber);
                const winningStr = finalNumber.toString().substring(1).padStart(6, '0');
                const storedWinningDigits = winningStr.split('').map((d: string) => parseInt(d, 10));
                const displayWinningDigits = [...storedWinningDigits].reverse();
                const drawDate = new Date(Number(lottery.endTime) * 1000).toLocaleDateString();

                // Calculate matching digits
                let matchingDigits = 0;
                for (let bracket = 0; bracket < 6; bracket++) {
                  const divisor = Math.pow(10, bracket + 1);
                  const winningLastDigits = finalNumber % divisor;
                  const ticketLastDigits = t.number % divisor;

                  if (winningLastDigits === ticketLastDigits) {
                    matchingDigits = bracket + 1;
                  } else {
                    break;
                  }
                }

                if (matchingDigits < 1) return null;

                const bracket = matchingDigits - 1;
                const prizeAmountWei = lottery.usdtPerBracket[bracket];
                const prizeAmount = ethers.formatUnits(prizeAmountWei || 0, 18);
                const hasPrize = parseFloat(prizeAmount) > 0;

                if (!hasPrize) return null;

                return {
                  id: String(t.id),
                  numbers: t.displayNumbers,
                  lotteryId: t.lotteryId,
                  claimed: false,
                  isWinner: true,
                  winningTier: bracket,
                  prizeAmount,
                  matchingDigits,
                  winningNumbers: displayWinningDigits,
                  drawDate,
                } as LotteryTicket;
              })
              .filter((t): t is LotteryTicket => t !== null);

            logger.info('Unclaimed winning tickets loaded from Graph', {
              account,
              count: allUnclaimedWinners.length,
              lotteries: [...new Set(allUnclaimedWinners.map(t => t.lotteryId))]
            });
          }
        } catch (graphErr) {
          logger.warn('Graph query for unclaimed tickets failed, falling back to RPC', { error: graphErr });
        }
      }

      // Fallback to RPC if Graph returned empty or failed
      // WARNING: This has a 50-round limit!
      if (allUnclaimedWinners.length === 0) {
        const startId = Math.max(1, currentId - MAX_UNCLAIMED_LOOKBACK + 1);

        if (currentId > MAX_UNCLAIMED_LOOKBACK) {
          logger.warn(`RPC fallback: Only checking last ${MAX_UNCLAIMED_LOOKBACK} lotteries. Configure Graph endpoint for full history.`);
        }

        for (let lotteryId = startId; lotteryId <= currentId; lotteryId++) {
          try {
            // Get lottery data to check if it's claimable
            const lottery = await viewLottery(lotteryId);
            if (!lottery || Number(lottery.status) !== 3) {
              // Skip if not Claimable
              continue;
            }

            const ticketEntries = await fetchTicketsForLottery(lotteryId);
            if (!ticketEntries.length) {
              continue;
            }

            // Parse winning number - keep the full number for contract comparison
            const finalNumber = Number(lottery.finalNumber);
            const winningStr = finalNumber.toString().substring(1).padStart(6, '0');
            const storedWinningDigits = winningStr.split('').map((d) => parseInt(d, 10));
            // IMPORTANT: Reverse for display (user sees original order)
            const displayWinningDigits = [...storedWinningDigits].reverse();

            // Parse draw date
            const drawDate = new Date(Number(lottery.endTime) * 1000).toLocaleDateString();

            // Check each ticket
            for (let idx = 0; idx < ticketEntries.length; idx++) {
              const entry = ticketEntries[idx];
              const ticketId = entry.id;
              const claimed = entry.claimed;
              // Skip if already claimed
              if (claimed) continue;

              const ticketNumber = Number(entry.number);
              const numStr = String(entry.number);
              const storedDigits = numStr.substring(1).padStart(6, '0').split('').map((d) => parseInt(d, 10));
              // IMPORTANT: Reverse for display (user sees original order)
              const displayDigits = [...storedDigits].reverse();

              // Contract comparison uses modulo on stored numbers (last digits = first visual digits)
              // This is correct because we store reversed, so % 10 gets the first visual digit
              let matchingDigits = 0;
              for (let bracket = 0; bracket < 6; bracket++) {
                const divisor = Math.pow(10, bracket + 1);
                const winningLastDigits = finalNumber % divisor;
                const ticketLastDigits = ticketNumber % divisor;

                if (winningLastDigits === ticketLastDigits) {
                  matchingDigits = bracket + 1; // 1 match = bracket 0, 2 matches = bracket 1, etc.
                } else {
                  break;
                }
              }

              // Only add if winner (1+ matches)
              if (matchingDigits >= 1) {
                const bracket = matchingDigits - 1; // 0-5 (bracket 0 = 1 match)
                const prizeAmountWei = lottery.usdtPerBracket[bracket];

                // Only add if there's actually a prize for this bracket
                const prizeAmount = ethers.formatUnits(prizeAmountWei || 0, 18);
                const hasPrize = parseFloat(prizeAmount) > 0;

                // Only add tickets that actually have a prize to claim
                if (hasPrize) {
                  allUnclaimedWinners.push({
                    id: String(ticketId),
                    numbers: displayDigits, // User sees original order
                    lotteryId,
                    claimed: false,
                    isWinner: true,
                    winningTier: bracket,
                    prizeAmount,
                    matchingDigits,
                    winningNumbers: displayWinningDigits, // User sees original order
                    drawDate,
                  });
                }
              }
            }
          } catch (err) {
            logger.error(`Failed to load tickets for lottery ${lotteryId}`, err);
            // Continue with next lottery
          }
        }
        logger.info('Unclaimed winning tickets loaded from RPC fallback', { count: allUnclaimedWinners.length });
      }

      setUnclaimedWinningTickets(allUnclaimedWinners);
      logger.info('Unclaimed winning tickets loaded', {
        account,
        count: allUnclaimedWinners.length,
        lotteries: [...new Set(allUnclaimedWinners.map(t => t.lotteryId))]
      });
    } catch (err) {
      logger.error('Failed to load unclaimed winning tickets', err);
      setUnclaimedWinningTickets([]);
    }
  }, [account, fetchTicketsForLottery]);

  // Refresh all data
  const refreshData = useCallback(async () => {
    setLoading(true);
    try {
      await Promise.all([
        loadLotteryData(),
        loadUserData(),
        loadUserTickets(),
        loadAllUnclaimedWinningTickets(),
      ]);
    } catch (err) {
      logger.error('Failed to refresh data', err);
    } finally {
      setLoading(false);
    }
  }, [loadLotteryData, loadUserData, loadUserTickets, loadAllUnclaimedWinningTickets]);

  // Claim multiple prizes at once
  const claimMultiplePrizes = useCallback(async (tickets: LotteryTicket[]): Promise<string> => {
    if (!account) {
      throw new Error('Please connect your wallet');
    }

    if (tickets.length === 0) {
      throw new Error('No tickets to claim');
    }

    try {
      setLoading(true);
      setError(null);

      // Group tickets by lottery ID
      const ticketsByLottery: { [lotteryId: number]: LotteryTicket[] } = {};
      tickets.forEach(ticket => {
        if (!ticketsByLottery[ticket.lotteryId]) {
          ticketsByLottery[ticket.lotteryId] = [];
        }
        ticketsByLottery[ticket.lotteryId].push(ticket);
      });

      // Claim tickets for each lottery
      const txHashes: string[] = [];
      for (const [lotteryIdStr, lotteryTickets] of Object.entries(ticketsByLottery)) {
        const lotteryId = parseInt(lotteryIdStr);
        const ticketIds = lotteryTickets.map(t => Number(t.id));
        const brackets = lotteryTickets.map(t => Number(t.winningTier || 0));

        logger.info('Claiming prizes for lottery', { lotteryId, ticketIds, brackets });

        const txHash = await claimTicketsContract(lotteryId, ticketIds, brackets);
        txHashes.push(txHash);
      }

      // Track claims
      const totalAmount = tickets.reduce((sum, t) => sum + parseFloat(t.prizeAmount || '0'), 0);
      trackPrizeClaim(tickets.map(t => t.id).join(','), totalAmount.toFixed(2));

      // Refresh data - manually call the individual load functions
      await Promise.all([
        loadLotteryData(),
        loadUserData(),
        loadUserTickets(),
        loadAllUnclaimedWinningTickets(),
      ]);

      logger.info('All prizes claimed successfully', { txHashes, count: tickets.length });

      return txHashes.join(', ');
    } catch (err: any) {
      const userMessage = getUserFriendlyError(err);
      logger.error('Failed to claim multiple prizes', err);
      setError(userMessage);
      trackError('claim_multiple_prizes', userMessage);
      throw err;
    } finally {
      setLoading(false);
    }
  }, [account, loadLotteryData, loadUserData, loadUserTickets, loadAllUnclaimedWinningTickets]);


  // Initial load
  useEffect(() => {
    loadLotteryData();
  }, [loadLotteryData]);

  // Auto-refresh lottery data every 30 seconds
  useEffect(() => {
    const refreshInterval = setInterval(() => {
      logger.debug('Auto-refreshing lottery data...');
      loadLotteryData();
    }, 30000); // 30 seconds

    return () => clearInterval(refreshInterval);
  }, [loadLotteryData]);

  // Load user data when connected
  useEffect(() => {
    if (isWalletConnected && account) {
      // Agregar pequeño delay para evitar llamadas repetitivas durante cambios de red
      const timeoutId = setTimeout(() => {
        loadUserData();
        loadUserTickets();
      }, 500);

      return () => clearTimeout(timeoutId);
    }
  }, [isWalletConnected, account, loadUserData, loadUserTickets]);

  // Update time countdown
  useEffect(() => {
    if (timeUntilDraw <= 0) return;

    const interval = setInterval(() => {
      setTimeUntilDraw((prev) => Math.max(0, prev - 1));
    }, 1000);

    return () => clearInterval(interval);
  }, [timeUntilDraw]);

  // Buy single ticket
  const buyTicket = useCallback(async (numbers: number[]): Promise<string> => {
    if (!account) {
      throw new Error('Please connect your wallet');
    }

    if (numbers.length !== 6) {
      throw new Error('You must select exactly 6 numbers');
    }

    try {
      setLoading(true);
      setError(null);

      logger.info('Buying ticket', { numbers });

      // Verificar allowance antes de comprar (la función buyTicketsContract ahora lo hace automáticamente)
      // pero también podemos verificar aquí para mostrar mejor feedback al usuario
      const { checkUsdtAllowance } = await import('../utils/contractHelpers');
      const allowance = await checkUsdtAllowance(account);
      const allowanceNum = parseFloat(allowance);
      const ticketPriceNum = parseFloat(ticketPrice || '5');

      if (allowanceNum < ticketPriceNum) {
        logger.info('Insufficient allowance detected, buyTicketsContract will request approval automatically');
      }

      // IMPORTANT: Reverse numbers before sending to contract (like PancakeSwap)
      // User sees [9,1,3,6,6,2] -> stored as 1266319 -> contract's % 10 = 9 (first digit user sees)
      const reversedNumbers = [...numbers].reverse();
      const ticketNum = parseInt(`1${reversedNumbers.join('')}`, 10);
      logger.debug('Ticket number conversion', {
        userSelected: numbers,
        reversed: reversedNumbers,
        stored: ticketNum
      });
      const txHash = await buyTicketsContract([ticketNum]);

      // Track purchase
      trackTicketPurchase(1, ticketPrice);

      // Refresh data
      await refreshData();

      logger.info('Ticket purchased successfully', { txHash });

      return txHash;

    } catch (err: any) {
      const userMessage = getUserFriendlyError(err);
      logger.error('Failed to buy ticket', err);
      setError(userMessage);
      trackError('buy_ticket', userMessage);
      throw err;
    } finally {
      setLoading(false);
    }
  }, [account, ticketPrice, refreshData]);

  // Buy multiple tickets
  const buyMultipleTickets = useCallback(async (numbersArrays: number[][]): Promise<string> => {
    if (!account) {
      throw new Error('Please connect your wallet');
    }

    if (numbersArrays.length === 0) {
      throw new Error('No hay tickets para comprar');
    }

    try {
      setLoading(true);
      setError(null);

      logger.info('Buying multiple tickets', { count: numbersArrays.length });
      const totalPrice = (parseFloat(ticketPrice) * numbersArrays.length).toFixed(2);
      // IMPORTANT: Reverse numbers before sending to contract (like PancakeSwap)
      const payload = numbersArrays.map(arr => {
        const reversed = [...arr].reverse();
        return parseInt(`1${reversed.join('')}`, 10);
      });
      logger.debug('Multiple tickets conversion', {
        original: numbersArrays,
        payload
      });
      const txHash = await buyTicketsContract(payload);

      // Track purchase
      trackTicketPurchase(numbersArrays.length, totalPrice);

      // Refresh data
      await refreshData();

      logger.info('Tickets purchased successfully', {
        txHash,
        count: numbersArrays.length,
      });

      return txHash;

    } catch (err: any) {
      const userMessage = getUserFriendlyError(err);
      logger.error('Failed to buy multiple tickets', err);
      setError(userMessage);
      trackError('buy_multiple_tickets', userMessage);
      throw err;
    } finally {
      setLoading(false);
    }
  }, [account, ticketPrice, refreshData]);

  // Compra aleatoria no soportada (UI eliminada)

  // Claim prize
  const claimPrize = useCallback(async (ticketId: string | number, bracket?: number): Promise<string> => {
    if (!account) {
      throw new Error('Please connect your wallet');
    }

    try {
      setLoading(true);
      setError(null);

      const id = typeof ticketId === 'string' ? parseInt(ticketId) : ticketId;
      const currentId = await getCurrentLotteryId();
      if (currentId === 0) throw new Error('No active lottery');
      // Determine bracket if not provided
      let finalBracket = bracket ?? 0;
      if (finalBracket === undefined || finalBracket === null) {
        const t = userTickets.find(t => String(t.id) === String(id));
        if (t && typeof t.winningTier === 'number') finalBracket = t.winningTier;
      }
      logger.info('Claiming prize', { ticketId: id, lotteryId: currentId, bracket: finalBracket });
      const txHash = await claimTicketsContract(currentId, [Number(id)], [Number(finalBracket || 0)]);

      // Track claim
      trackPrizeClaim(String(ticketId), '0'); // Amount would need to be calculated

      // Refresh data
      await refreshData();

      logger.info('Prize claimed successfully', { txHash });

      return txHash;

    } catch (err: any) {
      const userMessage = getUserFriendlyError(err);
      logger.error('Failed to claim prize', err);
      setError(userMessage);
      trackError('claim_prize', userMessage);
      throw err;
    } finally {
      setLoading(false);
    }
  }, [account, refreshData]);

  // Approve USDT spending
  const approveUsdtSpending = useCallback(async (amount?: string): Promise<string> => {
    if (!account) {
      throw new Error('Please connect your wallet');
    }

    try {
      setLoading(true);
      setError(null);

      const defaultAmount =
        (config.app?.ticketPrice || 5) * (config.app?.maxTicketsPerPurchase || 10);
      const approvalAmount = amount || defaultAmount.toString();

      logger.info('Approving USDT spending', { amount: approvalAmount });

      const txHash = await approveUsdtSpendingContract(approvalAmount);

      // Refresh approval status
      await loadUserData();

      logger.info('USDT spending approved', { txHash });

      return txHash;

    } catch (err: any) {
      const userMessage = getUserFriendlyError(err);
      logger.error('Failed to approve USDT', err);
      setError(userMessage);
      trackError('approve_usdt', userMessage);
      throw err;
    } finally {
      setLoading(false);
    }
  }, [account, loadUserData]);

  /**
   * Calculate real discount percentage from contract
   * Uses the contract's formula to calculate the actual discount
   * @param ticketCount - Number of tickets
   * @returns Discount percentage (e.g., 3.33 for 3.33%)
   */
  const calculateDiscount = useCallback(async (ticketCount: number): Promise<number> => {
    if (ticketCount <= 1) return 0;

    try {
      // Use the real contract calculation
      const discountPercent = await calculateRealDiscount(ticketCount, ticketPrice);
      return discountPercent;
    } catch (error) {
      logger.error('Failed to calculate discount', error);
      return 0;
    }
  }, [ticketPrice]);

  /**
   * Calculate real total price from contract
   * Queries the contract's calculateTotalPriceForBulkTickets to get exact price
   * @param ticketCount - Number of tickets
   * @returns Total price in USDT (string)
   */
  const calculateTotalPrice = useCallback(async (ticketCount: number): Promise<string> => {
    try {
      // Use the real contract calculation
      const totalPrice = await calculateRealTotalPrice(ticketCount);
      return parseFloat(totalPrice).toFixed(2);
    } catch (error) {
      logger.error('Failed to calculate total price', error);
      // Fallback to simple multiplication if contract call fails
      return (parseFloat(ticketPrice) * ticketCount).toFixed(2);
    }
  }, [ticketPrice]);

  // Get loyalty info (placeholder)
  const getLoyaltyInfo = useCallback(async () => {
    return {
      tier: 'BRONZE',
      totalTickets: userTickets.length,
      benefits: [],
    };
  }, [userTickets]);

  /**
   * Get real contract limits from blockchain
   * Queries the actual values from the deployed contract
   * @returns Contract limits object
   */
  const getContractLimits = useCallback(async () => {
    try {
      const lottery = getLotteryContract();

      // Get real values from contract
      const maxTickets = await lottery.maxNumberTicketsPerBuyOrClaim();
      const priceTicketInUsdt = await lottery.PriceTicketInUsdt();
      const minDiscountDivisor = await lottery.MIN_DISCOUNT_DIVISOR();

      const priceFormatted = ethers.formatUnits(priceTicketInUsdt, 18);

      logger.debug('Contract limits fetched', {
        maxTickets: Number(maxTickets),
        priceTicket: priceFormatted,
        minDiscountDivisor: Number(minDiscountDivisor),
      });

      return {
        maxTicketsPerPurchase: Number(maxTickets),
        ticketPrice: parseFloat(priceFormatted),
        minDiscountDivisor: Number(minDiscountDivisor),
      };
    } catch (error) {
      logger.error('Failed to get contract limits', error);
      // Return fallback values
      return {
        maxTicketsPerPurchase: 100,
        ticketPrice: 5,
        minDiscountDivisor: 300,
      };
    }
  }, []);

  // Check if a ticket is a winner and calculate bracket
  // ticketNumbers = what user sees (display order)
  // We reverse to get stored order, then compare using modulo
  const checkTicketWinnings = useCallback(async (
    ticketNumbers: number[],
    lotteryId: number
  ): Promise<{
    isWinner: boolean;
    bracket: number;
    matchingDigits: number;
    prizeAmount: string;
  }> => {
    try {
      // Get lottery info to get winning numbers
      const lottery = await viewLottery(lotteryId);

      if (!lottery || !lottery.finalNumber) {
        return { isWinner: false, bracket: 0, matchingDigits: 0, prizeAmount: '0' };
      }

      const winningNumber = Number(lottery.finalNumber);

      // IMPORTANT: ticketNumbers is in display order, reverse to get stored order
      const reversedTicketNumbers = [...ticketNumbers].reverse();
      const ticketNumber = parseInt(`1${reversedTicketNumbers.join('')}`, 10);

      // Parse winning number to array for display (reversed)
      const winningStr = winningNumber.toString().substring(1);
      const storedWinningDigits = winningStr.split('').map(d => parseInt(d, 10));
      const displayWinningDigits = [...storedWinningDigits].reverse();

      // Contract comparison: modulo takes last digits of stored number
      // Since stored is reversed, % 10 = first digit user sees
      let matchingDigits = 0;
      for (let bracket = 0; bracket < 6; bracket++) {
        const divisor = Math.pow(10, bracket + 1);
        const winningLastDigits = winningNumber % divisor;
        const ticketLastDigits = ticketNumber % divisor;

        if (winningLastDigits === ticketLastDigits) {
          matchingDigits = bracket + 1;
        } else {
          break;
        }
      }

      // Determine bracket (0-5)
      const bracket = matchingDigits > 0 ? matchingDigits - 1 : 0;
      const isWinner = matchingDigits >= 1;

      // Get prize amount
      let prizeAmount = '0';
      if (isWinner && lottery.usdtPerBracket && lottery.usdtPerBracket[bracket]) {
        prizeAmount = ethers.formatUnits(lottery.usdtPerBracket[bracket], 18);
      }

      logger.debug('Ticket winnings checked', {
        ticketNumbers,
        reversedTicketNumbers,
        ticketNumber,
        winningNumber,
        displayWinningDigits,
        matchingDigits,
        bracket,
        isWinner,
        prizeAmount,
      });

      return {
        isWinner,
        bracket,
        matchingDigits,
        prizeAmount,
      };
    } catch (error) {
      logger.error('Failed to check ticket winnings', error);
      return { isWinner: false, bracket: 0, matchingDigits: 0, prizeAmount: '0' };
    }
  }, []);

  /**
   * Get winners by tier for a specific draw
   * Uses the contract's countWinnersPerBracket to get real winner count
   * Note: Contract doesn't expose individual winner addresses, only counts
   * 
   * @param drawId - Lottery ID
   * @param tier - Bracket/tier (1-5, where 1=2 matches, 5=6 matches)
   * @returns Array of winner info (count only, addresses not available from contract)
   */
  const getWinnersByTier = useCallback(async (drawId: number, tier: number): Promise<{
    count: number;
    prizePerWinner: string;
    totalPrizePool: string;
  } | null> => {
    try {
      logger.debug('Getting winners info by tier', { drawId, tier });

      // Validate tier (brackets are 0-5, but 0 doesn't win)
      if (tier < 1 || tier > 5) {
        logger.warn('Invalid tier', { tier });
        return null;
      }

      // Get lottery data
      const lottery = await viewLottery(drawId);

      if (!lottery || !lottery.finalNumber) {
        logger.warn('No lottery data or final number', { drawId });
        return null;
      }

      // Get winner count from contract
      const winnerCount = Number(lottery.countWinnersPerBracket[tier]);

      // Get prize per winner
      const prizePerWinnerWei = lottery.usdtPerBracket[tier];
      const prizePerWinner = ethers.formatUnits(prizePerWinnerWei, 18);

      // Calculate total prize pool for this tier
      const totalPrizePool = (parseFloat(prizePerWinner) * winnerCount).toFixed(2);

      logger.info('Winners info by tier retrieved', {
        drawId,
        tier,
        winnerCount,
        prizePerWinner,
        totalPrizePool,
      });

      return {
        count: winnerCount,
        prizePerWinner,
        totalPrizePool,
      };
    } catch (error) {
      logger.error('Failed to get winners by tier', { drawId, tier, error });
      return null;
    }
  }, []);

  /**
   * Get rewards breakdown for a specific lottery
   * Returns detailed information about prize distribution
   * @param lotteryId - Optional lottery ID, defaults to current
   * @returns Rewards breakdown data or null if not available
   */
  const getRewardsBreakdown = useCallback(async (lotteryId?: number): Promise<{
    rewardsBreakdown: number[];
    usdtPerBracket: string[];
    countWinnersPerBracket: number[];
    prizePool: string;
  } | null> => {
    try {
      const targetId = lotteryId || currentLotteryId;

      if (targetId === 0) {
        logger.warn('No lottery ID available for rewards breakdown');
        return null;
      }

      const lottery = await viewLottery(targetId);

      if (!lottery) {
        logger.warn('No lottery data available', { lotteryId: targetId });
        return null;
      }

      const rewardsBreakdown = (lottery.rewardsBreakdown || []).map((r: any) => Number(r));
      const usdtPerBracket = (lottery.usdtPerBracket || []).map((u: any) =>
        ethers.formatUnits(u || 0, 18)
      );
      const countWinnersPerBracket = (lottery.countWinnersPerBracket || []).map((c: any) => Number(c));
      const prizePool = ethers.formatUnits(lottery.amountCollectedInUsdt || 0, 18);

      logger.debug('Rewards breakdown fetched', {
        lotteryId: targetId,
        rewardsBreakdown,
        prizePool,
      });

      return {
        rewardsBreakdown,
        usdtPerBracket,
        countWinnersPerBracket,
        prizePool,
      };
    } catch (error) {
      logger.error('Failed to get rewards breakdown', { lotteryId, error });
      return null;
    }
  }, [currentLotteryId]);

  return {
    // Lottery state
    currentLotteryId,
    ticketPrice,
    jackpot,
    timeUntilDraw,
    isOpen,
    lotteryStatus,
    winningNumbers,

    // User state
    usdtBalance,
    isApproved,
    userTickets,
    unclaimedWinningTickets,

    // Actions
    buyTicket,
    buyMultipleTickets,
    claimPrize,
    claimMultiplePrizes,
    approveUsdtSpending,
    refreshData,
    loadUserTickets,
    loadAllUnclaimedWinningTickets,

    // Utilities
    calculateDiscount,
    calculateTotalPrice,
    getLoyaltyInfo,
    getContractLimits,
    checkTicketWinnings,
    getWinnersByTier,
    getRewardsBreakdown,

    // Loading/Error states
    loading,
    error,
    clearError,
  };
};

export const LotteryProvider: React.FC<LotteryProviderProps> = ({ children }) => {
  const lottery = useLotteryController();
  return React.createElement(LotteryContext.Provider, { value: lottery }, children);
};

export const useLottery = (): UseLotteryReturn => {
  const context = useContext(LotteryContext);
  if (!context) {
    throw new Error('useLottery debe usarse dentro de LotteryProvider');
  }
  return context;
};

export default useLottery;

