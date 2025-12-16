/**
 * GraphQL Types
 * 
 * TypeScript interfaces for GraphQL responses from The Graph subgraph.
 * These types should match the subgraph schema.
 */

// =========================================
// Core Entity Types (matching subgraph)
// =========================================

export interface GraphLottery {
    id: string;
    status: number; // 0=Pending, 1=Open, 2=Close, 3=Claimable
    startTime: string; // BigInt as string
    endTime: string;
    priceTicketInUsdt: string;
    discountDivisor: string;
    rewardsBreakdown: string[];
    treasuryFee: string;
    amountCollectedInUsdt: string;
    finalNumber: string | null;
    firstTicketId: string;
    firstTicketIdNextLottery: string;
    countWinnersPerBracket: string[];
    usdtPerBracket: string[];
}

export interface GraphTicket {
    id: string; // ticketId
    lottery: {
        id: string;
    };
    owner: {
        id: string;
    };
    number: string; // BigInt as string
    claimed: boolean;
}

export interface GraphUser {
    id: string; // address
    totalTickets: string;
    totalWon: string;
    tickets: GraphTicket[];
}

export interface GraphRound {
    id: string;
    lottery: GraphLottery;
    totalTickets: string;
    winners: {
        bracket: number;
        count: string;
        prizePerWinner: string;
    }[];
}

// =========================================
// Query Response Types
// =========================================

export interface LotteryQueryResponse {
    lottery: GraphLottery | null;
}

export interface LotteriesQueryResponse {
    lotteries: GraphLottery[];
}

export interface UserTicketsQueryResponse {
    user: {
        id: string;
        tickets: GraphTicket[];
    } | null;
}

export interface WinnersQueryResponse {
    lotteries: Array<{
        id: string;
        finalNumber: string;
        endTime: string;
        amountCollectedInUsdt: string;
        countWinnersPerBracket: string[];
        usdtPerBracket: string[];
        rewardsBreakdown: string[];
    }>;
}

export interface UserWinningsQueryResponse {
    user: {
        id: string;
        tickets: Array<{
            id: string;
            number: string;
            claimed: boolean;
            lottery: {
                id: string;
                status: number;
                finalNumber: string | null;
                endTime: string;
                usdtPerBracket: string[];
            };
        }>;
    } | null;
}

// =========================================
// Subscription Types
// =========================================

export interface LotteryUpdateSubscription {
    lottery: GraphLottery;
}

export interface TicketPurchaseSubscription {
    ticketPurchase: {
        id: string;
        buyer: string;
        lotteryId: string;
        ticketCount: string;
        timestamp: string;
    };
}

export interface LotteryDrawnSubscription {
    lotteryDrawn: {
        lotteryId: string;
        finalNumber: string;
        totalWinners: string;
        timestamp: string;
    };
}

// =========================================
// Normalized Types (for frontend use)
// =========================================

export interface NormalizedLottery {
    id: number;
    status: number;
    startTime: Date;
    endTime: Date;
    ticketPrice: number; // In USDT (float)
    discountDivisor: number;
    rewardsBreakdown: number[];
    treasuryFee: number;
    prizePool: number; // In USDT (float)
    finalNumber: number | null;
    firstTicketId: number;
    lastTicketId: number;
    winnersPerBracket: number[];
    prizePerBracket: number[]; // In USDT (float)
}

export interface NormalizedTicket {
    id: number;
    lotteryId: number;
    ownerAddress: string;
    number: number; // Stored format (1xxxxxx)
    displayNumbers: number[]; // Display format [9,1,3,6,6,2]
    claimed: boolean;
}

export interface NormalizedWinnerData {
    drawId: number;
    date: Date;
    winningNumbers: number[];
    prizePool: number;
    brackets: Array<{
        tier: number; // 1-6 (matching digits)
        winners: number;
        prizePerWinner: number;
        totalPrize: number;
    }>;
    totalTickets: number;
    isLatest: boolean;
}

// =========================================
// Client Configuration
// =========================================

export interface GraphClientConfig {
    httpEndpoint: string;
    wsEndpoint?: string;
    apiKey?: string;
    fallbackToContract: boolean;
    cacheTimeout: number; // ms
    retryAttempts: number;
}

export const DEFAULT_GRAPH_CONFIG: GraphClientConfig = {
    httpEndpoint: '', // To be set from environment
    wsEndpoint: undefined,
    apiKey: undefined,
    fallbackToContract: true,
    cacheTimeout: 30000, // 30 seconds
    retryAttempts: 3,
};

// =========================================
// Error Types
// =========================================

export class GraphQueryError extends Error {
    constructor(
        message: string,
        public query: string,
        public variables?: Record<string, any>,
        public originalError?: Error
    ) {
        super(message);
        this.name = 'GraphQueryError';
    }
}

export class GraphConnectionError extends Error {
    constructor(
        message: string,
        public endpoint: string,
        public originalError?: Error
    ) {
        super(message);
        this.name = 'GraphConnectionError';
    }
}
