/**
 * Winners Data Service
 * Servicio para obtener y gestionar datos de ganadores
 * 
 * Ahora usa GraphQL (The Graph) con fallback a consultas directas al contrato.
 */

import { Contract } from 'ethers';
import { config, isDevelopment } from '../config/environment';
import { ethers } from './ethers';
import logger from './logger';
import NexusLotteryABI from '../contracts/NexusLotteryABI.json';
import { getGraphClient } from '../graphql/client';
import { parseWinningNumber, calculateMatchingDigits, getBracketFromMatches } from './ticketNumbers';

export interface WinnerData {
  drawId: number;
  date: string;
  winningNumbers: number[];
  prizePool: {
    tokenAmount: string;
    usdValue: string;
  };
  matches: Array<{
    type: string;
    prize: string;
    usdValue: string;
    prizePerTicket: string;
    winners: number;
  }>;
  totalPlayers: number;
  isLatest?: boolean;
  blockNumber?: number;
}

/**
 * Obtiene datos de ganadores - primero intenta GraphQL, fallback a contrato
 */
export const getWinnersData = async (limit: number = 10): Promise<{ rounds: WinnerData[]; error?: string }> => {
  // Intentar usar GraphQL primero si está habilitado
  if (config.graphql?.enabled) {
    try {
      const graphResult = await getWinnersDataFromGraph(limit);
      if (graphResult.rounds.length > 0) {
        return graphResult;
      }
      logger.debug('GraphQL returned empty, falling back to contract');
    } catch (error) {
      logger.warn('GraphQL query failed, falling back to contract', { error });
    }
  }

  // Fallback a consulta directa al contrato
  return getWinnersDataFromContract(limit);
};

/**
 * Obtiene datos de ganadores desde The Graph
 */
const getWinnersDataFromGraph = async (limit: number): Promise<{ rounds: WinnerData[]; error?: string }> => {
  try {
    const graphClient = getGraphClient();
    const winnersData = await graphClient.getWinnersData(limit);

    if (!winnersData || winnersData.length === 0) {
      return { rounds: [], error: 'No completed draws found via GraphQL' };
    }

    const rounds: WinnerData[] = winnersData.map((data, index) => ({
      drawId: data.drawId,
      date: data.date.toLocaleString(),
      winningNumbers: data.winningNumbers,
      prizePool: {
        tokenAmount: `${data.prizePool.toFixed(2)} USDT`,
        usdValue: `$${data.prizePool.toFixed(2)}`,
      },
      matches: data.brackets.map(bracket => ({
        type: `${bracket.tier} ${bracket.tier === 1 ? 'number' : 'numbers'}`,
        prize: `${bracket.totalPrize.toFixed(2)} USDT`,
        usdValue: `$${bracket.totalPrize.toFixed(2)}`,
        prizePerTicket: bracket.prizePerWinner.toFixed(2),
        winners: bracket.winners,
      })),
      totalPlayers: data.totalTickets,
      isLatest: index === 0,
    }));

    logger.info('Winners data fetched from GraphQL', { count: rounds.length });
    return { rounds };

  } catch (error) {
    logger.error('Failed to fetch winners from GraphQL', error);
    throw error;
  }
};

/**
 * Obtiene datos de ganadores desde el contrato (fallback)
 */
const getWinnersDataFromContract = async (limit: number): Promise<{ rounds: WinnerData[]; error?: string }> => {
  try {
    logger.info('Fetching winners data from contract', { limit });

    const rpcUrl = config.chainId === 56
      ? config.rpc.mainnet
      : config.rpc.testnet;

    const provider = new ethers.JsonRpcProvider(rpcUrl, {
      chainId: config.chainId,
      name: config.chainId === 97 ? 'BSC Testnet' : 'BSC Mainnet'
    });

    const lotteryContract = new Contract(
      config.contracts.lottery,
      (NexusLotteryABI as any).abi || NexusLotteryABI,
      provider
    );

    const currentRoundId = await (lotteryContract as any).currentLotteryId();
    const currentRound = Number(currentRoundId);

    if (isDevelopment()) {
      logger.debug('[winnersDataService] Current Round ID', { currentRound });
    }

    if (currentRound === 0) {
      logger.warn('No lottery rounds found');
      return { rounds: [], error: 'No lottery rounds have been created yet.' };
    }

    const winners: WinnerData[] = [];
    const roundsToFetch = Math.min(limit, currentRound);

    if (isDevelopment()) {
      logger.debug('[winnersDataService] Fetching rounds', { roundsToFetch, startingFrom: currentRound });
    }

    for (let i = 0; i < roundsToFetch; i++) {
      const roundId = currentRound - i;

      try {
        if (isDevelopment()) {
          logger.debug('[winnersDataService] Fetching round', { roundId });
        }
        const rd = await (lotteryContract as any).viewLottery(roundId);

        const status = Number(rd.status || 0);
        const finalNumber = Number(rd.finalNumber || 0);

        if (isDevelopment()) {
          logger.debug('[winnersDataService] Round details', { roundId, status, finalNumber });
        }

        if (status !== 3) {
          if (isDevelopment()) {
            logger.debug('[winnersDataService] Skipping round - not Claimable', { roundId, status, expected: 3 });
          }
          continue;
        }

        if (finalNumber === 0 || finalNumber < 1000000 || finalNumber > 1999999) {
          logger.warn('Skipping round - Invalid finalNumber', { roundId, finalNumber, expected: '1000000-1999999' });
          continue;
        }

        if (isDevelopment()) {
          logger.debug('[winnersDataService] Round validated', { roundId, status: 'adding to results' });
        }

        // Usar función centralizada de ticketNumbers
        const winningNumbers = parseWinningNumber(finalNumber);
        const endTime = Number(rd.endTime || 0);
        const date = new Date(endTime * 1000).toLocaleString();

        const poolToken = ethers.formatUnits(rd.amountCollectedInUsdt || 0, 18);
        const prizePool = {
          tokenAmount: `${poolToken} USDT`,
          usdValue: `$${poolToken}`,
        };

        const matches: WinnerData['matches'] = [];

        for (let j = 5; j >= 0; j--) {
          const winnersCount = Number(rd.countWinnersPerBracket?.[j] || 0);
          const perTicketRaw = rd.usdtPerBracket?.[j] || 0;
          const perTicket = ethers.formatUnits(perTicketRaw, 18);
          const totalPrize = (parseFloat(perTicket) * winnersCount).toString();

          const digitsMatched = j + 1;
          const typeLabel = `${digitsMatched} ${digitsMatched === 1 ? 'number' : 'numbers'}`;

          matches.push({
            type: typeLabel,
            prize: `${totalPrize} USDT`,
            usdValue: `$${totalPrize}`,
            prizePerTicket: perTicket,
            winners: winnersCount,
          });
        }

        const firstTicketId = Number(rd.firstTicketId || 0);
        const firstTicketIdNextLottery = Number(rd.firstTicketIdNextLottery || 0);
        const totalTickets = firstTicketIdNextLottery > firstTicketId
          ? firstTicketIdNextLottery - firstTicketId
          : 0;

        const winnerData: WinnerData = {
          drawId: roundId,
          date,
          winningNumbers,
          prizePool,
          matches,
          totalPlayers: totalTickets,
          isLatest: roundId === currentRound,
        };

        winners.push(winnerData);
        logger.debug('Added winner data for round', { roundId, totalTickets });
      } catch (error) {
        logger.error('Failed to fetch round data', { roundId, error });
      }
    }

    if (winners.length === 0) {
      logger.info('No Claimable lotteries with valid results found');
      return {
        rounds: [],
        error: 'No completed draws with results available yet. Results will appear here after a lottery is drawn and finalized.'
      };
    }

    logger.info('Winners data fetched successfully from contract', { count: winners.length });
    return { rounds: winners };

  } catch (error) {
    logger.error('Failed to fetch winners data from contract', error);
    return {
      rounds: [],
      error: 'Unable to load winners data. Please check your connection and try again.'
    };
  }
};

/**
 * Obtiene datos de ganancias de un usuario específico
 */
export const getUserWinnings = async (userAddress: string): Promise<{
  totalWon: string;
  roundsWon: number[];
  pendingClaims: string;
}> => {
  // Intentar GraphQL primero si está habilitado
  if (config.graphql?.enabled) {
    try {
      const result = await getUserWinningsFromGraph(userAddress);
      if (result.totalWon !== '0' || result.roundsWon.length > 0) {
        return result;
      }
    } catch (error) {
      logger.warn('GraphQL query for user winnings failed, falling back to contract', { error });
    }
  }

  // Fallback a contrato
  return getUserWinningsFromContract(userAddress);
};

/**
 * Obtiene ganancias de usuario desde GraphQL
 */
const getUserWinningsFromGraph = async (userAddress: string): Promise<{
  totalWon: string;
  roundsWon: number[];
  pendingClaims: string;
}> => {
  try {
    const graphClient = getGraphClient();
    const unclaimedTickets = await graphClient.getUnclaimedWinningTickets(userAddress);

    // TODO: Implement full user stats query when subgraph supports it
    // For now, calculate from unclaimed tickets
    let pendingClaims = 0;
    const roundsWon: number[] = [];

    for (const ticket of unclaimedTickets) {
      // Need lottery data to calculate prize - this is a simplified version
      if (!roundsWon.includes(ticket.lotteryId)) {
        roundsWon.push(ticket.lotteryId);
      }
    }

    return {
      totalWon: '0', // Would need historical data
      roundsWon: roundsWon.sort((a, b) => b - a),
      pendingClaims: pendingClaims.toFixed(2),
    };
  } catch (error) {
    logger.error('Failed to get user winnings from GraphQL', { userAddress, error });
    throw error;
  }
};

/**
 * Obtiene ganancias de usuario desde el contrato (fallback)
 */
const getUserWinningsFromContract = async (userAddress: string): Promise<{
  totalWon: string;
  roundsWon: number[];
  pendingClaims: string;
}> => {
  try {
    const rpcUrl = config.chainId === 56
      ? config.rpc.mainnet
      : config.rpc.testnet;

    const provider = new ethers.JsonRpcProvider(rpcUrl, {
      chainId: config.chainId,
      name: config.chainId === 97 ? 'BSC Testnet' : 'BSC Mainnet'
    });

    const lotteryContract = new Contract(
      config.contracts.lottery,
      (NexusLotteryABI as any).abi || NexusLotteryABI,
      provider
    );

    const currentRoundId = await (lotteryContract as any).currentLotteryId();
    const currentRound = Number(currentRoundId);

    if (currentRound === 0) {
      return { totalWon: '0', roundsWon: [], pendingClaims: '0' };
    }

    let totalWon = 0;
    let pendingClaims = 0;
    const roundsWon: number[] = [];

    // Aumentado a 50 rondas para no perder premios antiguos
    const roundsToCheck = Math.min(50, currentRound);

    for (let i = 0; i < roundsToCheck; i++) {
      const roundId = currentRound - i;

      if (roundId === currentRound) {
        const lot = await (lotteryContract as any).viewLottery(roundId);
        if (lot.status !== 3) continue;
      }

      try {
        const userInfo = await (lotteryContract as any).viewUserInfoForLotteryId(
          userAddress,
          roundId,
          0,
          100
        );

        const ticketIds = userInfo[0];
        const ticketNumbers = userInfo[1];
        const ticketStatuses = userInfo[2];

        if (ticketIds.length === 0) continue;

        const lot = await (lotteryContract as any).viewLottery(roundId);

        if (lot.status !== 3 || !lot.finalNumber) continue;

        const finalNumber = Number(lot.finalNumber);

        for (let j = 0; j < ticketNumbers.length; j++) {
          const ticketNum = Number(ticketNumbers[j]);

          // Usar función centralizada
          const matchingDigits = calculateMatchingDigits(ticketNum, finalNumber);

          if (matchingDigits >= 1) {
            const bracket = getBracketFromMatches(matchingDigits);

            if (bracket >= 0 && bracket <= 5) {
              const prizeAmountWei = lot.usdtPerBracket[bracket];
              const prizeAmount = parseFloat(ethers.formatUnits(prizeAmountWei, 18));

              if (prizeAmount > 0) {
                totalWon += prizeAmount;
                if (!roundsWon.includes(roundId)) {
                  roundsWon.push(roundId);
                }

                if (!ticketStatuses[j]) {
                  pendingClaims += prizeAmount;
                }
              }
            }
          }
        }
      } catch (err) {
        logger.warn('Error checking round for user winnings', { roundId, error: err });
      }
    }

    return {
      totalWon: totalWon.toFixed(2),
      roundsWon: roundsWon.sort((a, b) => b - a),
      pendingClaims: pendingClaims.toFixed(2),
    };
  } catch (error) {
    logger.error('Failed to get user winnings from contract', { userAddress, error });
    return {
      totalWon: '0',
      roundsWon: [],
      pendingClaims: '0',
    };
  }
};

export default {
  getWinnersData,
  getUserWinnings,
};
