/**
 * Tipos y enums para el sistema de lotería
 */

export enum LotteryStatus {
  PENDING = 'pending',
  OPEN = 'open',
  CLOSE = 'close',
  CLAIMABLE = 'claimable',
}

export enum FetchStatus {
  Idle = 'idle',
  Fetching = 'fetching',
  Fetched = 'fetched',
  Failed = 'failed',
}

export interface LotteryTicket {
  id?: string;
  numbers: number[];
  status?: string;
  rewardBracket?: number;
  roundId?: string;
  bought?: boolean;
}

export interface LotteryTicketClaimData {
  ticketId: string;
  brackets: number[];
  cakeReward: string;
  roundId: string;
}

export interface LotteryRound {
  id: string;
  status: LotteryStatus;
  startTime: string;
  endTime: string;
  prizePool?: string;
  treasuryFee?: string;
  firstTicketId?: string;
  lastTicketId?: string;
  amountCollectedInCake?: string;
  finalNumber?: number;
  cakePerBracket?: string[];
  countWinnersPerBracket?: string[];
  rewardsBreakdown?: string[];
  amountCollectedInCakePerBracket?: string[];
}

export interface LotteryRoundGraphEntity {
  id: string;
  totalUsers: string;
  totalTickets: string;
  winningTickets: string;
  status: LotteryStatus;
  finalNumber: string;
  startTime: string;
  endTime: string;
  ticketPrice: string;
}

export interface LotteryResponse {
  currentRound: LotteryRound;
  maxNumberTicketsPerBuyOrClaim: string;
  currentLotteryId: string;
  currentTicketId: string;
}

