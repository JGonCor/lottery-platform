/**
 * Contract Reader Simple
 * Simple utilities for reading contract data without hooks
 */

import {
  getCurrentLotteryId,
  viewLottery,
  getUsdtBalance,
  checkUsdtAllowance,
} from './contractHelpers';
import { config } from '../config/environment';
import logger from './logger';
import { ethers } from './ethers';

/**
 * Get basic lottery data
 */
export const getLotteryBasicData = async (): Promise<{
  currentLotteryId: number;
  ticketPrice: string;
  jackpot: string;
  endTime: number;
  status: number;
} | null> => {
  try {
    const lotteryId = await getCurrentLotteryId();
    if (lotteryId === 0) {
      return {
        currentLotteryId: 0,
        ticketPrice: config.app.ticketPrice.toString(),
        jackpot: '0',
        endTime: 0,
        status: 0,
      };
    }
    const lot: any = await viewLottery(lotteryId);
    if (!lot) return null;
    const ticketPrice = ethers.formatUnits(lot.priceTicketInUsdt || lot.PriceTicketInUsdt || 0, 18);
    const jackpot = ethers.formatUnits(lot.amountCollectedInUsdt || 0, 18);
    const endTime = Number(lot.endTime || 0);
    const status = Number(lot.status || 0);
    return { currentLotteryId: lotteryId, ticketPrice, jackpot, endTime, status };
  } catch (error) {
    logger.error('Failed to get lottery basic data', error);
    return null;
  }
};

/**
 * Get user lottery info
 */
export const getUserLotteryInfo = async (
  userAddress: string
): Promise<{
  usdtBalance: string;
  isApproved: boolean;
  allowance: string;
} | null> => {
  try {
    const [usdtBalance, allowance] = await Promise.all([
      getUsdtBalance(userAddress),
      checkUsdtAllowance(userAddress),
    ]);
    
    // Consider approved if allowance is >= 1000000 USDT (enough for many tickets)
    const isApproved = parseFloat(allowance) >= 1000000;
    
    logger.debug('User lottery info fetched', {
      userAddress,
      usdtBalance,
      allowance,
      isApproved,
    });
    
    return {
      usdtBalance,
      isApproved,
      allowance,
    };
  } catch (error) {
    logger.error('Failed to get user lottery info', error);
    return null;
  }
};

/**
 * Check if lottery is open
 */
export const isLotteryOpen = async (): Promise<boolean> => {
  try {
    const lotteryId = await getCurrentLotteryId();
    if (lotteryId === 0) return false;
    const lot: any = await viewLottery(lotteryId);
    if (!lot) return false;
    const status = Number(lot.status || 0);
    const endTime = Number(lot.endTime || 0);
    const now = Math.floor(Date.now() / 1000);
    return status === 1 && now < endTime; // 1 = Open
  } catch (error) {
    logger.error('Failed to check if lottery is open', error);
    return false;
  }
};

/**
 * Get time until next draw
 */
export const getTimeUntilNextDraw = async (): Promise<number> => {
  try {
    const lotteryId = await getCurrentLotteryId();
    if (lotteryId === 0) return 0;
    const lot: any = await viewLottery(lotteryId);
    if (!lot) return 0;
    const endTime = Number(lot.endTime || 0);
    const now = Math.floor(Date.now() / 1000);
    return Math.max(0, endTime - now);
  } catch (error) {
    logger.error('Failed to get time until next draw', error);
    return 0;
  }
};

/**
 * Get lottery winning numbers
 */
export const getLotteryWinningNumbers = async (lotteryId: number): Promise<number | null> => {
  try {
    const lot: any = await viewLottery(lotteryId);
    if (!lot) return null;
    const finalNumber = Number(lot.finalNumber || 0);
    return finalNumber;
  } catch (error) {
    logger.error('Failed to get lottery winning numbers', error);
    return null;
  }
};

/**
 * Get lottery rewards breakdown
 */
export const getLotteryRewardsBreakdown = async (lotteryId: number): Promise<{
  rewardsBreakdown: number[];
  usdtPerBracket: string[];
  countWinnersPerBracket: number[];
} | null> => {
  try {
    const lot: any = await viewLottery(lotteryId);
    if (!lot) return null;
    const rewardsBreakdown = (lot.rewardsBreakdown || []).map((r: any) => Number(r));
    const usdtPerBracket = (lot.usdtPerBracket || []).map((u: any) => ethers.formatUnits(u || 0, 18));
    const countWinnersPerBracket = (lot.countWinnersPerBracket || []).map((c: any) => Number(c));
    return { rewardsBreakdown, usdtPerBracket, countWinnersPerBracket };
  } catch (error) {
    logger.error('Failed to get lottery rewards breakdown', error);
    return null;
  }
};

/**
 * Check if user has approved USDT
 */
export const checkIfUserHasApprovedUsdt = async (userAddress: string): Promise<boolean> => {
  try {
    const allowance = await checkUsdtAllowance(userAddress);
    const hasApproved = parseFloat(allowance) >= 1000000; // 1M USDT allowance
    
    logger.debug('User USDT approval checked', {
      userAddress,
      allowance,
      hasApproved,
    });
    
    return hasApproved;
  } catch (error) {
    logger.error('Failed to check user USDT approval', error);
    return false;
  }
};

/**
 * Get ticket price
 */
export const getTicketPrice = async (): Promise<string> => {
  try {
    const lotteryId = await getCurrentLotteryId();
    if (lotteryId === 0) return config.app.ticketPrice.toString();
    const lot: any = await viewLottery(lotteryId);
    if (!lot) return config.app.ticketPrice.toString();
    return ethers.formatUnits(lot.priceTicketInUsdt || lot.PriceTicketInUsdt || 0, 18);
  } catch (error) {
    logger.error('Failed to get ticket price', error);
    return config.app.ticketPrice.toString();
  }
};

/**
 * Get current jackpot amount
 */
export const getCurrentJackpot = async (): Promise<string> => {
  try {
    const lotteryId = await getCurrentLotteryId();
    if (lotteryId === 0) return '0';
    const lot: any = await viewLottery(lotteryId);
    if (!lot) return '0';
    return ethers.formatUnits(lot.amountCollectedInUsdt || 0, 18);
  } catch (error) {
    logger.error('Failed to get current jackpot', error);
    return '0';
  }
};

// Export all functions
export default {
  getLotteryBasicData,
  getUserLotteryInfo,
  isLotteryOpen,
  getTimeUntilNextDraw,
  getLotteryWinningNumbers,
  getLotteryRewardsBreakdown,
  checkIfUserHasApprovedUsdt,
  getTicketPrice,
  getCurrentJackpot,
};

