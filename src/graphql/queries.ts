/**
 * GraphQL Queries
 * 
 * GraphQL queries and subscriptions for The Graph subgraph.
 * These are designed to work with a NexusLottery subgraph.
 */

// =========================================
// Lottery Queries
// =========================================

/**
 * Get current lottery data
 */
export const GET_CURRENT_LOTTERY = `
  query GetCurrentLottery($id: ID!) {
    lottery(id: $id) {
      id
      status
      startTime
      endTime
      priceTicketInUsdt
      discountDivisor
      rewardsBreakdown
      treasuryFee
      amountCollectedInUsdt
      finalNumber
      firstTicketId
      firstTicketIdNextLottery
      countWinnersPerBracket
      usdtPerBracket
    }
  }
`;

/**
 * Get multiple lotteries (for winners page)
 */
export const GET_LOTTERIES = `
  query GetLotteries($first: Int!, $skip: Int!, $status: Int) {
    lotteries(
      first: $first
      skip: $skip
      where: { status: $status }
      orderBy: id
      orderDirection: desc
    ) {
      id
      status
      startTime
      endTime
      priceTicketInUsdt
      amountCollectedInUsdt
      finalNumber
      firstTicketId
      firstTicketIdNextLottery
      countWinnersPerBracket
      usdtPerBracket
      rewardsBreakdown
    }
  }
`;

/**
 * Get claimable lotteries only
 */
export const GET_CLAIMABLE_LOTTERIES = `
  query GetClaimableLotteries($first: Int!) {
    lotteries(
      first: $first
      where: { status: 3 }
      orderBy: id
      orderDirection: desc
    ) {
      id
      status
      endTime
      amountCollectedInUsdt
      finalNumber
      countWinnersPerBracket
      usdtPerBracket
      rewardsBreakdown
      firstTicketId
      firstTicketIdNextLottery
    }
  }
`;

// =========================================
// User Queries
// =========================================

/**
 * Get user tickets for a specific lottery
 */
export const GET_USER_TICKETS = `
  query GetUserTickets($userId: ID!, $lotteryId: String!, $first: Int!, $skip: Int!) {
    tickets(
      first: $first
      skip: $skip
      where: { owner: $userId, lottery: $lotteryId }
      orderBy: id
      orderDirection: desc
    ) {
      id
      number
      claimed
      lottery {
        id
        status
        finalNumber
        usdtPerBracket
      }
    }
  }
`;

/**
 * Get all user tickets across all lotteries
 */
export const GET_ALL_USER_TICKETS = `
  query GetAllUserTickets($userId: ID!, $first: Int!, $skip: Int!) {
    tickets(
      first: $first
      skip: $skip
      where: { owner: $userId }
      orderBy: id
      orderDirection: desc
    ) {
      id
      number
      claimed
      lottery {
        id
        status
        endTime
        finalNumber
        usdtPerBracket
      }
    }
  }
`;

/**
 * Get unclaimed winning tickets for a user
 */
export const GET_UNCLAIMED_WINNING_TICKETS = `
  query GetUnclaimedWinningTickets($userId: ID!, $first: Int!) {
    tickets(
      first: $first
      where: { 
        owner: $userId, 
        claimed: false,
        lottery_: { status: 3 }
      }
      orderBy: lottery__id
      orderDirection: desc
    ) {
      id
      number
      claimed
      lottery {
        id
        status
        endTime
        finalNumber
        usdtPerBracket
        countWinnersPerBracket
      }
    }
  }
`;

/**
 * Get user statistics
 */
export const GET_USER_STATS = `
  query GetUserStats($userId: ID!) {
    user(id: $userId) {
      id
      totalTickets
      totalWon
    }
  }
`;

// =========================================
// Winners Queries
// =========================================

/**
 * Get winners data for completed lotteries
 */
export const GET_WINNERS_DATA = `
  query GetWinnersData($first: Int!) {
    lotteries(
      first: $first
      where: { status: 3, finalNumber_gt: "0" }
      orderBy: id
      orderDirection: desc
    ) {
      id
      endTime
      amountCollectedInUsdt
      finalNumber
      countWinnersPerBracket
      usdtPerBracket
      rewardsBreakdown
      firstTicketId
      firstTicketIdNextLottery
    }
  }
`;

// =========================================
// Subscriptions (WebSocket)
// =========================================

/**
 * Subscribe to lottery updates
 */
export const SUBSCRIBE_LOTTERY = `
  subscription OnLotteryUpdate($lotteryId: ID!) {
    lottery(id: $lotteryId) {
      id
      status
      amountCollectedInUsdt
      finalNumber
      countWinnersPerBracket
      usdtPerBracket
    }
  }
`;

/**
 * Subscribe to new ticket purchases
 */
export const SUBSCRIBE_TICKET_PURCHASES = `
  subscription OnTicketPurchase($lotteryId: String!) {
    ticketPurchases(
      where: { lottery: $lotteryId }
      orderBy: timestamp
      orderDirection: desc
      first: 1
    ) {
      id
      buyer
      ticketCount
      timestamp
    }
  }
`;

/**
 * Subscribe to lottery status changes
 */
export const SUBSCRIBE_LOTTERY_STATUS = `
  subscription OnLotteryStatusChange {
    lotteries(
      orderBy: id
      orderDirection: desc
      first: 1
    ) {
      id
      status
      finalNumber
      amountCollectedInUsdt
    }
  }
`;

// =========================================
// Query Variables Helpers
// =========================================

export interface GetLotteriesVars {
    first: number;
    skip: number;
    status?: number;
}

export interface GetUserTicketsVars {
    userId: string;
    lotteryId: string;
    first: number;
    skip: number;
}

export interface GetAllUserTicketsVars {
    userId: string;
    first: number;
    skip: number;
}

export interface GetUnclaimedWinningTicketsVars {
    userId: string;
    first: number;
}

export interface GetWinnersDataVars {
    first: number;
}

export interface SubscribeLotteryVars {
    lotteryId: string;
}

// =========================================
// Default Values
// =========================================

export const DEFAULT_PAGE_SIZE = 100;
export const MAX_PAGE_SIZE = 1000;
